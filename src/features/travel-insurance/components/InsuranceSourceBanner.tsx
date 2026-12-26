import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { formatInsuranceCheckedDate, isInsuranceRecordStale } from "../lib/insurance-freshness";
import type { InsuranceSourceStatus } from "../types";

interface InsuranceSourceBannerProps {
  status: InsuranceSourceStatus;
  sourceUrl: string;
  sourceLabel: string;
  checkedAt: string | null;
  staleAfterDays?: number;
  note?: string;
  nowMs?: number;
}

const STATUS_META: Record<
  InsuranceSourceStatus,
  { label: string; variant: "success" | "amber" | "muted" }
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

export function InsuranceSourceBanner({
  status,
  sourceUrl,
  sourceLabel,
  checkedAt,
  staleAfterDays = 30,
  note,
  nowMs,
}: InsuranceSourceBannerProps) {
  const statusMeta = STATUS_META[status];
  const freshness = isInsuranceRecordStale(checkedAt, staleAfterDays, nowMs);

  return (
    <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-muted">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        <span className="font-mono text-text-primary tabular-nums">
          Last checked: {formatInsuranceCheckedDate(checkedAt)}
        </span>
        {freshness.stale ? (
          <Badge variant="amber">Refresh due ({staleAfterDays}d)</Badge>
        ) : (
          <Badge variant="neutral">Within {staleAfterDays}d check window</Badge>
        )}
      </div>

      <div className="min-w-0">
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex max-w-full items-start gap-1.5 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="min-w-0 break-words">{sourceLabel}</span>
          <ExternalLinkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        </a>
      </div>

      {note ? (
        <p className="rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-2 text-xs leading-relaxed text-text-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}
