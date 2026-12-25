import type { ReactNode } from "react";

export type BadgeVariant =
  "neutral" | "accent" | "navy" | "muted" | "amber" | "coral" | "success" | "danger";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-border-subtle bg-surface text-text-primary",
  accent: "border-border-subtle bg-accent-soft text-accent",
  navy: "border-border-subtle bg-navy-soft text-navy-brand",
  muted: "border-border-subtle bg-surface-muted text-text-muted",
  amber: "border-amber/40 bg-amber-soft text-navy-brand",
  coral: "border-coral/40 bg-coral-soft text-navy-brand",
  success: "border-success/30 bg-success-soft text-success",
  danger: "border-danger/30 bg-danger-soft text-danger",
};

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

export function Badge({ variant = "neutral", className, children }: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center rounded-full border px-3 py-1 font-mono text-xs font-medium",
        BADGE_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
