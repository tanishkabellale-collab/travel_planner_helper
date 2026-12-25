"use client";

import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { CareVerificationBadge } from "@/features/verified-care/components/CareVerificationBadge";
import { formatInrAmount } from "@/features/verified-care/lib/care-pricing";
import type { RankedCareProvider } from "@/features/verified-care/types";

interface CareCompareDrawerProps {
  providers: readonly RankedCareProvider[];
  onRemove: (id: number) => void;
  onClear: () => void;
}

export function CareCompareDrawer({ providers, onRemove, onClear }: CareCompareDrawerProps) {
  if (providers.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="care-compare-heading"
      className="space-y-4 rounded-2xl border border-navy-brand/20 bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="care-compare-heading"
              className="text-base font-bold text-navy-brand sm:text-lg"
            >
              Compare Selected Profiles ({providers.length}/3)
            </h2>
            <Badge variant="amber">Simulated Data</Badge>
          </div>
          <p className="mt-0.5 text-xs text-text-muted">
            Side-by-side comparison of credentials, itemized fees, availability, and prototype
            ranking scores (not clinical quality).
          </p>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-muted"
        >
          Clear Comparison
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle">
              <th className="py-2.5 pr-4 font-mono text-[11px] uppercase text-text-muted">
                Dimension
              </th>
              {providers.map((doc) => (
                <th key={doc.id} className="min-w-[190px] px-3 py-2.5 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-brand">{doc.name}</p>
                      <p className="text-[11px] font-normal text-text-muted">
                        #{doc.ranking.rank} · {doc.specialty.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(doc.id)}
                      aria-label={`Remove ${doc.name} from comparison`}
                      className="rounded-md border border-border-subtle px-2 py-0.5 text-[11px] font-medium text-text-muted hover:bg-surface-muted hover:text-text-primary"
                    >
                      Remove
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Prototype Score</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5 font-mono font-semibold text-navy-brand">
                  {doc.ranking.totalScore.toFixed(1)} / 100
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Verification Evidence</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5">
                  <CareVerificationBadge verification={doc.verification} />
                  <p className="mt-1 text-[11px] text-text-muted">
                    Checked {doc.verification.lastCheckedAt.slice(0, 10)} ·{" "}
                    {doc.verification.source}
                  </p>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Clinic &amp; Distance</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5 text-text-primary">
                  <p className="font-medium">{doc.facility.name}</p>
                  <p className="text-[11px] text-text-muted">
                    {doc.facility.area} · {doc.distanceKm.toFixed(1)} km away
                  </p>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Estimated Total Cost</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5">
                  <p className="font-mono font-semibold text-navy-brand">
                    {doc.fees.isTotalComplete
                      ? formatInrAmount(doc.fees.estimatedTotalInr)
                      : "Incomplete total (flagged)"}
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Consult {formatInrAmount(doc.fees.consultationInr)} · Reg{" "}
                    {formatInrAmount(doc.fees.registrationInr)} · Book{" "}
                    {formatInrAmount(doc.fees.bookingInr)}
                  </p>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Simulated Availability</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5 text-text-primary">
                  {doc.openSlotCount} of {doc.availability.length} open
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Synthetic Reviews</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5 text-text-primary">
                  {doc.reviews.averageRating !== null
                    ? `${doc.reviews.averageRating.toFixed(1)}/5 (${doc.reviews.count})`
                    : "None"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-text-muted">Profile Link</td>
              {providers.map((doc) => (
                <td key={doc.id} className="px-3 py-2.5">
                  <LinkButton
                    href={`/features/verified-care/${doc.slug}`}
                    variant="outline"
                    size="sm"
                  >
                    Inspect Details
                  </LinkButton>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
