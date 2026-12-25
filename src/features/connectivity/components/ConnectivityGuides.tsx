import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/StateViews";
import { getOfflineTips } from "@/features/connectivity/lib/connectivity-service";
import type { ConnectivityFilter, DemoConnectivityPlan } from "@/features/connectivity/types";

interface ConnectivityGuidesProps {
  plans: readonly DemoConnectivityPlan[];
  activeFilter?: ConnectivityFilter;
  plansError?: string | null;
  onRetryPlans?: () => void;
}

export function ConnectivityGuides({
  plans,
  activeFilter = "all",
  plansError = null,
  onRetryPlans,
}: ConnectivityGuidesProps) {
  const esimPlans = plans.filter((plan) => plan.kind === "esim");
  const localSimPlans = plans.filter((plan) => plan.kind === "local-sim");
  const offlineTips = getOfflineTips();

  return (
    <section aria-labelledby="connectivity-guides-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="connectivity-guides-heading" className="text-lg font-semibold text-navy-brand">
            eSIM, Local SIM & Offline Connectivity Guides
          </h2>
          <p className="text-sm text-text-muted">
            Plans loaded from Supabase are flagged as demo references—not live carrier quotes.
          </p>
        </div>
        <Badge variant="amber">Demo Information Only</Badge>
      </div>

      {plansError ? (
        <ErrorState
          title="Connectivity plans unavailable"
          message={plansError}
          onRetry={onRetryPlans}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          className={activeFilter === "esim" ? "border-accent ring-2 ring-accent/20" : undefined}
        >
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>eSIM Options</CardTitle>
              <Badge variant="amber">Demo Plans</Badge>
            </div>
            <CardDescription>
              Digital SIM profiles activated via QR code before departure or over airport WiFi.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {esimPlans.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-muted">
                {plansError ? "Unable to load eSIM plans." : "No published eSIM plans available."}
              </p>
            ) : (
              esimPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-navy-brand">{plan.planName}</p>
                    <span className="shrink-0 font-mono font-medium text-accent">
                      {plan.samplePrice}
                    </span>
                  </div>
                  <p className="mt-1 text-text-muted">
                    {plan.country} · {plan.dataAllowance} · {plan.validity}
                  </p>
                  <p className="mt-1.5 text-text-muted">{plan.notes}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card
          className={
            activeFilter === "local-sim" ? "border-accent ring-2 ring-accent/20" : undefined
          }
        >
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Local SIM Options</CardTitle>
              <Badge variant="amber">Demo Prices</Badge>
            </div>
            <CardDescription>
              Physical prepaid tourist SIMs issued at airport arrival desks or authorized city
              stores.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {localSimPlans.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-muted">
                {plansError
                  ? "Unable to load Local SIM plans."
                  : "No published Local SIM plans available."}
              </p>
            ) : (
              localSimPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-navy-brand">{plan.planName}</p>
                    <span className="shrink-0 font-mono font-medium text-accent">
                      {plan.samplePrice}
                    </span>
                  </div>
                  <p className="mt-1 text-text-muted">
                    {plan.country} · {plan.dataAllowance} · {plan.validity}
                  </p>
                  <p className="mt-1.5 text-text-muted">{plan.notes}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card
          className={activeFilter === "offline" ? "border-accent ring-2 ring-accent/20" : undefined}
        >
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Offline Connectivity Tips</CardTitle>
              <Badge variant="navy">Travel Prep</Badge>
            </div>
            <CardDescription>
              Practical steps to stay navigable when mobile data or public WiFi drops out.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {offlineTips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-border-subtle bg-surface p-3 text-xs"
              >
                <p className="font-semibold text-navy-brand">{tip.title}</p>
                <p className="mt-1 leading-relaxed text-text-muted">{tip.summary}</p>
                <ul className="mt-2 space-y-1 text-text-muted">
                  {tip.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
