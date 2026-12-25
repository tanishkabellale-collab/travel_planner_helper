"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { CareVerificationBadge } from "@/features/verified-care/components/CareVerificationBadge";
import { formatInrAmount } from "@/features/verified-care/lib/care-pricing";
import { getCareDirectionsUrl } from "@/features/verified-care/lib/care-validation";
import type { RankedCareProvider } from "@/features/verified-care/types";

interface CareProviderCardProps {
  provider: RankedCareProvider;
  isSelected: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  onSelect: (id: number) => void;
  onToggleCompare: (id: number) => void;
}

export function CareProviderCard({
  provider,
  isSelected,
  isCompared,
  canAddCompare,
  onSelect,
  onToggleCompare,
}: CareProviderCardProps) {
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const directionsUrl = getCareDirectionsUrl(
    provider.facility.coordinates.lat,
    provider.facility.coordinates.lng,
  );
  const nextAvailableSlot = provider.availability.find((s) => s.available);

  return (
    <article
      id={`care-card-${provider.id}`}
      className={[
        "rounded-2xl border bg-surface-elevated p-5 transition-colors",
        isSelected ? "border-accent ring-2 ring-accent/20" : "border-border-subtle",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="navy">
            #{provider.ranking.rank} · {provider.ranking.totalScore.toFixed(1)}/100
          </Badge>
          <CareVerificationBadge verification={provider.verification} />
          <Badge variant="accent">{provider.specialty.name}</Badge>
        </div>

        <Badge variant="amber">Simulated data</Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onSelect(provider.id)}
            aria-pressed={isSelected}
            className="text-left text-base font-semibold tracking-tight text-navy-brand hover:text-accent"
          >
            {provider.name}
          </button>
          <p className="mt-0.5 text-xs text-text-muted">
            {provider.experienceYears} yrs experience (simulated) · {provider.facility.name} (
            {provider.facility.area})
          </p>
        </div>

        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-navy-brand">
          {provider.distanceKm.toFixed(1)} km away
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-border-subtle bg-surface p-3.5 text-xs sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Est. Total Cost</dt>
          <dd className="mt-0.5 font-mono font-semibold tabular-nums text-navy-brand">
            {provider.fees.isTotalComplete
              ? formatInrAmount(provider.fees.estimatedTotalInr)
              : "Incomplete total"}
          </dd>
          <dd className="mt-0.5 text-[11px] text-text-muted">
            {formatInrAmount(provider.fees.consultationInr)} consult +{" "}
            {formatInrAmount(provider.fees.registrationInr)} reg +{" "}
            {formatInrAmount(provider.fees.bookingInr)} booking
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Simulated Slots</dt>
          <dd className="mt-0.5 font-medium text-text-primary">
            {provider.openSlotCount} of {provider.availability.length} open
          </dd>
          <dd className="mt-0.5 text-[11px] text-text-muted">
            {nextAvailableSlot
              ? `Next: ${nextAvailableSlot.dayLabel} · ${nextAvailableSlot.timeLocal} IST`
              : "No open demo slots"}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Synthetic Reviews</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-text-primary">
            {provider.reviews.averageRating !== null
              ? `${provider.reviews.averageRating.toFixed(1)} / 5 (${provider.reviews.count})`
              : "No reviews"}
          </dd>
          <dd className="mt-0.5 text-[11px] text-text-muted">
            {provider.verification.isStale
              ? "Evidence expired — recheck required"
              : `Checked ${provider.verification.lastCheckedAt.slice(0, 10)}`}
          </dd>
        </div>
      </dl>

      {!provider.fees.isTotalComplete ? (
        <p className="mt-2 rounded-lg border border-amber/40 bg-amber-soft px-3 py-1.5 text-xs text-navy-brand">
          <strong>Incomplete fee total flagged:</strong> Missing fee components (
          {provider.fees.unknownComponents.join(", ")}) are treated as unknown, not zero, and are
          not considered within budget.
        </p>
      ) : null}

      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {provider.ranking.reasons.map((reason) => (
            <span
              key={reason}
              className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-text-muted"
            >
              {reason}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowScoreBreakdown((prev) => !prev)}
            aria-expanded={showScoreBreakdown}
            className="font-medium text-navy-brand underline decoration-border-subtle underline-offset-4 hover:text-accent"
          >
            {showScoreBreakdown ? "Hide ranking breakdown" : "Why this ranked here (35/25/20/15/5)"}
          </button>

          <span className="text-[11px] text-text-muted">
            Prototype sort score — not clinical quality
          </span>
        </div>

        {showScoreBreakdown ? (
          <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs">
            {provider.ranking.components.map((comp) => (
              <div key={comp.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-primary">
                    {comp.label} ({comp.weightPercent}%)
                  </span>
                  <span className="font-mono tabular-nums text-navy-brand">
                    {comp.normalizedScore.toFixed(0)}/100 → +{comp.weightedContribution.toFixed(1)}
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
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={`/features/verified-care/${provider.slug}`} variant="primary" size="sm">
            View Profile
          </LinkButton>

          <button
            type="button"
            onClick={() => onToggleCompare(provider.id)}
            disabled={!isCompared && !canAddCompare}
            aria-pressed={isCompared}
            className={[
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              isCompared
                ? "border-navy-brand bg-navy-brand text-white"
                : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50",
            ].join(" ")}
          >
            {isCompared ? "Comparing ✓" : "Compare"}
          </button>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
          >
            <span>Clinic Map</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 text-text-muted" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => onSelect(provider.id)}
          className="text-xs font-medium text-accent hover:underline"
        >
          {isSelected ? "Highlighted on map" : "Show on map"}
        </button>
      </div>
    </article>
  );
}
