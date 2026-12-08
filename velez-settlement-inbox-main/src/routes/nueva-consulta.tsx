import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CheckCircle2, Copy, Paperclip, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/app/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { crearConsulta } from "@/lib/consultas.functions";
import { ALLOWED_EXT, consultaSchema, isAllowedFile, MAX_FILES, MESES, mensajeError, MOTIVOS, TIPOS_CONSULTA } from "@/lib/consultas";

const sedesQuery = queryOptions({
  queryKey: ["sedes-publicas"],
  queryFn: async () => {
    const { data, error } = await supabase.from("sedes").select("id, nombre").eq("activa", true).order("nombre");
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/nueva-consulta")({
  head: () => ({
    meta: [
      { title: "Nueva consulta — Liquidaciones Médicas" },
      { name: "description", content: "Registre una consulta o reclamo sobre su liquidación médica." },
      { property: "og:title", content: "Nueva consulta — Liquidaciones Médicas" },
      { property: "og:description", content: "Registre una consulta o reclamo sobre su liquidación médica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sedesQuery),
  errorComponent: () => <PublicLayout><p className="p-10 text-center">No pudimos cargar el formulario. Actualice la página.</p></PublicLayout>,
  notFoundComponent: () => <PublicLayout><p className="p-10 text-center">Página no encontrada.</p></PublicLayout>,
  component: NuevaConsulta,
});

const selectCls =
  "flex h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive";

type Errors = Partial<Record<string, string>>;

function Field({ id, label, error, optional, children }: { id: string; label: string; error?: string | undefined; optional?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label} {optional ? <span className="font-normal text-muted-foreground">(opcional)</span> : <span className="text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function NuevaConsulta() {
  const { data: sedes } = useSuspenseQuery(sedesQuery);
  const enviar = useServerFn(crearConsulta);
  const [clientKey, setClientKey] = useState(() => crypto.randomUUID());
  const [errors, setErrors] = useState<Errors>({});
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [resultado, setResultado] = useState<{ codigo: string; clave: string | null } | null>(null);
  const sendingRef = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const anios = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y - 1, y - 2];
  }, []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!isAllowedFile(f.name, f.size)) {
        toast.error(`"${f.name}" no se puede adjuntar. Formatos: PDF, imágenes, Excel o Word, hasta 10 MB.`);
        continue;
      }
      if (next.length >= MAX_FILES) {
        toast.error(`Puede adjuntar hasta ${MAX_FILES} archivos.`);
        break;
      }
      next.push(f);
    }
    setFiles(next);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sendingRef.current) return;
    const fd = new FormData(e.currentTarget);
    const raw = Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string" && v !== ""));
    const parsed = consultaSchema.safeParse({ ...raw, clientKey });
    if (!parsed.success) {
      const errs: Errors = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0]);
        errs[k] ??= issue.message;
      }
      setErrors(errs);
      toast.error("Revise los campos marcados antes de enviar.");
      document.getElementById(Object.keys(errs)[0] ?? "")?.focus();
      return;
    }
    setErrors({});
    const body = new FormData();
    for (const [k, v] of Object.entries(parsed.data)) if (v !== undefined) body.append(k, String(v));
    for (const f of files) body.append("archivos", f);
    const hp = fd.get("sitio_web");
    if (typeof hp === "string" && hp) body.append("sitio_web", hp);
    sendingRef.current = true;
    setSending(true);
    try {
      const res = await enviar({ data: body });
      setResultado({ codigo: res.codigo, clave: res.clave });
      window.scrollTo({ top: 0 });
    } catch (err) {
      toast.error(mensajeError(err, "No pudimos enviar su consulta. Intente nuevamente."));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  if (resultado) {
    return (
      <PublicLayout>
        <Confirmacion
          codigo={resultado.codigo}
          clave={resultado.clave}
          onNueva={() => {
            setResultado(null);
            setFiles([]);
            setClientKey(crypto.randomUUID());
          }}
        />
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-bold text-primary sm:text-3xl">Nueva consulta</h1>
        <p className="mt-2 text-muted-foreground">
          Complete los datos para registrar su consulta. Los campos marcados con <span className="text-destructive">*</span> son obligatorios. Le pedimos no incluir datos clínicos de pacientes.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="sitio_web">No completar este campo</label>
            <input id="sitio_web" name="sitio_web" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-primary">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs text-accent-foreground">1</span>
              Datos del profesional
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="nombre" label="Nombre y apellido" error={errors["nombre"]}>
                <Input id="nombre" name="nombre" autoComplete="name" className="h-11" aria-invalid={!!errors["nombre"]} />
              </Field>
              <Field id="email" label="Correo electrónico" error={errors["email"]}>
                <Input id="email" name="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors["email"]} />
              </Field>
              <Field id="matricula" label="Matrícula profesional" optional error={errors["matricula"]}>
                <Input id="matricula" name="matricula" className="h-11" />
              </Field>
              <Field id="sedeId" label="Sede" error={errors["sedeId"]}>
                <select id="sedeId" name="sedeId" defaultValue="" className={selectCls} aria-invalid={!!errors["sedeId"]}>
                  <option value="" disabled>Seleccione una sede</option>
                  {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-primary">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs text-accent-foreground">2</span>
              Información de la consulta
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="periodoMes" label="Mes de liquidación" error={errors["periodoMes"]}>
                <select id="periodoMes" name="periodoMes" defaultValue="" className={selectCls} aria-invalid={!!errors["periodoMes"]}>
                  <option value="" disabled>Seleccione el mes</option>
                  {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </select>
              </Field>
              <Field id="periodoAnio" label="Año" error={errors["periodoAnio"]}>
                <select id="periodoAnio" name="periodoAnio" defaultValue="" className={selectCls} aria-invalid={!!errors["periodoAnio"]}>
                  <option value="" disabled>Seleccione el año</option>
                  {anios.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </Field>
              <Field id="tipo" label="Tipo de consulta" error={errors["tipo"]}>
                <select id="tipo" name="tipo" defaultValue="" className={selectCls} aria-invalid={!!errors["tipo"]}>
                  <option value="" disabled>Seleccione el tipo</option>
                  {TIPOS_CONSULTA.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field id="motivo" label="Motivo" error={errors["motivo"]}>
                <select id="motivo" name="motivo" defaultValue="" className={selectCls} aria-invalid={!!errors["motivo"]}>
                  <option value="" disabled>Seleccione el motivo</option>
                  {MOTIVOS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-primary">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs text-accent-foreground">3</span>
              Descripción y adjuntos
            </h2>
            <Field id="descripcion" label="Descripción de la consulta" error={errors["descripcion"]}>
              <Textarea id="descripcion" name="descripcion" rows={7} className="text-base" placeholder="Explique con el mayor detalle posible su consulta: prestaciones involucradas, importes esperados, fechas, etc." aria-invalid={!!errors["descripcion"]} />
            </Field>
            <div className="mt-5">
              <p className="text-sm font-medium">Archivos adjuntos <span className="font-normal text-muted-foreground">(opcional)</span></p>
              <p className="text-xs text-muted-foreground">Planillas, comprobantes o capturas. Hasta {MAX_FILES} archivos de 10 MB cada uno.</p>
              <input ref={fileInput} type="file" multiple accept={ALLOWED_EXT.join(",")} className="sr-only" id="archivos" onChange={(e) => addFiles(e.target.files)} />
              <Button type="button" variant="outline" className="mt-3 h-11" onClick={() => fileInput.current?.click()}>
                <Paperclip /> Adjuntar archivos
              </Button>
              {files.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2 text-sm">
                      <span className="min-w-0 truncate">{f.name} <span className="text-muted-foreground">({(f.size / 1024 / 1024).toFixed(1)} MB)</span></span>
                      <button type="button" aria-label={`Quitar ${f.name}`} className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <Button type="submit" disabled={sending} className="h-14 w-full text-base font-bold uppercase tracking-wide">
            {sending ? <><Loader2 className="animate-spin" /> Enviando…</> : "Enviar consulta"}
          </Button>
        </form>
      </div>
    </PublicLayout>
  );
}

function Copiable({ valor, label, testId }: { valor: string; label: string; testId: string }) {
  return (
    <div className="rounded-xl border-2 border-accent/40 bg-card px-6 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center justify-center gap-3">
        <span className="font-mono text-3xl font-bold tracking-wider text-primary" data-testid={testId}>{valor}</span>
        <Button type="button" variant="outline" aria-label={`Copiar ${label.toLowerCase()}`} onClick={() => navigator.clipboard.writeText(valor).then(() => toast.success("Copiado"))}>
          <Copy /> Copiar
        </Button>
      </div>
    </div>
  );
}

function Confirmacion({ codigo, clave, onNueva }: { codigo: string; clave: string | null; onNueva: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-14 text-center">
      <CheckCircle2 className="mx-auto h-16 w-16 text-success" />
      <h1 className="mt-4 text-2xl font-bold text-primary">Su consulta fue recibida correctamente</h1>
      <p className="mt-2 text-muted-foreground">Conserve estos datos para consultar el estado de su solicitud:</p>
      <div className="mt-5 space-y-3">
        <Copiable valor={codigo} label="Número de seguimiento" testId="codigo" />
        {clave && <Copiable valor={clave} label="Clave de acceso" testId="clave" />}
      </div>
      {clave ? (
        <p className="mt-4 rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm text-foreground">
          <strong>Guarde su clave de acceso ahora.</strong> Por seguridad no la almacenamos y no podrá volver a verla. Sin ella no podrá consultar el seguimiento.
        </p>
      ) : (
        <p className="mt-4 rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm text-foreground">
          Esta consulta ya había sido registrada. Por seguridad, la clave de acceso solo se muestra una vez, en el momento del primer envío, y no se vuelve a mostrar.
        </p>
      )}
      <p className="mt-5 text-sm text-muted-foreground">
        En «Seguimiento de consultas» ingrese el número, la clave y el correo electrónico que informó.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild className="h-11"><Link to="/seguimiento" search={{ codigo }}>Ver seguimiento</Link></Button>
        <Button variant="outline" className="h-11" onClick={onNueva}>Registrar otra consulta</Button>
      </div>
    </div>
  );
}
