import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { VISA_RULES_STALE_DAYS } from "../data/visas-official-data";
import { formatVisaCheckedDate, isVisaRecordStale } from "../lib/visa-freshness";
import type { VisaSourceStatus } from "../types";

interface VisaSourceBannerProps {
  status: VisaSourceStatus;
  sourceLabel: string;
  sourceUrl: string;
  secondarySourceUrl: string | null;
  checkedAt: string | null;
  nowMs?: number;
}

const SOURCE_META: Record<
  VisaSourceStatus,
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

export function VisaSourceBanner({
  status,
  sourceLabel,
  sourceUrl,
  secondarySourceUrl,
  checkedAt,
  nowMs,
}: VisaSourceBannerProps) {
  const statusMeta = SOURCE_META[status];
  const freshness = isVisaRecordStale(checkedAt, VISA_RULES_STALE_DAYS, nowMs);

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-muted">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        <span className="font-mono text-text-primary tabular-nums">
          Last checked: {formatVisaCheckedDate(checkedAt)}
        </span>
        {freshness.stale ? (
          <Badge variant="amber">Refresh due · {VISA_RULES_STALE_DAYS}d window</Badge>
        ) : (
          <Badge variant="neutral">Within {VISA_RULES_STALE_DAYS}d check window</Badge>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="min-w-0 break-words">{sourceLabel}</span>
          <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
        </a>

        {secondarySourceUrl && secondarySourceUrl !== sourceUrl ? (
          <a
            href={secondarySourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 font-medium text-navy-brand underline underline-offset-2 hover:text-accent focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="min-w-0 break-words">Cross-check official government portal</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
