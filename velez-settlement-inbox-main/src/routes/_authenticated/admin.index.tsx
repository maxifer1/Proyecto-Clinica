import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { Loader2, Search } from "lucide-react";
import { EstadoBadge } from "@/components/app/EstadoBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarConsultas } from "@/lib/admin.functions";
import { ESTADOS, MESES, mensajeError, periodoLabel, type Estado } from "@/lib/consultas";

type Busqueda = { estado?: Estado; sedeId?: string; mes?: number; anio?: number; q?: string };

export const Route = createFileRoute("/_authenticated/admin/")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const out: Busqueda = {};
    const e = s["estado"];
    if (e === "pendiente" || e === "en_analisis" || e === "resuelto") out.estado = e;
    const sede = s["sedeId"];
    if (typeof sede === "string" && /^[0-9a-f-]{36}$/i.test(sede)) out.sedeId = sede;
    const mes = Number(s["mes"]);
    if (Number.isInteger(mes) && mes >= 1 && mes <= 12) out.mes = mes;
    const anio = Number(s["anio"]);
    if (Number.isInteger(anio) && anio >= 2015 && anio <= 2100) out.anio = anio;
    const q = s["q"];
    if (typeof q === "string" && q.trim()) out.q = q.trim().slice(0, 200);
    return out;
  },
  component: Bandeja,
});

const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function Bandeja() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const listar = useServerFn(listarConsultas);
  const [texto, setTexto] = useState(search.q ?? "");
  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ["admin", "consultas", search],
    queryFn: () => listar({ data: search }),
    placeholderData: keepPreviousData,
  });
  const set = (patch: { [K in keyof Busqueda]?: Busqueda[K] | undefined }) =>
    navigate({ to: ".", search: (prev) => { const n: Record<string, unknown> = { ...prev, ...patch }; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; return n as Busqueda; } });
  const anioActual = new Date().getFullYear();
  const anios = Array.from({ length: anioActual - 2019 }, (_, i) => anioActual - i);

  function buscar(e: FormEvent) {
    e.preventDefault();
    set({ q: texto.trim() || undefined });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-primary">Bandeja de consultas</h1>
        {isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <form onSubmit={buscar} className="flex min-w-0 flex-1 basis-64 gap-2">
          <Input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por número (LIQ-0001) o correo" aria-label="Buscar" />
          <Button type="submit" size="sm" variant="secondary" aria-label="Buscar"><Search className="h-4 w-4" /></Button>
        </form>
        <select aria-label="Estado" className={sel} value={search.estado ?? ""} onChange={(e) => set({ estado: (e.target.value || undefined) as Estado | undefined })}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
        <select aria-label="Sede" className={sel} value={search.sedeId ?? ""} onChange={(e) => set({ sedeId: e.target.value || undefined })}>
          <option value="">Todas las sedes</option>
          {data?.sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
        <select aria-label="Mes" className={sel} value={search.mes ?? ""} onChange={(e) => set({ mes: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">Todos los meses</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select aria-label="Año" className={sel} value={search.anio ?? ""} onChange={(e) => set({ anio: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">Todos los años</option>
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {error ? (
        <p className="mt-6 text-sm text-destructive">{mensajeError(error, "No fue posible cargar las consultas.")}</p>
      ) : isLoading ? (
        <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
      ) : !data?.consultas.length ? (
        <p className="mt-6 rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay consultas con estos filtros.</p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-3 py-2">Número</th><th className="px-3 py-2">Profesional</th><th className="px-3 py-2">Sede</th><th className="px-3 py-2">Período</th><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Estado</th><th className="px-3 py-2">Recibida</th></tr>
            </thead>
            <tbody>
              {data.consultas.map((c) => (
                <tr key={c.id} className="border-t border-border hover:bg-muted/40">
                  <td className="px-3 py-2 font-semibold"><Link to="/admin/consultas/$id" params={{ id: c.id }} className="text-accent hover:underline">{c.codigo}</Link></td>
                  <td className="px-3 py-2"><div className="font-medium">{c.nombre}</div><div className="text-xs text-muted-foreground">{c.email}</div></td>
                  <td className="px-3 py-2">{c.sede_nombre}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{periodoLabel(c.periodo_mes, c.periodo_anio)}</td>
                  <td className="px-3 py-2">{c.tipo}</td>
                  <td className="px-3 py-2"><EstadoBadge estado={c.estado} /></td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{format(new Date(c.created_at), "dd/MM/yyyy HH:mm")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
