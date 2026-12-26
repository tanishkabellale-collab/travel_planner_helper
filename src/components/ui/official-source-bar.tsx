import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { formatCheckedDate, isRecordStale } from "@/lib/jobs/stale-facts";

export type OfficialStatus = "verified_official" | "needs_verification" | "unknown";

interface OfficialSourceBarProps {
  status: OfficialStatus;
  sourceUrl?: string | null;
  sourceLabel: string;
  checkedAt?: string | null;
  staleAfterDays?: number;
  note?: string;
}

const STATUS_META: Record<
  OfficialStatus,
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  verified_official: {
    label: "Official source",
    className:
      "border-[var(--verified)]/40 bg-[var(--verified)]/12 text-[var(--verified)]",
    Icon: CheckCircle2,
  },
  needs_verification: {
    label: "Needs verification",
    className:
      "border-[var(--pending)]/40 bg-[var(--pending)]/12 text-[var(--pending)]",
    Icon: AlertTriangle,
  },
  unknown: {
    label: "Unknown",
    className:
      "border-[var(--unknown)]/40 bg-[var(--unknown)]/12 text-[var(--unknown)]",
    Icon: HelpCircle,
  },
};

export function OfficialStatusPill({ status }: { status: OfficialStatus }) {
  const { label, className, Icon } = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function OfficialSourceBar({
  status,
  sourceUrl,
  sourceLabel,
  checkedAt,
  staleAfterDays = 30,
  note,
}: OfficialSourceBarProps) {
  const freshness = isRecordStale(checkedAt, staleAfterDays);

  return (
    <div className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/70 p-3 text-[13px] text-[var(--muted)]">
      <div className="flex flex-wrap items-center gap-2">
        <OfficialStatusPill status={status} />
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Last checked: <strong className="text-[var(--text)]">{formatCheckedDate(checkedAt)}</strong>
        </span>
        {freshness.stale && (
          <span className="rounded-full border border-[var(--pending)]/40 bg-[var(--pending)]/12 px-2 py-0.5 text-[12px] font-medium text-[var(--pending)]">
            Refresh due ({staleAfterDays === 1 ? "daily" : `${staleAfterDays}d`})
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] underline underline-offset-2 hover:text-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {sourceLabel}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span>Source: {sourceLabel}</span>
        )}
      </div>
      {note ? <p className="text-[12px] leading-relaxed text-[var(--muted)]">{note}</p> : null}
    </div>
  );
}

export function AdviceDisclaimer({ topic = "legal, financial, or insurance" }: { topic?: string }) {
  return (
    <p
      role="note"
      className="rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)]/80 px-4 py-3 text-[14px] leading-relaxed text-[var(--muted)]"
    >
      <strong className="text-[var(--text)]">Note:</strong> Rules, fees, and policy terms change
      without notice. Verify directly with the linked official source before booking or travelling.
      Travelerly provides sourced reference information — not {topic} advice.
    </p>
  );
}
