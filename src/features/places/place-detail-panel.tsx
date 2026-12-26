"use client";

import Link from "next/link";
import {
  Bookmark,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  Navigation,
} from "lucide-react";
import { FACT_KEY_MAP, PLACE_TYPE_LABELS } from "@/lib/constants";
import type { PlaceSummary } from "@/lib/types";
import { formatFactValue, formatShortDate, getDirectionsUrl } from "@/lib/utils";
import { PlaceCardIllustration } from "@/components/heritage-art";
import { DemoBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

interface PlaceDetailPanelProps {
  place: PlaceSummary;
  isSaved: boolean;
  onToggleSave: (placeId: string) => void;
  onReportClick: (place: PlaceSummary) => void;
  showFullPageLink?: boolean;
}

export function PlaceDetailPanel({
  place,
  isSaved,
  onToggleSave,
  onReportClick,
  showFullPageLink = true,
}: PlaceDetailPanelProps) {
  const latestChecked = place.facts
    .map((f) => f.checked_at)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);

  const uniqueSources = Array.from(
    new Set(
      place.facts
        .map((f) => f.source_name)
        .filter((s): s is string => Boolean(s))
    )
  );

  return (
    <article className="gold-ornament-border overflow-hidden rounded-[16px] bg-[var(--card)]">
      {/* Header Illustration / Photo slot */}
      <div className="relative h-[164px] w-full overflow-hidden border-b border-[var(--border-subtle)]">
        <PlaceCardIllustration type={place.type} className="h-full w-full object-cover" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {place.is_demo ? <DemoBadge /> : null}
          <StatusBadge status={place.overall_status} />
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
          {PLACE_TYPE_LABELS[place.type]}
        </p>
        <h2 className="mt-0.5 font-heading text-[26px] font-bold leading-tight text-[var(--maroon)]">
          {place.name}
        </h2>
        <p className="mt-1 flex items-start gap-1.5 text-[15px] text-[var(--ink-muted)]">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-[var(--maroon)]" aria-hidden="true" />
          <span>
            {place.address ? `${place.address}, ` : ""}
            {place.city}, {place.state}
          </span>
        </p>

        {/* Two-column fact list: value + status + provenance */}
        <div className="mt-4">
          <h3 className="mb-2 text-[14px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
            Facts & verification
          </h3>
          {place.facts.length === 0 ? (
            <p className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-3 text-[15px] text-[var(--ink-muted)]">
              No facts recorded yet. Help by submitting the first check.
            </p>
          ) : (
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {place.facts.map((fact) => {
                const meta = FACT_KEY_MAP.get(fact.key);
                return (
                  <div
                    key={fact.id}
                    className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-3 min-w-0"
                  >
                    <dt className="text-[12px] font-semibold text-[var(--ink-muted)] truncate">
                      {meta?.label ?? fact.key}
                    </dt>
                    <dd className="mt-0.5 text-[16px] font-bold text-[var(--ink)] tabular-nums break-words">
                      {formatFactValue(fact.value, fact.unit)}
                    </dd>
                    <div className="mt-2">
                      <StatusBadge status={fact.status} />
                    </div>
                  </div>
                );
              })}
            </dl>
          )}
        </div>

        {/* Last checked & source provenance */}
        <div className="mt-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)]/75 p-3 text-[14px] text-[var(--ink-muted)]">
          <p>
            <strong className="text-[var(--ink)]">Last checked:</strong>{" "}
            {formatShortDate(latestChecked)}
          </p>
          <p className="mt-1">
            <strong className="text-[var(--ink)]">Source:</strong>{" "}
            {uniqueSources.length > 0
              ? uniqueSources.join(" · ")
              : place.source_name ?? "No source recorded yet"}
            {place.source_licence ? ` (${place.source_licence})` : ""}
          </p>
          {place.external_url ? (
            <p className="mt-1">
              <a
                href={place.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--maroon)] underline"
              >
                View source on OpenStreetMap
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </p>
          ) : null}
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="primary" className="flex-1 min-w-[140px]">
            <a
              href={getDirectionsUrl(place.lat, place.lng, place.name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Get directions
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onToggleSave(place.id)}
            aria-pressed={isSaved}
            className="flex-1 min-w-[132px]"
          >
            {isSaved ? (
              <Heart className="h-4 w-4 fill-[var(--maroon)] text-[var(--maroon)]" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
            {isSaved ? "Saved" : "Save place"}
          </Button>
          <Button
            type="button"
            variant="maroon"
            onClick={() => onReportClick(place)}
            className="w-full"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            Report issue
          </Button>
        </div>

        {showFullPageLink ? (
          <div className="mt-3 text-center">
            <Link
              href={`/places/${place.id}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-[var(--maroon)] underline underline-offset-2"
            >
              Open full place page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </div>
    </article>
  );
}
