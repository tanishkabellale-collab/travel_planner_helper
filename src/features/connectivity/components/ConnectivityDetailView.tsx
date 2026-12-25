import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ArrowLeftIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { ConnectivityGuides } from "@/features/connectivity/components/ConnectivityGuides";
import { ConnectivityMap } from "@/features/connectivity/components/ConnectivityMap";
import {
  getDirectionsUrl,
  getReliabilityTier,
} from "@/features/connectivity/lib/connectivity-service";
import type { ConnectivityLocation, DemoConnectivityPlan } from "@/features/connectivity/types";

interface ConnectivityDetailViewProps {
  spot: ConnectivityLocation;
  plans: readonly DemoConnectivityPlan[];
  plansError?: string | null;
}

const SECURITY_LABELS = {
  encrypted: { label: "Encrypted WiFi", variant: "success" as const },
  portal: { label: "Captive Portal", variant: "amber" as const },
  open: { label: "Open Network", variant: "coral" as const },
};

export function ConnectivityDetailView({
  spot,
  plans,
  plansError = null,
}: ConnectivityDetailViewProps) {
  const reliability = getReliabilityTier(spot.reliabilityScore);
  const securityMeta = SECURITY_LABELS[spot.security.level];
  const directionsUrl = getDirectionsUrl(spot.coordinates.lat, spot.coordinates.lng);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/connectivity"
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-muted"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Stay Connected</span>
        </Link>

        <Badge variant="amber">
          {spot.isDemo ? "Simulated Pune Demo Data" : `Source: ${spot.provenance}`}
        </Badge>
      </div>

      <section className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="navy">{spot.category}</Badge>
              <Badge variant={reliability.variant}>
                Reliability {spot.reliabilityScore}% · {reliability.label}
              </Badge>
              <Badge variant={securityMeta.variant}>{securityMeta.label}</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy-brand sm:text-3xl">
              {spot.name}
            </h1>
            <p className="text-sm font-medium text-text-muted">
              {spot.area} · {spot.address}
            </p>
          </div>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <span>Get Directions</span>
            <ExternalLinkIcon className="h-4 w-4" />
          </a>
        </div>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-text-primary sm:text-base">
          {spot.description}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Connectivity Quality</CardTitle>
              <CardDescription>
                {spot.isDemo
                  ? "Simulated benchmark snapshot stored in Supabase for Phase 1 demonstration."
                  : "Stored connectivity benchmark snapshot."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Internet Speed (Demo)</dt>
                  <dd className="mt-1 text-base font-semibold text-navy-brand">
                    {spot.speedMbps.label}
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Reliability Score (Demo)</dt>
                  <dd className="mt-1 text-base font-semibold text-navy-brand">
                    {spot.reliabilityScore}% ({reliability.label})
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Last Tested Date</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-text-primary">
                    {spot.lastTestedDate}
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Available Options</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {spot.connectivityTypes.map((type) => (
                      <Badge key={type} variant="accent">
                        {type}
                      </Badge>
                    ))}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security & Practical Amenities</CardTitle>
              <CardDescription>
                Network security guidance, power access, seating, and operating hours.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm">
                <p className="font-semibold text-navy-brand">{spot.security.summary}</p>
                <p className="mt-1 text-text-muted">{spot.security.recommendation}</p>
              </div>

              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Charging Availability</dt>
                  <dd className="mt-1 font-medium text-text-primary">
                    {spot.chargingAvailability}
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Seating Availability</dt>
                  <dd className="mt-1 font-medium text-text-primary">{spot.seatingAvailability}</dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface p-4 sm:col-span-2">
                  <dt className="font-mono text-xs text-text-muted">Hours</dt>
                  <dd className="mt-1 font-medium text-text-primary">{spot.hours}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2">
                {spot.amenities.map((amenity) => (
                  <Badge key={amenity} variant="neutral">
                    {amenity}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-4">
            <CardHeader className="mb-3">
              <CardTitle>Location Map</CardTitle>
              <CardDescription>
                Coordinates: {spot.coordinates.lat.toFixed(4)}, {spot.coordinates.lng.toFixed(4)}
              </CardDescription>
            </CardHeader>
            <ConnectivityMap locations={[spot]} selectedId={spot.id} heightClass="h-[340px]" />
          </Card>
        </div>
      </div>

      <ConnectivityGuides plans={plans} plansError={plansError} />
    </div>
  );
}
