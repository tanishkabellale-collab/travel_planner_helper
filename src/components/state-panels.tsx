"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Compass, RotateCcw, WifiOff } from "lucide-react";
import { Button } from "./ui/button";

export function useOfflineStatus(): boolean {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return offline;
}

export function OfflineBanner() {
  const isOffline = useOfflineStatus();
  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--amber)] px-4 py-2 text-[14px] font-medium text-[var(--ink)]"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        You appear to be offline. Emergency numbers (112, 181, 1363, 139) remain ready to dial.
      </span>
    </div>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cream)] text-[var(--maroon)] border border-[var(--border)]">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-[24px] font-bold text-[var(--maroon)]">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-[420px] text-[16px] text-[var(--ink-muted)]">
        {message}
      </p>
      {actionLabel && onAction ? (
        <Button className="mt-4" variant="outline" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[16px] border border-[#E5B8B4] bg-[var(--danger-bg)] p-6 text-center"
    >
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--danger)] border border-[#E5B8B4]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-[22px] font-bold text-[var(--danger)]">
        Something went wrong
      </h3>
      <p className="mt-2 text-[16px] text-[var(--ink)]">{message}</p>
      {onRetry ? (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function PlaceCardSkeleton() {
  return (
    <div
      className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--card)] p-4 animate-pulse"
      aria-hidden="true"
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="h-[140px] w-full shrink-0 rounded-[12px] bg-[#ECDFC2] sm:w-[168px]" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-2/3 rounded bg-[#ECDFC2]" />
          <div className="h-4 w-1/2 rounded bg-[#ECDFC2]" />
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-[#ECDFC2]" />
            <div className="h-6 w-20 rounded-full bg-[#ECDFC2]" />
          </div>
          <div className="h-11 w-32 rounded-[8px] bg-[#ECDFC2]" />
        </div>
      </div>
    </div>
  );
}
