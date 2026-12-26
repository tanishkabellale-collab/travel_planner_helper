"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LinkButton } from "@/components/ui/Button";
import { LocalPicksIcon, MenuIcon } from "@/components/ui/Icons";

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
  const pathname = usePathname();
  const [isOnline, setIsOnline] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);

    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!profileOpen) {
      return;
    }

    function handleOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  const avatarInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "G";
  const isExploreActive =
    pathname === "/" ||
    pathname.startsWith("/connectivity") ||
    pathname.startsWith("/features/powermap") ||
    pathname.startsWith("/features/verified-care") ||
    pathname.startsWith("/features/menulens") ||
    pathname.startsWith("/features/localpicks");

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-elevated/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          {onOpenMobileNav ? (
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              aria-expanded={isMobileNavOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-muted md:hidden"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
          ) : null}

          <Link
            href="/"
            className="flex min-w-0 items-center"
            title="Safar Go — Your trusted local guide, exactly when you need it."
          >
            <BrandLogo size="md" />
          </Link>

          <nav
            aria-label="Primary desktop navigation"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="/"
              aria-current={isExploreActive ? "page" : undefined}
              className={[
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                isExploreActive
                  ? "bg-accent-soft text-accent"
                  : "text-text-muted hover:bg-surface-muted hover:text-text-primary",
              ].join(" ")}
            >
              Explore
            </Link>

            <span
              aria-disabled="true"
              title="My Trip — Coming Soon"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-text-muted"
            >
              <span>My Trip</span>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-medium text-text-muted">
                Soon
              </span>
            </span>

            <span
              aria-disabled="true"
              title="Safety — Coming Soon"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-text-muted"
            >
              <span>Safety</span>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-medium text-text-muted">
                Soon
              </span>
            </span>

            {!userEmail ? (
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary"
              >
                Profile
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div
            title="Current demonstration region"
            className="hidden items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-medium text-text-primary sm:inline-flex"
          >
            <LocalPicksIcon className="h-3.5 w-3.5 text-accent" />
            <span>Pune, IN (Demo)</span>
          </div>

          <Badge variant={isOnline ? "success" : "danger"} className="gap-1.5">
            <span
              aria-hidden="true"
              className={["h-2 w-2 rounded-full", isOnline ? "bg-success" : "bg-danger"].join(" ")}
            />
            <span>{isOnline ? "Online" : "Offline"}</span>
          </Badge>

          {userEmail ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface py-1 pr-3 pl-1 text-sm font-medium text-text-primary transition-colors hover:bg-surface-muted"
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-brand font-mono text-xs font-semibold text-white"
                >
                  {avatarInitial}
                </span>
                <span className="hidden max-w-36 truncate text-xs sm:inline">Profile</span>
              </button>

              {profileOpen ? (
                <div
                  role="dialog"
                  aria-label="User profile"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-lg"
                >
                  <p className="font-mono text-xs font-medium text-accent">Signed in</p>
                  <p
                    className="mt-1 truncate text-sm font-medium text-text-primary"
                    title={userEmail}
                  >
                    {userEmail}
                  </p>
                  <div className="mt-4 border-t border-border-subtle pt-3">
                    <SignOutButton className="w-full justify-center rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-muted" />
                  </div>
                </div>
              ) : null}
            </div>
          ) : isConfigured ? (
            <div className="hidden items-center gap-2 sm:flex">
              <LinkButton href="/login" variant="outline" size="sm">
                Sign in
              </LinkButton>
              <LinkButton href="/signup" variant="primary" size="sm">
                Sign up
              </LinkButton>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden shrink-0 rounded-full border border-border-subtle bg-surface px-3 py-1 font-mono text-xs font-medium text-text-muted transition-colors hover:text-text-primary sm:inline-flex"
            >
              Auth unconfigured
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
