import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { miAcceso } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => ({ acceso: await miAcceso() }),
  head: () => ({ meta: [{ title: "Panel de Liquidaciones" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const { acceso } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/admin" className="flex min-w-0 items-center gap-3">
            <span className="shrink-0 rounded-md bg-white p-1"><Logo className="h-9 w-9" priority /></span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">Panel de Liquidaciones</p>
              <p className="truncate text-xs opacity-80">Clínica Privada Vélez Sarsfield</p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <span className="hidden opacity-80 sm:inline">{acceso.email}</span>
            <Button size="sm" variant="secondary" onClick={salir}>
              <LogOut className="mr-1.5 h-4 w-4" /> Salir
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        {acceso.autorizado ? (
          <Outlet />
        ) : (
          <div className="mx-auto max-w-md px-4 py-16 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
            <h1 className="mt-4 text-xl font-bold text-primary">Acceso no autorizado</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Su cuenta ({acceso.email}) no forma parte del personal habilitado de Liquidaciones. Solicite acceso a la administración del área.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
