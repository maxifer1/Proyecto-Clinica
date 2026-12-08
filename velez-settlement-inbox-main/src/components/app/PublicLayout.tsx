import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <Logo className="h-12 w-12 shrink-0" priority />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-primary">Liquidaciones Médicas</p>
              <p className="truncate text-xs text-muted-foreground">Clínica Privada Vélez Sarsfield</p>
            </div>
          </Link>
          <nav className="flex shrink-0 items-center gap-1 text-sm">
            <Link to="/nueva-consulta" className="hidden rounded-md px-3 py-2 font-medium text-foreground hover:bg-muted sm:inline-flex" activeProps={{ className: "text-accent" }}>
              Nueva consulta
            </Link>
            <Link to="/seguimiento" className="hidden rounded-md px-3 py-2 font-medium text-foreground hover:bg-muted sm:inline-flex" activeProps={{ className: "text-accent" }}>
              Seguimiento
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Clínica Privada Vélez Sarsfield · Área de Liquidaciones</p>
        </div>
      </footer>
    </div>
  );
}
