import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { codigoErrorDb, escaparLike, exigirPersonal, logErrorDb } from "./admin.server";

const estadoSchema = z.enum(["pendiente", "en_analisis", "resuelto"]);

export const miAcceso = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : null;
    try {
      const { admin } = await exigirPersonal(context.supabase, context.userId);
      return { autorizado: true as const, admin, email };
    } catch (e) {
      if (e instanceof Error && e.message === "SIN_ACCESO") return { autorizado: false as const, admin: false, email };
      throw e;
    }
  });

export const filtrosSchema = z.object({
  estado: estadoSchema.optional(),
  sedeId: z.string().uuid().optional(),
  mes: z.number().int().min(1).max(12).optional(),
  anio: z.number().int().min(2015).max(2100).optional(),
  q: z.string().trim().max(200).optional(),
});

export const listarConsultas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => filtrosSchema.parse(d))
  .handler(async ({ data, context }) => {
    await exigirPersonal(context.supabase, context.userId);
    let q = context.supabase
      .from("consultas")
      .select("id, codigo, nombre, email, sede_nombre, periodo_mes, periodo_anio, tipo, motivo, estado, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(300);
    if (data.estado) q = q.eq("estado", data.estado);
    if (data.sedeId) q = q.eq("sede_id", data.sedeId);
    if (data.mes) q = q.eq("periodo_mes", data.mes);
    if (data.anio) q = q.eq("periodo_anio", data.anio);
    if (data.q) {
      const t = escaparLike(data.q);
      q = /^liq-?\d*$/i.test(data.q) ? q.ilike("codigo", `%${t}%`) : q.ilike("email", `%${t.toLowerCase()}%`);
    }
    const [res, sedes] = await Promise.all([q, context.supabase.from("sedes").select("id, nombre").order("nombre")]);
    if (res.error || sedes.error) {
      console.error("listarConsultas", res.error ?? sedes.error);
      throw new Error("ERROR_INTERNO");
    }
    return { consultas: res.data, sedes: sedes.data };
  });

export const detalleConsulta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await exigirPersonal(context.supabase, context.userId);
    const c = await context.supabase
      .from("consultas")
      .select("id, codigo, nombre, email, matricula, sede_nombre, periodo_mes, periodo_anio, tipo, motivo, descripcion, estado, created_at, updated_at")
      .eq("id", data.id)
      .maybeSingle();
    if (c.error) throw new Error("ERROR_INTERNO");
    if (!c.data) return { found: false as const };
    const [ev, adj] = await Promise.all([
      context.supabase
        .from("consulta_eventos")
        .select("id, tipo, estado, mensaje, visible_medico, autor_nombre, created_at")
        .eq("consulta_id", data.id)
        .order("created_at", { ascending: true }),
      context.supabase.from("consulta_adjuntos").select("id, nombre, tamano, tipo_mime").eq("consulta_id", data.id).order("created_at"),
    ]);
    if (ev.error || adj.error) throw new Error("ERROR_INTERNO");
    return { found: true as const, consulta: c.data, eventos: ev.data, adjuntos: adj.data };
  });

async function autorNombre(context: { supabase: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>; userId: string }) {
  const p = await context.supabase.from("profiles").select("nombre, email").eq("id", context.userId).maybeSingle();
  return p.data?.nombre ?? p.data?.email ?? "Liquidaciones";
}

const ESTADO_TXT = { pendiente: "Pendiente", en_analisis: "En análisis", resuelto: "Resuelto" } as const;

export const cambiarEstado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), estado: estadoSchema }).parse(d))
  .handler(async ({ data, context }) => {
    await exigirPersonal(context.supabase, context.userId);
    const ctx = { consultaId: data.id, estado: data.estado, userId: context.userId };
    const actual = await context.supabase.from("consultas").select("estado").eq("id", data.id).maybeSingle();
    if (actual.error) {
      logErrorDb("cambiarEstado.leer", actual.error, ctx);
      throw new Error(codigoErrorDb(actual.error));
    }
    if (!actual.data) throw new Error("NO_ENCONTRADA");
    const anterior = actual.data.estado;
    if (anterior === data.estado) return { ok: true };

    const up = await context.supabase.from("consultas").update({ estado: data.estado }).eq("id", data.id).select("id").maybeSingle();
    if (up.error || !up.data) {
      // No row back without error = RLS hid the update (not admin nor assigned).
      logErrorDb("cambiarEstado.actualizar", up.error ?? { code: "42501", message: "update returned no rows (RLS)" }, ctx);
      throw new Error(up.error ? codigoErrorDb(up.error) : "SIN_PERMISO_DB");
    }

    const ev = await context.supabase.from("consulta_eventos").insert({
      consulta_id: data.id,
      tipo: "estado",
      estado: data.estado,
      mensaje: `Estado actualizado de «${ESTADO_TXT[anterior]}» a «${ESTADO_TXT[data.estado]}».`,
      visible_medico: true,
      autor_id: context.userId,
      autor_nombre: await autorNombre(context),
    });
    if (ev.error) {
      logErrorDb("cambiarEstado.evento", ev.error, ctx);
      // Keep state and history consistent: undo the status change.
      const rb = await context.supabase.from("consultas").update({ estado: anterior }).eq("id", data.id);
      if (rb.error) logErrorDb("cambiarEstado.revertir", rb.error, ctx);
      throw new Error("EVENTO_NO_REGISTRADO");
    }
    return { ok: true };
  });

export const registrarMensaje = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), tipo: z.enum(["respuesta", "nota"]), mensaje: z.string().trim().min(2).max(4000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await exigirPersonal(context.supabase, context.userId);
    const ev = await context.supabase.from("consulta_eventos").insert({
      consulta_id: data.id,
      tipo: data.tipo,
      mensaje: data.mensaje,
      visible_medico: data.tipo === "respuesta",
      autor_id: context.userId,
      autor_nombre: await autorNombre(context),
    });
    if (ev.error) {
      logErrorDb("registrarMensaje", ev.error, { consultaId: data.id, userId: context.userId });
      throw new Error(codigoErrorDb(ev.error));
    }
    return { ok: true };
  });
