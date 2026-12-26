"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { BriefcaseIcon, CompassIcon, HomeIcon, ShieldIcon, UserIcon } from "@/components/ui/Icons";

interface MobileBottomNavProps {
  userEmail: string | null;
  isConfigured: boolean;
}

export function MobileBottomNav({ userEmail, isConfigured }: MobileBottomNavProps) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);

  const isHome = pathname === "/";
  const isExplore =
    pathname.startsWith("/connectivity") ||
    pathname.startsWith("/features/powermap") ||
    pathname.startsWith("/features/verified-care") ||
    pathname.startsWith("/features/menulens") ||
    pathname.startsWith("/features/localpicks");

  return (
    <>
      {profileOpen && userEmail ? (
        <div
          role="dialog"
          aria-label="Account session"
          className="fixed inset-x-4 bottom-20 z-50 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-lg md:hidden"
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface-elevated/95 backdrop-blur-xs md:hidden"
      >
        <div className="grid grid-cols-5">
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={[
              "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isHome ? "text-accent" : "text-text-muted",
            ].join(" ")}
          >
            <HomeIcon className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href="/connectivity"
            aria-current={isExplore ? "page" : undefined}
            className={[
              "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isExplore ? "text-accent" : "text-text-muted",
            ].join(" ")}
          >
            <CompassIcon className="h-5 w-5" />
            <span>Explore</span>
          </Link>

          <div
            aria-disabled="true"
            title="My Trip — Coming Soon"
            className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-text-muted/70"
          >
            <BriefcaseIcon className="h-4 w-4" />
            <span>My Trip</span>
            <span className="font-mono text-[9px] uppercase text-text-muted">Soon</span>
          </div>

          <div
            aria-disabled="true"
            title="Safety — Coming Soon"
            className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-text-muted/70"
          >
            <ShieldIcon className="h-4 w-4" />
            <span>Safety</span>
            <span className="font-mono text-[9px] uppercase text-text-muted">Soon</span>
          </div>

          {userEmail ? (
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-navy-brand"
            >
              <UserIcon className="h-5 w-5 text-accent" />
              <span>Profile</span>
            </button>
          ) : (
            <Link
              href={isConfigured ? "/login" : "/login"}
              className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-text-muted"
            >
              <UserIcon className="h-5 w-5" />
              <span>Profile</span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}
