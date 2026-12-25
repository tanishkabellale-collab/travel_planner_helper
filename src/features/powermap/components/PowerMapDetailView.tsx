import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ArrowLeftIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { CountryPlugGuideSection } from "@/features/powermap/components/CountryPlugGuideSection";
import { PowerMapCanvas } from "@/features/powermap/components/PowerMapCanvas";
import { ReportStatusForm } from "@/features/powermap/components/ReportStatusForm";
import { getDirectionsUrl, getStatusMeta } from "@/features/powermap/lib/powermap-service";
import type { CountryPlugGuide, PowerMapLocation, PowerMapReport } from "@/features/powermap/types";

interface PowerMapDetailViewProps {
  spot: PowerMapLocation;
  reports: readonly PowerMapReport[];
  guides: readonly CountryPlugGuide[];
  guidesError?: string | null;
  isSignedIn: boolean;
}

export function PowerMapDetailView({
  spot,
  reports,
  guides,
  guidesError = null,
  isSignedIn,
}: PowerMapDetailViewProps) {
  const statusMeta = getStatusMeta(spot.reportedStatus);
  const directionsUrl = getDirectionsUrl(spot.coordinates.lat, spot.coordinates.lng);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/features/powermap"
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-muted"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to PowerMap</span>
        </Link>

        <Badge variant="amber">
          {spot.isDemo ? "Simulated Demo Data" : `Source: ${spot.provenance}`}
        </Badge>
      </div>

      <section className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="navy">{spot.category}</Badge>
              <Badge variant={statusMeta.variant}>Status: {statusMeta.label}</Badge>
              <Badge variant={spot.accessType === "free" ? "accent" : "neutral"}>
                {spot.accessType === "free" ? "Free Access" : "Paid Access"}
              </Badge>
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
              <CardTitle>Charging Ports & Access Specifications</CardTitle>
              <CardDescription>
                Available sockets, USB ports, operating hours, and venue access policies.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Socket Types</dt>
                  <dd className="mt-1 font-medium text-navy-brand">
                    {spot.socketTypes.length > 0 ? spot.socketTypes.join(", ") : "Standard AC"}
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">USB & Fast Charging</dt>
                  <dd className="mt-1 font-medium text-navy-brand">
                    {[
                      spot.usbCAvailable ? "USB-C" : null,
                      spot.usbAAvailable ? "USB-A" : null,
                      spot.fastChargingAvailable ? "Fast PD" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "AC outlets only"}
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Operating Hours</dt>
                  <dd className="mt-1 font-medium text-text-primary">{spot.operatingHours}</dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <dt className="font-mono text-xs text-text-muted">Last Reported</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-text-primary">
                    {spot.lastReportedAt}
                  </dd>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4 sm:col-span-2">
                  <dt className="font-mono text-xs text-text-muted">Access Restrictions</dt>
                  <dd className="mt-1 text-sm text-text-primary">{spot.accessRestrictions}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Community Charging Reports ({reports.length})</CardTitle>
                <Badge variant="amber">Simulated & Community Reports</Badge>
              </div>
              <CardDescription>
                Recent availability checks submitted for this charging point.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ReportStatusForm locationSlug={spot.slug} isSignedIn={isSignedIn} />

              {reports.length === 0 ? (
                <p className="rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-muted">
                  No reports recorded for this station yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {reports.map((report) => {
                    const repMeta = getStatusMeta(report.status);
                    return (
                      <li
                        key={report.id}
                        className="rounded-xl border border-border-subtle bg-surface p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={repMeta.variant}>{repMeta.label}</Badge>
                            <span className="font-semibold text-navy-brand">
                              {report.reporterLabel}
                            </span>
                            {report.isDemo ? (
                              <Badge variant="amber">Demo</Badge>
                            ) : (
                              <Badge variant="accent">Community</Badge>
                            )}
                          </div>
                          <span className="font-mono text-text-muted">{report.reportedAt}</span>
                        </div>

                        {report.note ? (
                          <p className="mt-2 leading-relaxed text-text-primary">{report.note}</p>
                        ) : null}

                        {report.portsWorkingCount !== null ? (
                          <p className="mt-1 font-mono text-[11px] text-text-muted">
                            Working ports reported: {report.portsWorkingCount}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-4">
            <CardHeader className="mb-3">
              <CardTitle>Charging Point Map</CardTitle>
              <CardDescription>
                Coordinates: {spot.coordinates.lat.toFixed(4)}, {spot.coordinates.lng.toFixed(4)}
              </CardDescription>
            </CardHeader>
            <PowerMapCanvas locations={[spot]} selectedId={spot.id} heightClass="h-[340px]" />
          </Card>
        </div>
      </div>

      <CountryPlugGuideSection guides={guides} guidesError={guidesError} />
    </div>
  );
}
