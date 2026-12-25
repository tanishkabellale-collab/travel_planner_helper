import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/Icons";
import { getFeatureBySlug } from "@/features/registry";
import { getFeatureNavItems } from "@/lib/navigation";
import type { FeatureSlug, FeatureStatus } from "@/types";

const STATUS_DISPLAY: Record<FeatureStatus, { label: string; variant: BadgeVariant }> = {
  planned: { label: "Planned", variant: "muted" },
  "in-progress": { label: "In Progress", variant: "navy" },
  active: { label: "Active", variant: "accent" },
};

export function ModuleGrid() {
  const featureItems = getFeatureNavItems();

  return (
    <section aria-labelledby="platform-modules-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="platform-modules-heading" className="text-lg font-semibold text-navy-brand">
            Platform Modules
          </h2>
          <p className="text-sm text-text-muted">
            Independent travel modules registered for phased rollout.
          </p>
        </div>
        <Badge variant="navy">{featureItems.length} Modules</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {featureItems.map((item) => {
          const slug = item.id as FeatureSlug;
          const moduleDef = getFeatureBySlug(slug);
          const statusKey: FeatureStatus = item.status === "active" ? "active" : item.status;
          const statusMeta = STATUS_DISPLAY[statusKey];

          return (
            <Card key={item.id} className="flex flex-col justify-between">
              <div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <ModuleIcon id={item.id} className="h-5 w-5" />
                    </div>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>

                  <div className="pt-2">
                    {item.featureNumber ? (
                      <p className="font-mono text-xs text-text-muted">
                        Feature #{item.featureNumber}
                      </p>
                    ) : null}
                    <CardTitle className="mt-1">{item.label}</CardTitle>
                  </div>

                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>

                {moduleDef && moduleDef.capabilities.length > 0 ? (
                  <CardContent>
                    <ul className="space-y-1.5 text-xs text-text-muted">
                      {moduleDef.capabilities.map((capability) => (
                        <li key={capability} className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                          <span className="truncate">{capability}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                ) : null}
              </div>

              <CardFooter>
                <span className="min-w-0 truncate font-mono text-xs text-text-muted">
                  {item.plannedHref}
                </span>

                {item.href !== null ? (
                  <LinkButton href={item.href} variant="primary" size="sm">
                    Open module
                  </LinkButton>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled
                    title={`${item.label} will be enabled in its dedicated build phase`}
                  >
                    Scheduled
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
