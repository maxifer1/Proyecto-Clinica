import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePlus2, Search, ClipboardList, Hash, MessagesSquare, CheckCircle2 } from "lucide-react";
import { PublicLayout } from "@/components/app/PublicLayout";
import { Logo } from "@/components/app/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Liquidaciones Médicas — Clínica Privada Vélez Sarsfield" },
      { name: "description", content: "Buzón de consultas y seguimiento de liquidaciones para los profesionales de la Clínica Privada Vélez Sarsfield." },
      { property: "og:title", content: "Liquidaciones Médicas — Clínica Privada Vélez Sarsfield" },
      { property: "og:description", content: "Registre sus consultas sobre liquidaciones y realice su seguimiento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const pasos = [
  { icon: ClipboardList, t: "Complete el formulario", d: "Indique sus datos, el período y el motivo de su consulta." },
  { icon: Hash, t: "Reciba su número", d: "Se le asignará un número de seguimiento, por ejemplo LIQ-0001." },
  { icon: MessagesSquare, t: "Liquidaciones analiza", d: "El responsable de su sede revisa la consulta y le responde." },
  { icon: CheckCircle2, t: "Consulte el estado", d: "Ingrese su número y correo para ver respuestas y avances." },
];

function Index() {
  return (
    <PublicLayout>
      <section className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-12 text-center sm:py-16">
          <Logo className="h-40 w-40 sm:h-48 sm:w-48" priority />
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-primary sm:text-4xl">Liquidaciones Médicas</h1>
          <p className="mt-2 text-lg font-medium text-accent">Buzón de consultas y seguimiento</p>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            Estamos para ayudarlo. Desde aquí podrá registrar sus consultas relacionadas con las liquidaciones médicas y realizar su seguimiento.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-5 px-4 py-10 md:grid-cols-2">
        <Link
          to="/nueva-consulta"
          className="group flex flex-col rounded-xl bg-primary p-7 text-primary-foreground shadow-sm transition-colors hover:bg-primary/95 focus-visible:outline-3 focus-visible:outline-ring"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <FilePlus2 className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-xl font-bold uppercase tracking-wide">Nueva consulta</h2>
          <p className="mt-2 text-sm text-primary-foreground/80">Registre una consulta o reclamo sobre su liquidación.</p>
          <span className="mt-6 text-sm font-semibold text-accent">Comenzar →</span>
        </Link>
        <Link
          to="/seguimiento"
          className="group flex flex-col rounded-xl border-2 border-accent/40 bg-card p-7 shadow-sm transition-colors hover:border-accent focus-visible:outline-3 focus-visible:outline-ring"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Search className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-xl font-bold uppercase tracking-wide text-primary">Seguimiento de consultas</h2>
          <p className="mt-2 text-sm text-muted-foreground">Consulte el estado de una solicitud registrada previamente.</p>
          <span className="mt-6 text-sm font-semibold text-accent">Consultar estado →</span>
        </Link>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="text-lg font-semibold text-primary">¿Cómo funciona?</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map((p, i) => (
            <li key={p.t} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">{i + 1}</span>
                <p.icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="mt-3 font-semibold text-foreground">{p.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.d}</p>
            </li>
          ))}
        </ol>
      </section>
    </PublicLayout>
  );
}
