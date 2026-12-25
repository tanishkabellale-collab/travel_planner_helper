import Link from "next/link";
import type { ReactNode } from "react";

interface LoadingStateProps {
  label?: string;
  rows?: number;
}

export function LoadingState({ label = "Loading content", rows = 3 }: LoadingStateProps) {
  const rowIndices = Array.from({ length: Math.max(1, rows) }, (_, index) => index);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="rounded-2xl border border-border-subtle bg-surface-elevated p-6"
    >
      <span className="sr-only">{label}</span>
      <div className="animate-pulse space-y-4">
        <div className="h-4 w-32 rounded-md bg-border-subtle" />
        <div className="h-6 w-2/3 rounded-md bg-border-subtle" />
        <div className="space-y-2 pt-2">
          {rowIndices.map((index) => (
            <div key={index} className="h-4 w-full rounded-md bg-surface" />
          ))}
        </div>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"
      >
        {icon ?? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-5 w-5"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      <div className="min-w-0 space-y-2">
        <h2 className="text-lg font-semibold text-navy-brand">{title}</h2>
        <p className="max-w-xl text-sm leading-relaxed text-text-muted">{description}</p>
      </div>

      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          {actionLabel}
        </Link>
      ) : actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  referenceId?: string;
  onRetry?: () => void;
  retryLabel?: string;
  homeHref?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  referenceId,
  onRetry,
  retryLabel = "Try again",
  homeHref,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8"
    >
      <div
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface font-mono text-sm font-semibold text-navy-brand"
      >
        !
      </div>

      <div className="min-w-0 space-y-2">
        <h2 className="text-lg font-semibold text-navy-brand">{title}</h2>
        <p className="max-w-xl text-sm leading-relaxed text-text-muted">{message}</p>
        {referenceId ? (
          <p className="font-mono text-xs text-text-muted">Reference: {referenceId}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            {retryLabel}
          </button>
        ) : null}
        {homeHref ? (
          <Link
            href={homeHref}
            className="inline-flex items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-elevated"
          >
            Return to overview
          </Link>
        ) : null}
      </div>
    </div>
  );
}
