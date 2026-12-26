import { CheckCircle2, AlertTriangle, HelpCircle, Info } from "lucide-react";
import type { FactStatus } from "@/lib/types";
import { STATUS_COPY } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: FactStatus;
  className?: string;
}

const STATUS_STYLES: Record<FactStatus, string> = {
  verified: "bg-[var(--success-bg)] text-[var(--green)] border-[#B8D7C7]",
  needs_verification: "bg-[var(--amber)]/55 text-[#5E3B00] border-[#D8A84E]",
  unknown: "bg-[var(--unknown-bg)] text-[var(--unknown-ink)] border-[#CFC5B5]",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const copy = STATUS_COPY[status];
  const Icon =
    status === "verified"
      ? CheckCircle2
      : status === "needs_verification"
        ? AlertTriangle
        : HelpCircle;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold leading-none whitespace-nowrap",
        STATUS_STYLES[status],
        className
      )}
      title={copy.description}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{copy.label}</span>
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)]/95 px-2.5 py-1 text-[12px] font-semibold leading-none text-[var(--maroon)] whitespace-nowrap",
        className
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Demo data</span>
    </span>
  );
}
