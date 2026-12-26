import { CheckCircle2, AlertTriangle, HelpCircle, Info } from "lucide-react";
import type { FactStatus } from "@/lib/types";
import { STATUS_COPY } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: FactStatus;
  className?: string;
}

const STATUS_STYLES: Record<FactStatus, string> = {
  verified: "bg-[var(--verified-bg)] text-[#6FD4A4] border-[#4CC38A]/35",
  needs_verification: "bg-[var(--pending-bg)] text-[#F0C05E] border-[#E2A83B]/35",
  unknown: "bg-[var(--unknown-bg)] text-[#C2C9D4] border-[#9AA3B2]/30",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium leading-none whitespace-nowrap",
        STATUS_STYLES[status],
        className
      )}
      title={copy.description}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{copy.label}</span>
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-raised)]/90 px-2.5 py-1 text-[12px] font-medium leading-none text-[var(--muted)] whitespace-nowrap",
        className
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
      <span>Demo data</span>
    </span>
  );
}
