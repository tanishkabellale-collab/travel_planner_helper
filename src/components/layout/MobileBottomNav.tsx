"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { BoltIcon, CompassIcon, HomeIcon, MenuIcon, UserIcon } from "@/components/ui/Icons";

interface MobileBottomNavProps {
  userEmail: string | null;
  isConfigured: boolean;
  onOpenCategories?: () => void;
  onOpenHelpNow?: () => void;
}

export function MobileBottomNav({
  userEmail,
  isConfigured,
  onOpenCategories,
  onOpenHelpNow,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);

  const isHome = pathname === "/";
  const isExplore =
    pathname.startsWith("/connectivity") ||
    pathname.startsWith("/features/women-safety") ||
    pathname.startsWith("/features/powermap") ||
    pathname.startsWith("/features/verified-care") ||
    pathname.startsWith("/features/menulens") ||
    pathname.startsWith("/features/localpicks") ||
    pathname.startsWith("/features/currency-helper") ||
    pathname.startsWith("/features/visa-checker") ||
    pathname.startsWith("/features/flight-assist") ||
    pathname.startsWith("/features/travel-insurance");

  return (
    <>
      {profileOpen && userEmail ? (
        <div
          role="dialog"
          aria-label="Account session"
          className="fixed inset-x-4 bottom-20 z-50 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-lg lg:hidden"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs text-accent">Signed in</p>
              <p className="truncate text-sm font-medium text-text-primary">{userEmail}</p>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(false)}
              className="rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-medium text-text-muted"
            >
              Close
            </button>
          </div>
          <div className="mt-3">
            <SignOutButton className="w-full justify-center rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-text-primary" />
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface-elevated/95 backdrop-blur-xs lg:hidden"
      >
        <div className="grid grid-cols-5">
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={[
              "flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isHome ? "text-accent" : "text-[#625D55]",
            ].join(" ")}
          >
            <HomeIcon className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href="/#what-do-you-need"
            aria-current={isExplore ? "page" : undefined}
            className={[
              "flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isExplore ? "text-accent" : "text-[#625D55]",
            ].join(" ")}
          >
            <CompassIcon className="h-5 w-5" />
            <span>Explore</span>
          </Link>

          <button
            type="button"
            onClick={onOpenHelpNow}
            className="flex min-h-[56px] flex-col items-center justify-center gap-1 bg-[var(--accent-cta-bg)] py-2 text-[11px] font-bold text-[var(--accent-cta-text)]"
          >
            <BoltIcon className="h-[18px] w-[18px] shrink-0" />
            <span>Help Now</span>
          </button>

          <button
            type="button"
            onClick={onOpenCategories}
            className="flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-[#625D55] hover:text-[#18211D]"
          >
            <MenuIcon className="h-5 w-5" />
            <span>More</span>
          </button>

          {userEmail ? (
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-[#18211D]"
            >
              <UserIcon className="h-5 w-5 text-accent" />
              <span>Profile</span>
            </button>
          ) : (
            <Link
              href={isConfigured ? "/login" : "/signup"}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-[#625D55]"
            >
              <UserIcon className="h-5 w-5" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}
