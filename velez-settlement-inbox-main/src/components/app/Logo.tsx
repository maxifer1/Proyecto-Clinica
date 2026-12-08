import logo from "@/assets/logo-cpvs.png.asset.json";

export function Logo({ className = "h-14 w-14", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <img
      src={logo.url}
      alt="Clínica Privada Vélez Sarsfield"
      width={554}
      height={554}
      className={`object-contain ${className}`}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
