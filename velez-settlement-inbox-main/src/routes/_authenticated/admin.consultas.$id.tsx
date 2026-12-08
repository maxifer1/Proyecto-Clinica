import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft, Download, Eye, Loader2, Lock, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { EstadoBadge } from "@/components/app/EstadoBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cambiarEstado, detalleConsulta, registrarMensaje } from "@/lib/admin.functions";
import { urlAdjunto } from "@/lib/consultas.functions";
import { ESTADOS, mensajeError, periodoLabel, type Estado } from "@/lib/consultas";

export const Route = createFileRoute("/_authenticated/admin/consultas/$id")({
  component: Detalle,
});

const fecha = (d: string) => format(new Date(d), "d 'de' MMMM yyyy, HH:mm", { locale: es });
const TIPO_EV: Record<string, string> = { creada: "Consulta recibida", estado: "Cambio de estado", respuesta: "Respuesta al profesional", nota: "Nota interna" };

function Detalle() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const detalle = useServerFn(detalleConsulta);
  const fnEstado = useServerFn(cambiarEstado);
  const fnMensaje = useServerFn(registrarMensaje);
  const fnUrl = useServerFn(urlAdjunto);
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState<"respuesta" | "nota">("respuesta");

  const q = useQuery({ queryKey: ["admin", "consulta", id], queryFn: () => detalle({ data: { id } }) });
  const refrescar = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const estado = useMutation({
    mutationFn: (e: Estado) => fnEstado({ data: { id, estado: e } }),
    onSuccess: () => { toast.success("Estado actualizado."); refrescar(); },
    onError: (e) => toast.error(mensajeError(e, "No fue posible actualizar el estado.")),
  });
  const mensaje = useMutation({
    mutationFn: () => fnMensaje({ data: { id, tipo, mensaje: texto } }),
    onSuccess: () => { toast.success(tipo === "respuesta" ? "Respuesta enviada al profesional." : "Nota interna registrada."); setTexto(""); refrescar(); },
    onError: (e) => toast.error(mensajeError(e, "No fue posible registrar el mensaje.")),
  });
  async function abrir(adjId: string, descargar: boolean) {
    try {
      const { url } = await fnUrl({ data: { id: adjId, descargar } });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(mensajeError(e, "No fue posible abrir el archivo."));
    }
  }

  if (q.isLoading) return <p className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground">Cargando…</p>;
  if (q.error) return <p className="mx-auto max-w-5xl px-4 py-8 text-sm text-destructive">{mensajeError(q.error, "No fue posible cargar la consulta.")}</p>;
  if (!q.data?.found) return <p className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground">La consulta no existe o no tiene acceso a ella.</p>;
  const { consulta: c, eventos, adjuntos } = q.data;

  const dato = (k: string, v: string | null) => (
    <div><dt className="text-xs uppercase tracking-wide text-muted-foreground">{k}</dt><dd className="mt-0.5 font-medium">{v || "—"}</dd></div>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-accent hover:underline"><ArrowLeft className="h-4 w-4" /> Volver a la bandeja</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-primary">{c.codigo}</h1>
        <EstadoBadge estado={c.estado} />
        <span className="text-sm text-muted-foreground">Recibida el {fecha(c.created_at)}</span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-lg border border-border bg-card p-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {dato("Profesional", c.nombre)}{dato("Correo", c.email)}{dato("Matrícula", c.matricula)}{dato("Sede", c.sede_nombre)}
              {dato("Período", periodoLabel(c.periodo_mes, c.periodo_anio))}{dato("Tipo", c.tipo)}{dato("Motivo", c.motivo)}
            </dl>
            <h2 className="mt-5 text-xs uppercase tracking-wide text-muted-foreground">Descripción</h2>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.descripcion}</p>
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold text-primary">Historial</h2>
            <ol className="mt-4 space-y-4">
              {eventos.map((e) => (
                <li key={e.id} className={`rounded-md border-l-4 p-3 text-sm ${e.visible_medico ? "border-accent bg-accent-soft/40" : "border-warning bg-warning-soft/40"}`}>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{TIPO_EV[e.tipo] ?? e.tipo}</span>
                    {!e.visible_medico && <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Solo personal</span>}
                    <span>· {fecha(e.created_at)}</span>
                    {e.autor_nombre && <span>· {e.autor_nombre}</span>}
                  </div>
                  {e.mensaje && <p className="mt-1 whitespace-pre-wrap break-words">{e.mensaje}</p>}
                </li>
              ))}
            </ol>

            <div className="mt-5 border-t border-border pt-4">
              <div className="flex gap-2 text-sm">
                <Button size="sm" variant={tipo === "respuesta" ? "default" : "outline"} onClick={() => setTipo("respuesta")}>Respuesta al profesional</Button>
                <Button size="sm" variant={tipo === "nota" ? "default" : "outline"} onClick={() => setTipo("nota")}>Nota interna</Button>
              </div>
              <Textarea className="mt-3" rows={4} maxLength={4000} value={texto} onChange={(e) => setTexto(e.target.value)}
                placeholder={tipo === "respuesta" ? "El profesional verá este mensaje en el seguimiento." : "Solo visible para el personal de Liquidaciones."} />
              <Button className="mt-2" disabled={texto.trim().length < 2 || mensaje.isPending} onClick={() => mensaje.mutate()}>
                {mensaje.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tipo === "respuesta" ? "Enviar respuesta" : "Guardar nota"}
              </Button>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold text-primary">Estado</h2>
            <div className="mt-3 grid gap-2">
              {ESTADOS.map((s) => (
                <Button key={s.value} variant={c.estado === s.value ? "default" : "outline"} disabled={estado.isPending || c.estado === s.value} onClick={() => estado.mutate(s.value)}>
                  {s.label}
                </Button>
              ))}
            </div>
          </section>
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold text-primary">Adjuntos</h2>
            {adjuntos.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Sin archivos adjuntos.</p> : (
              <ul className="mt-3 space-y-2 text-sm">
                {adjuntos.map((a) => (
                  <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <span className="flex min-w-0 items-center gap-1.5"><Paperclip className="h-3.5 w-3.5 shrink-0" /><span className="truncate" title={a.nombre}>{a.nombre}</span></span>
                    <span className="flex shrink-0 gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Ver ${a.nombre}`} onClick={() => abrir(a.id, false)}><Eye className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Descargar ${a.nombre}`} onClick={() => abrir(a.id, true)}><Download className="h-4 w-4" /></Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
