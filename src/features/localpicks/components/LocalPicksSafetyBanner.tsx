import { Badge } from "@/components/ui/Badge";

interface LocalPicksSafetyBannerProps {
  spatialEngine: string;
  evaluatedAt: string;
}

export function LocalPicksSafetyBanner({
  spatialEngine,
  evaluatedAt,
}: LocalPicksSafetyBannerProps) {
  return (
    <section
      aria-label="Synthetic demo and safety notice"
      className="rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber">Demo Mode · Synthetic Data</Badge>
            <Badge variant="navy">
              Spatial: {spatialEngine === "postgis" ? "PostGIS" : "Haversine"}
            </Badge>
          </div>
          <p className="text-sm leading-relaxed text-text-primary">
            All Local Picks hosts, venues, reviews, crowd logs, and verification records are{" "}
            <strong>fictional synthetic demo records</strong> for Pune-region exploration. They do
            not represent real businesses, private homes, or independent safety guarantees.
          </p>
          <p className="text-xs leading-relaxed text-text-muted">
            Sensitive sites withhold exact coordinates and render approximate neighborhood zones
            only. Meet hosts at public meeting points and share plans with a trusted contact when
            visiting unfamiliar areas.
          </p>
        </div>
        <div className="shrink-0 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-right font-mono text-xs text-text-muted">
          <div className="text-[11px] uppercase tracking-wider">Evaluated As Of</div>
          <div className="mt-1 font-medium text-text-primary tabular-nums">
            {evaluatedAt.slice(0, 16).replace("T", " ")} UTC
          </div>
        </div>
      </div>
    </section>
  );
}
