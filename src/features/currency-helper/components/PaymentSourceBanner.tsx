import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { formatPaymentCheckedDate, isPaymentRecordStale } from "../lib/payment-freshness";
import type { PaymentSourceStatus } from "../types";

interface PaymentSourceBannerProps {
  status: PaymentSourceStatus;
  sourceUrl: string;
  sourceLabel: string;
  checkedAt: string | null;
  staleAfterDays?: number;
  nowMs?: number;
}

const STATUS_META: Record<
  PaymentSourceStatus,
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

export function PaymentSourceBanner({
  status,
  sourceUrl,
  sourceLabel,
  checkedAt,
  staleAfterDays = 30,
  nowMs,
}: PaymentSourceBannerProps) {
  const statusMeta = STATUS_META[status];
  const freshness = isPaymentRecordStale(checkedAt, staleAfterDays, nowMs);

  return (
    <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-muted">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        <span className="font-mono text-text-primary tabular-nums">
          Last checked: {formatPaymentCheckedDate(checkedAt)}
        </span>
        {freshness.stale ? (
          <Badge variant="amber">
            Refresh due ({staleAfterDays === 1 ? "daily" : `${staleAfterDays}d`})
          </Badge>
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
    </div>
  );
}
