import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Loader2, Search } from "lucide-react";
import { PublicLayout } from "@/components/app/PublicLayout";
import { EstadoBadge } from "@/components/app/EstadoBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { seguirConsulta } from "@/lib/consultas.functions";
import { estadoLabel, mensajeError, periodoLabel, seguimientoSchema } from "@/lib/consultas";

export const Route = createFileRoute("/seguimiento")({
  validateSearch: (s: Record<string, unknown>): { codigo?: string } => {
    const c = s["codigo"];
    return typeof c === "string" ? { codigo: c } : {};
  },
  head: () => ({
    meta: [
      { title: "Seguimiento de consultas — Liquidaciones Médicas" },
      { name: "description", content: "Consulte el estado de su solicitud de liquidación." },
      { property: "og:title", content: "Seguimiento de consultas — Liquidaciones Médicas" },
      { property: "og:description", content: "Consulte el estado de su solicitud de liquidación." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Seguimiento,
});

const fecha = (d: string) => format(new Date(d), "d 'de' MMMM yyyy, HH:mm", { locale: es });

function Seguimiento() {
  const search = Route.useSearch();
  const buscar = useServerFn(seguirConsulta);
  const [error, setError] = useState<string | null>(null);
  const m = useMutation({ mutationFn: (d: { codigo: string; email: string; clave: string }) => buscar({ data: d }) });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p = seguimientoSchema.safeParse({ codigo: fd.get("codigo"), email: fd.get("email"), clave: fd.get("clave") });
    if (!p.success) {
      setError(p.error.issues[0]?.message ?? "Revise los datos ingresados.");
      return;
    }
    setError(null);
    m.mutate(p.data);
  }

  const r = m.data;
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-bold text-primary sm:text-3xl">Seguimiento de consultas</h1>
        <p className="mt-2 text-muted-foreground">Ingrese su número de seguimiento, el correo electrónico con el que registró la consulta y la clave de acceso que recibió al enviarla.</p>

        <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-6 shadow-xs sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="codigo">Número de seguimiento</Label>
            <Input id="codigo" name="codigo" placeholder="LIQ-0001" defaultValue={search.codigo ?? ""} className="h-11 font-mono uppercase" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input id="email" name="email" type="email" autoComplete="email" className="h-11" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clave">Clave de acceso</Label>
            <Input id="clave" name="clave" autoComplete="off" maxLength={10} className="h-11 font-mono uppercase" />
          </div>
          <Button type="submit" className="h-11" disabled={m.isPending}>
            {m.isPending ? <Loader2 className="animate-spin" /> : <Search />} Consultar
          </Button>
        </form>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        {m.isError && <p className="mt-3 text-sm text-destructive">{mensajeError(m.error, "No pudimos realizar la búsqueda. Intente nuevamente.")}</p>}
        {r && !r.found && (
          <div className="mt-6 rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm text-foreground">
            No encontramos una consulta con esos datos. Verifique el número, el correo electrónico y la clave de acceso informados.
          </div>
        )}

        {r?.found && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-2xl font-bold text-primary">{r.consulta.codigo}</p>
                <EstadoBadge estado={r.consulta.estado} />
              </div>
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <Item k="Fecha de creación" v={fecha(r.consulta.created_at)} />
                <Item k="Última actualización" v={fecha(r.consulta.updated_at)} />
                <Item k="Período informado" v={periodoLabel(r.consulta.periodo_mes, r.consulta.periodo_anio)} />
                <Item k="Sede" v={r.consulta.sede_nombre} />
                <Item k="Tipo de consulta" v={r.consulta.tipo} />
                <Item k="Motivo" v={r.consulta.motivo} />
              </dl>
            </div>
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h2 className="font-semibold text-primary">Historial y respuestas</h2>
              <ol className="mt-5 space-y-5 border-l-2 border-secondary pl-5">
                {r.eventos.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-accent" />
                    <p className="text-xs text-muted-foreground">{fecha(e.created_at)}</p>
                    <p className="mt-0.5 text-sm font-semibold text-foreground">
                      {e.tipo === "creada" ? "Consulta registrada" : e.tipo === "estado" ? `Estado: ${estadoLabel(e.estado ?? "")}` : "Respuesta del área de Liquidaciones"}
                    </p>
                    {e.mensaje && (
                      <p className={`mt-1 whitespace-pre-wrap text-sm ${e.tipo === "respuesta" ? "rounded-md bg-accent-soft p-3 text-foreground" : "text-muted-foreground"}`}>{e.mensaje}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-medium text-foreground">{v}</dd>
    </div>
  );
}
