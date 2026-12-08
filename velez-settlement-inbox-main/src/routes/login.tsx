import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { PublicLayout } from "@/components/app/PublicLayout";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Ingreso del personal — Liquidaciones Médicas" }, { name: "robots", content: "noindex" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ingresar() {
    setCargando(true);
    setError(null);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/login` });
    if (r.error) {
      setError("No fue posible iniciar sesión. Intente nuevamente.");
      setCargando(false);
      return;
    }
    if (!("redirected" in r && r.redirected)) navigate({ to: "/admin" });
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-primary">Ingreso del personal</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acceso exclusivo para el área de Liquidaciones. Ingrese con su cuenta de Google autorizada.
          </p>
          <Button className="mt-6 w-full" onClick={ingresar} disabled={cargando}>
            {cargando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Ingresar con Google
          </Button>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </div>
      </div>
    </PublicLayout>
  );
}
