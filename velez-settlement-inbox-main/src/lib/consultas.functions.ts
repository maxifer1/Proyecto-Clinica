import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { consultaSchema, isAllowedFile, MAX_FILES, MAX_TOTAL_BYTES, seguimientoSchema } from "./consultas";

export const crearConsulta = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("SOLICITUD_INVALIDA");
    const get = (k: string) => {
      const v = d.get(k);
      return typeof v === "string" && v !== "" ? v : undefined;
    };
    const honeypot = get("sitio_web");
    const fields = consultaSchema.parse({
      clientKey: get("clientKey"),
      nombre: get("nombre"),
      email: get("email"),
      matricula: get("matricula"),
      sedeId: get("sedeId"),
      periodoMes: get("periodoMes"),
      periodoAnio: get("periodoAnio"),
      tipo: get("tipo"),
      motivo: get("motivo"),
      descripcion: get("descripcion"),
    });
    const files = d.getAll("archivos").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > MAX_FILES) throw new Error("ARCHIVO_INVALIDO");
    let total = 0;
    for (const f of files) {
      if (!isAllowedFile(f.name, f.size)) throw new Error("ARCHIVO_INVALIDO");
      total += f.size;
    }
    if (total > MAX_TOTAL_BYTES) throw new Error("ARCHIVO_INVALIDO");
    return { fields, files, honeypot: !!honeypot };
  })
  .handler(async ({ data }) => {
    if (data.honeypot) throw new Error("SOLICITUD_INVALIDA");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { generarClave, hashClave, ipCliente, permitir, validarFirma } = await import("./consultas.server");
    const f = data.fields;

    const existing = await supabaseAdmin.from("consultas").select("codigo").eq("client_key", f.clientKey).maybeSingle();
    if (existing.data) return { codigo: existing.data.codigo as string, clave: null, reintento: true };

    if (!(await permitir(supabaseAdmin, `crear:ip:${ipCliente()}`, 5, 3600))) throw new Error("RATE_LIMIT");

    // Verify real signatures before touching the database.
    const archivos: { file: File; bytes: Uint8Array; tipo: string }[] = [];
    for (const file of data.files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const tipo = validarFirma(file.name, bytes);
      if (!tipo) throw new Error("ARCHIVO_INVALIDO");
      archivos.push({ file, bytes, tipo });
    }

    const sede = await supabaseAdmin.from("sedes").select("id, nombre").eq("id", f.sedeId).eq("activa", true).maybeSingle();
    if (!sede.data) throw new Error("SEDE_INVALIDA");

    const clave = generarClave();
    const ins = await supabaseAdmin
      .from("consultas")
      .insert({
        client_key: f.clientKey,
        nombre: f.nombre,
        email: f.email,
        matricula: f.matricula ?? null,
        sede_id: sede.data.id,
        sede_nombre: sede.data.nombre,
        periodo_mes: f.periodoMes,
        periodo_anio: f.periodoAnio,
        tipo: f.tipo,
        motivo: f.motivo,
        descripcion: f.descripcion,
        clave_hash: hashClave(clave),
      })
      .select("id, codigo")
      .single();

    if (ins.error) {
      if (ins.error.code === "23505") {
        const again = await supabaseAdmin.from("consultas").select("codigo").eq("client_key", f.clientKey).single();
        if (again.data) return { codigo: again.data.codigo as string, clave: null, reintento: true };
      }
      console.error("crearConsulta", ins.error);
      throw new Error("ERROR_INTERNO");
    }
    const consulta = ins.data;
    const subidos: string[] = [];

    try {
      const ev = await supabaseAdmin.from("consulta_eventos").insert({
        consulta_id: consulta.id,
        tipo: "creada",
        estado: "pendiente",
        mensaje: "Consulta recibida por el área de Liquidaciones.",
        visible_medico: true,
      });
      if (ev.error) throw ev.error;

      for (const a of archivos) {
        const safe = a.file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
        const path = `${consulta.id}/${crypto.randomUUID()}-${safe}`;
        const up = await supabaseAdmin.storage.from("adjuntos").upload(path, a.bytes, { contentType: a.tipo });
        if (up.error) throw up.error;
        subidos.push(path);
        const row = await supabaseAdmin.from("consulta_adjuntos").insert({
          consulta_id: consulta.id,
          path,
          nombre: a.file.name.slice(0, 200),
          tamano: a.file.size,
          tipo_mime: a.tipo,
        });
        if (row.error) throw row.error;
      }
    } catch (err) {
      console.error("crearConsulta rollback", err);
      if (subidos.length) await supabaseAdmin.storage.from("adjuntos").remove(subidos);
      // Cascades to consulta_eventos and consulta_adjuntos.
      await supabaseAdmin.from("consultas").delete().eq("id", consulta.id);
      throw new Error("ERROR_INTERNO");
    }

    return { codigo: consulta.codigo as string, clave: clave as string | null, reintento: false };
  });

export const seguirConsulta = createServerFn({ method: "POST" })
  .inputValidator((d) => seguimientoSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { claveCoincide, ipCliente, permitir } = await import("./consultas.server");
    const ip = ipCliente();
    const okIp = await permitir(supabaseAdmin, `seguir:ip:${ip}`, 10, 900);
    const okMail = okIp && (await permitir(supabaseAdmin, `seguir:ipmail:${ip}:${data.email}`, 5, 900));
    if (!okIp || !okMail) throw new Error("RATE_LIMIT");

    const noEncontrada = { found: false as const };
    const c = await supabaseAdmin
      .from("consultas")
      .select("id, codigo, created_at, updated_at, periodo_mes, periodo_anio, tipo, motivo, estado, sede_nombre, clave_hash")
      .eq("codigo", data.codigo)
      .eq("email", data.email)
      .maybeSingle();
    // Always run the comparison so timing doesn't reveal whether the row exists.
    const coincide = claveCoincide(data.clave, c.data?.clave_hash);
    if (c.error || !c.data || !coincide) return noEncontrada;
    const ev = await supabaseAdmin
      .from("consulta_eventos")
      .select("id, tipo, estado, mensaje, created_at")
      .eq("consulta_id", c.data.id)
      .eq("visible_medico", true)
      .order("created_at", { ascending: true });
    if (ev.error) return noEncontrada;
    const { id: _id, clave_hash: _h, ...consulta } = c.data;
    return { found: true as const, consulta, eventos: ev.data };
  });

export const urlAdjunto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), descargar: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { exigirPersonal } = await import("./admin.server");
    await exigirPersonal(context.supabase, context.userId);
    // RLS: only returns the row if the caller may see its consulta.
    const row = await context.supabase.from("consulta_adjuntos").select("path, nombre").eq("id", data.id).maybeSingle();
    if (!row.data) throw new Error("Archivo no disponible.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const s = await supabaseAdmin.storage
      .from("adjuntos")
      .createSignedUrl(row.data.path, 90, data.descargar ? { download: row.data.nombre } : undefined);
    if (s.error || !s.data) throw new Error("No se pudo abrir el archivo.");
    return { url: s.data.signedUrl };
  });
