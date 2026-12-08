import { estadoLabel } from "@/lib/consultas";

const styles: Record<string, string> = {
  pendiente: "bg-warning-soft text-warning border-warning/30",
  en_analisis: "bg-accent-soft text-accent border-accent/30",
  resuelto: "bg-success-soft text-success border-success/30",
};

export function EstadoBadge({ estado }: { estado: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[estado] ?? "bg-muted text-muted-foreground"}`}>
      {estadoLabel(estado)}
    </span>
  );
}
