import type { ReactNode } from "react";

export type BadgeVariant = "neutral" | "accent" | "navy" | "muted";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-border-subtle bg-surface text-text-primary",
  accent: "border-border-subtle bg-accent-soft text-accent",
  navy: "border-border-subtle bg-navy-soft text-navy-brand",
  muted: "border-border-subtle bg-surface-muted text-text-muted",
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
