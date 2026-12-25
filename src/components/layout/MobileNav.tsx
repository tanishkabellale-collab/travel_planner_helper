"use client";

import { useEffect, useRef } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { NavLinks } from "@/components/layout/NavLinks";
import { LinkButton } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/Icons";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  isConfigured: boolean;
}

export function MobileNav({ isOpen, onClose, userEmail, isConfigured }: MobileNavProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-navy-brand/40 backdrop-blur-[1px]"
      />

      <div className="relative flex h-full w-80 max-w-[85vw] flex-col border-r border-border-subtle bg-surface-elevated shadow-lg">
        <div className="flex h-16 items-center justify-between gap-3 border-b border-border-subtle px-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-brand font-mono text-xs font-semibold text-white"
            >
              TH
            </span>
            <span className="truncate text-sm font-semibold text-navy-brand">Traveler Helper</span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-text-primary hover:bg-surface-muted"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Mobile platform modules" className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-xs font-medium uppercase tracking-wider text-text-muted">
            Modules
          </p>
          <NavLinks onNavigate={onClose} />
        </nav>

        <div className="space-y-3 border-t border-border-subtle p-4">
          {userEmail ? (
            <>
              <p className="truncate font-mono text-xs text-text-muted" title={userEmail}>
                Signed in: {userEmail}
              </p>
              <SignOutButton className="w-full justify-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-muted" />
            </>
          ) : isConfigured ? (
            <div className="grid grid-cols-2 gap-2">
              <LinkButton href="/login" variant="outline" size="sm">
                Sign in
              </LinkButton>
              <LinkButton href="/signup" variant="primary" size="sm">
                Sign up
              </LinkButton>
            </div>
          ) : (
            <p className="font-mono text-xs text-text-muted">Auth unconfigured</p>
          )}
        </div>
      </div>
    </div>
  );
}
