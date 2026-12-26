import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { FLIGHT_RULES_STALE_DAYS } from "../data/flights-official-data";
import { formatCheckedDate, isRecordStale } from "../lib/flight-freshness";
import type { FlightSourceRecord, OfficialSourceStatus } from "../types";

interface FlightSourceBannerProps {
  status: OfficialSourceStatus;
  citation: string;
  sourceUrl: string;
  sourceRecord: FlightSourceRecord;
  nowMs?: number;
}

const STATUS_DISPLAY: Record<
  OfficialSourceStatus,
  {
    label: string;
    variant: "success" | "amber" | "muted";
  }
> = {
  verified_official: {
    label: "Official source",
    variant: "success",
  },
  needs_verification: {
    label: "Needs verification",
    variant: "amber",
  },
  unknown: {
    label: "Unknown",
    variant: "muted",
  },
};

export function FlightSourceBanner({
  status,
  citation,
  sourceUrl,
  sourceRecord,
  nowMs,
}: FlightSourceBannerProps) {
  const statusMeta = STATUS_DISPLAY[status];
  const freshness = isRecordStale(sourceRecord.fetchedAt, FLIGHT_RULES_STALE_DAYS, nowMs);

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-muted">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        <span className="font-mono text-text-primary tabular-nums">
          Last checked: {formatCheckedDate(sourceRecord.fetchedAt)}
        </span>
        {freshness.stale ? (
          <Badge variant="amber">Refresh due ({FLIGHT_RULES_STALE_DAYS}d window)</Badge>
        ) : (
          <Badge variant="neutral">Within {FLIGHT_RULES_STALE_DAYS}d check window</Badge>
        )}
      </div>

      <div className="min-w-0 space-y-1">
        <p className="font-medium text-text-primary">Cited clause &amp; source</p>
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex max-w-full items-start gap-1.5 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="min-w-0 break-words">{citation}</span>
          <ExternalLinkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        </a>
        <p className="text-[11px] text-text-subtle">Publisher: {sourceRecord.publisher}</p>
      </div>

      {sourceRecord.note ? (
        <p className="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs leading-relaxed text-text-muted">
          {sourceRecord.note}
        </p>
      ) : null}
    </div>
  );
}
