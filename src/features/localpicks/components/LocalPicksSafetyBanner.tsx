import { Badge } from "@/components/ui/Badge";

interface LocalPicksSafetyBannerProps {
  spatialEngine: string;
  evaluatedAt: string;
  hasOfficialRecords?: boolean;
  hasDemoRecords?: boolean;
}

export function LocalPicksSafetyBanner({
  spatialEngine,
  evaluatedAt,
  hasOfficialRecords = false,
  hasDemoRecords = false,
}: LocalPicksSafetyBannerProps) {
  const modeLabel =
    hasOfficialRecords && !hasDemoRecords
      ? "Official Public Sources · Pune & PCMC"
      : hasOfficialRecords && hasDemoRecords
        ? "Mixed View · Official + Demo Data"
        : "Demo Mode · Synthetic Data";

  return (
    <section
      aria-label="Data provenance and safety notice"
      className="rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={hasOfficialRecords && !hasDemoRecords ? "success" : "amber"}>
              {modeLabel}
            </Badge>
            <Badge variant="navy">
              Spatial: {spatialEngine === "postgis" ? "PostGIS" : "Haversine"}
            </Badge>
          </div>
          {hasOfficialRecords ? (
            <>
              <p className="text-sm leading-relaxed text-text-primary">
                Official Maharashtra attractions are sourced from primary government and
                institutional portals (ASI, Incredible India, PMC, PCMC, District Pune, and TRTI).
                Unknown ticket fees, timings, and community activity are left blank rather than
                estimated.
              </p>
              <p className="text-xs leading-relaxed text-text-muted">
                Static official registration does not guarantee live opening status. Confirm hours,
                advisories, and fees directly at the official source or on site.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-text-primary">
                All Local Picks hosts, venues, reviews, crowd logs, and verification records in Demo
                Mode are <strong>fictional synthetic demo records</strong> for Pune-region testing.
                They do not represent real businesses, private homes, or independent safety
                guarantees.
              </p>
              <p className="text-xs leading-relaxed text-text-muted">
                Sensitive sites withhold exact coordinates and render approximate neighborhood zones
                only. Meet hosts at public meeting points and share plans with a trusted contact
                when visiting unfamiliar areas.
              </p>
            </>
          )}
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
