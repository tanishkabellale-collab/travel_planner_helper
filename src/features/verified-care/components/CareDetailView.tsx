"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ArrowLeftIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { CareMapCanvas } from "@/features/verified-care/components/CareMapCanvas";
import { CareSafetyBanner } from "@/features/verified-care/components/CareSafetyBanner";
import { CareVerificationBadge } from "@/features/verified-care/components/CareVerificationBadge";
import { formatInrAmount } from "@/features/verified-care/lib/care-pricing";
import { getCareDirectionsUrl } from "@/features/verified-care/lib/care-validation";
import type { CareAvailabilitySlot, RankedCareProvider } from "@/features/verified-care/types";

interface CareDetailViewProps {
  provider: RankedCareProvider;
  peerProviders: readonly RankedCareProvider[];
  demoAnchorDate: string;
  timezone: string;
}

export function CareDetailView({
  provider,
  peerProviders,
  demoAnchorDate,
  timezone,
}: CareDetailViewProps) {
  const [selectedDemoSlot, setSelectedDemoSlot] = useState<CareAvailabilitySlot | null>(null);
  const directionsUrl = getCareDirectionsUrl(
    provider.facility.coordinates.lat,
    provider.facility.coordinates.lng,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/features/verified-care"
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-muted"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to VerifiedCareFinder</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="amber">Simulated data</Badge>
          <CareVerificationBadge verification={provider.verification} />
        </div>
      </div>

      <CareSafetyBanner demoAnchorDate={demoAnchorDate} timezone={timezone} />

      <section className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">{provider.specialty.name}</Badge>
              <Badge variant="navy">
                Demo Rank #{provider.ranking.rank} · {provider.ranking.totalScore.toFixed(1)}/100
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy-brand sm:text-3xl">
              {provider.name}
            </h1>
            <p className="text-sm text-text-muted">
              {provider.experienceYears} years experience (simulated) · {provider.facility.name} ·{" "}
              {provider.facility.area}, {provider.facility.city} ({provider.distanceKm.toFixed(1)}{" "}
              km from Pune Central)
            </p>
          </div>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <span>Open Clinic Directions</span>
            <ExternalLinkIcon className="h-4 w-4" />
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Transparent Cost Breakdown</CardTitle>
                <Badge variant="amber">Simulated Fees</Badge>
              </div>
              <CardDescription>
                Estimated total sums known consultation, registration, and booking charges. Missing
                components remain unknown, never zero.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface text-sm">
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-text-muted">Consultation Fee</dt>
                  <dd className="font-mono font-semibold tabular-nums text-navy-brand">
                    {formatInrAmount(provider.fees.consultationInr)}{" "}
                    <span className="text-[11px] font-normal text-text-muted">
                      ({provider.fees.consultationState})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-text-muted">Registration Fee</dt>
                  <dd className="font-mono font-semibold tabular-nums text-navy-brand">
                    {formatInrAmount(provider.fees.registrationInr)}{" "}
                    <span className="text-[11px] font-normal text-text-muted">
                      ({provider.fees.registrationState})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-text-muted">Booking Fee</dt>
                  <dd className="font-mono font-semibold tabular-nums text-navy-brand">
                    {formatInrAmount(provider.fees.bookingInr)}{" "}
                    <span className="text-[11px] font-normal text-text-muted">
                      ({provider.fees.bookingState})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 bg-accent-soft/60 px-4 py-3">
                  <dt className="font-semibold text-navy-brand">Estimated Total</dt>
                  <dd className="font-mono text-base font-bold tabular-nums text-accent">
                    {provider.fees.isTotalComplete
                      ? formatInrAmount(provider.fees.estimatedTotalInr)
                      : "Incomplete total (flagged)"}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-text-muted">
                Source: <span className="font-mono">{provider.fees.feeSource}</span> · Updated:{" "}
                <span className="font-mono">{provider.fees.feeUpdatedAt}</span>.{" "}
                {provider.fees.exclusionsNote}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Credential Verification Evidence</CardTitle>
                <CareVerificationBadge verification={provider.verification} />
              </div>
              <CardDescription>{provider.verification.disclaimer}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs">
                  <dt className="font-mono text-[11px] text-text-muted">Status &amp; Match</dt>
                  <dd className="mt-1 font-medium text-navy-brand">
                    {provider.verification.badgeLabel} ({provider.verification.matchStatus})
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs">
                  <dt className="font-mono text-[11px] text-text-muted">Evidence Source</dt>
                  <dd className="mt-1 font-mono text-text-primary">
                    {provider.verification.source}
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs">
                  <dt className="font-mono text-[11px] text-text-muted">Reviewer Label</dt>
                  <dd className="mt-1 text-text-primary">{provider.verification.reviewerLabel}</dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs">
                  <dt className="font-mono text-[11px] text-text-muted">Last Checked</dt>
                  <dd className="mt-1 font-mono text-text-primary">
                    {provider.verification.lastCheckedAt}
                  </dd>
                </div>
              </dl>

              <p className="rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-muted">
                {provider.verification.notes} Future production verification may integrate ABDM
                Healthcare Professionals Registry (HPR) and Health Facility Registry (HFR) subject
                to formal authorization and onboarding.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Simulated Availability Slots</CardTitle>
                <Badge variant="amber">Simulated Slots · {timezone}</Badge>
              </div>
              <CardDescription>
                Offsets relative to demo anchor date {demoAnchorDate} ({timezone}). Selecting a slot
                shows a non-transactional demo preview only—no booking or payment is made.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {provider.availability.map((slot) => {
                  const chosen = selectedDemoSlot?.id === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedDemoSlot(slot)}
                      className={[
                        "rounded-xl border p-3 text-left text-xs transition-colors",
                        !slot.available
                          ? "cursor-not-allowed border-border-subtle bg-surface-muted/60 text-text-muted opacity-65"
                          : chosen
                            ? "border-accent bg-accent-soft text-navy-brand"
                            : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                      ].join(" ")}
                    >
                      <p className="font-semibold">{slot.dayLabel}</p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                        {slot.timeLocal} IST
                      </p>
                      <p className="mt-1 font-mono text-[10px] uppercase">
                        {slot.available ? "Open (Simulated)" : "Unavailable"}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedDemoSlot ? (
                <div
                  role="status"
                  className="rounded-xl border border-accent/40 bg-accent-soft p-4 text-xs text-navy-brand"
                >
                  <p className="font-semibold">
                    Simulated Slot Selected: {selectedDemoSlot.dayLabel} at{" "}
                    {selectedDemoSlot.timeLocal} IST ({provider.name})
                  </p>
                  <p className="mt-1 text-text-muted">
                    Demo preview only: no real appointment, patient intake, or payment is created.
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <CareMapCanvas
            providers={[provider]}
            originLat={provider.facility.coordinates.lat}
            originLng={provider.facility.coordinates.lng}
            selectedId={provider.id}
            heightClass="h-[280px]"
          />

          <Card>
            <CardHeader>
              <CardTitle>Prototype Ranking Breakdown</CardTitle>
              <CardDescription>{provider.ranking.disclaimer}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {provider.ranking.components.map((comp) => (
                <div key={comp.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-text-primary">
                      {comp.label} ({comp.weightPercent}%)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-navy-brand">
                      {comp.normalizedScore.toFixed(0)}/100 → +
                      {comp.weightedContribution.toFixed(1)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${Math.min(100, Math.max(0, comp.normalizedScore))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-text-muted">{comp.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Synthetic Reviews &amp; Peers</CardTitle>
                <Badge variant="amber">Simulated Reviews</Badge>
              </div>
              <CardDescription>
                {provider.reviews.averageRating !== null
                  ? `Average ${provider.reviews.averageRating.toFixed(1)}/5 across ${provider.reviews.count} synthetic reviews (Bayesian damped score ${provider.reviews.bayesianScore.toFixed(1)}/100). Ratings are synthetic and not clinical outcomes.`
                  : "No synthetic reviews recorded for this profile."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {peerProviders.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase text-text-muted">
                    Compare other {provider.specialty.name} profiles
                  </p>
                  {peerProviders.map((peer) => (
                    <div
                      key={peer.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-brand">{peer.name}</p>
                        <p className="truncate text-text-muted">
                          {peer.facility.area} ·{" "}
                          {peer.fees.isTotalComplete
                            ? formatInrAmount(peer.fees.estimatedTotalInr)
                            : "Incomplete fees"}
                        </p>
                      </div>
                      <LinkButton
                        href={`/features/verified-care/${peer.slug}`}
                        variant="outline"
                        size="sm"
                      >
                        Open
                      </LinkButton>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
