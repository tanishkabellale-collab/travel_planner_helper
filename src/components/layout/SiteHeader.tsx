"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { MenuIcon } from "@/components/ui/Icons";

interface SiteHeaderProps {
  userEmail: string | null;
  isConfigured: boolean;
  isMobileNavOpen?: boolean;
  onOpenMobileNav?: () => void;
}

export function SiteHeader({
  userEmail,
  isConfigured,
  isMobileNavOpen = false,
  onOpenMobileNav,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-elevated/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {onOpenMobileNav ? (
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              aria-expanded={isMobileNavOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-muted lg:hidden"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
          ) : null}

          <Link href="/" className="flex min-w-0 items-center gap-3 lg:hidden">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-brand font-mono text-xs font-semibold text-white"
            >
              TH
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-navy-brand sm:text-base">
              Traveler Helper
            </span>
          </Link>

          <div className="hidden min-w-0 items-center gap-2 lg:flex">
            <Badge variant="navy">Platform Workspace</Badge>
            <span className="truncate text-sm text-text-muted">Modular Travel Intelligence</span>
          </div>
        </div>

        <nav aria-label="Account navigation" className="flex min-w-0 items-center gap-3">
          {userEmail ? (
            <>
              <span
                title={userEmail}
                className="hidden max-w-56 truncate rounded-full border border-border-subtle bg-accent-soft px-3 py-1 font-mono text-xs font-medium text-accent sm:inline-flex"
              >
                {userEmail}
              </span>
              <SignOutButton />
            </>
          ) : isConfigured ? (
            <>
              <LinkButton href="/login" variant="outline" size="sm">
                Sign in
              </LinkButton>
              <LinkButton href="/signup" variant="primary" size="sm">
                Sign up
              </LinkButton>
            </>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-full border border-border-subtle bg-surface px-3 py-1 font-mono text-xs font-medium text-text-muted transition-colors hover:text-text-primary"
            >
              Auth unconfigured
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
