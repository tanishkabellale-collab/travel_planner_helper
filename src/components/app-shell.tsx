"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  PhoneCall,
  User,
} from "lucide-react";
import { MOBILE_PRIMARY_NAV, NAV_GROUPS } from "@/lib/navigation";
import type { AuthSessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CompassLogo } from "./heritage-art";
import { NavIcon } from "./nav-icon";
import { OfflineBanner } from "./state-panels";
import { DemoBadge } from "./status-badge";
import { useTravelerlyTheme } from "./theme-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";

interface AppShellProps {
  children: React.ReactNode;
  user: AuthSessionUser | null;
  isDemoMode: boolean;
}

const HOME_DROPDOWNS = [
  {
    label: "Explore",
    links: [
      { label: "Explore Pune", href: "/explore" },
      { label: "Accessibility", href: "/accessibility" },
      { label: "Doctors & Clinics", href: "/doctors" },
      { label: "WiFi Spots", href: "/wifi" },
      { label: "Charging Points", href: "/charging" },
    ],
  },
  {
    label: "Plan",
    links: [
      { label: "My Trips", href: "/trips" },
      { label: "Trip Cost Calculator", href: "/money/trip-cost" },
      { label: "Fair Prices", href: "/money/fair-prices" },
      { label: "Local Transport", href: "/transport" },
      { label: "Visas & Documents", href: "/trips/documents" },
    ],
  },
  {
    label: "Safety & Food",
    links: [
      { label: "Women & Solo Safety", href: "/safety" },
      { label: "Menu Guide", href: "/food/menu" },
      { label: "Offline Phrases", href: "/language" },
      { label: "All Helplines", href: "/helplines" },
      { label: "Assistant", href: "/assistant" },
    ],
  },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, user, isDemoMode }: AppShellProps) {
  const pathname = usePathname();
  const { animationsEnabled, setAnimationsEnabled, reducedMotion } =
    useTravelerlyTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Emergency route stays ultra-minimal: no nav clutter, no animation, instant 112 dialing.
  if (pathname === "/emergency") {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <OfflineBanner />
        <main id="main-content">{children}</main>
      </div>
    );
  }

  const isHome = pathname === "/";

  // Home page: NO sidebar — floating glass nav bar + bottom bar on phones.
  if (isHome) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-[72px] md:pb-0">
        <OfflineBanner />

        <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
          <div className="dusk-nav mx-auto flex h-[56px] max-w-[1200px] items-center justify-between gap-2 rounded-[14px] px-3 sm:px-4">
            {/* Brand */}
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 text-[var(--text)]"
            >
              <CompassLogo className="h-7 w-7 shrink-0" />
              <span className="font-heading text-[22px] font-semibold leading-none tracking-tight">
                Travelerly
              </span>
            </Link>

            {/* Desktop dropdown links */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {HOME_DROPDOWNS.map((group) => {
                const open = openMenu === group.label;
                return (
                  <div
                    key={group.label}
                    className="relative"
                    onMouseLeave={() => setOpenMenu(null)}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setOpenMenu((prev) =>
                          prev === group.label ? null : group.label
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-3 text-[14px] font-medium text-[var(--text)]/90 transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <span>{group.label}</span>
                      <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                    </button>
                    {open ? (
                      <div className="absolute left-0 top-full mt-1 w-[212px] rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--surface)] p-1.5 shadow-2xl">
                        {group.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpenMenu(null)}
                            className="flex min-h-[40px] items-center rounded-[8px] px-3 text-[14px] text-[var(--text)] hover:bg-[var(--surface-raised)]"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <Link
                href="/report"
                className="inline-flex min-h-[40px] items-center rounded-[10px] px-3 text-[14px] font-medium text-[var(--text)]/90 transition-colors hover:bg-[var(--surface-raised)]"
              >
                Report
              </Link>
            </nav>

            {/* Right controls: small Demo data pill, SINGLE animation toggle, Emergency, Profile */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {isDemoMode ? <DemoBadge className="hidden sm:inline-flex" /> : null}

              <button
                type="button"
                onClick={() => setAnimationsEnabled(!animationsEnabled)}
                aria-pressed={!animationsEnabled}
                aria-label={
                  reducedMotion
                    ? "Animations off (system reduced motion)"
                    : animationsEnabled
                      ? "Turn animations off"
                      : "Turn animations on"
                }
                title={
                  reducedMotion
                    ? "System reduced motion active"
                    : animationsEnabled
                      ? "Pause motion"
                      : "Enable motion"
                }
                disabled={reducedMotion}
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface-raised)]/80 text-[var(--text)] hover:bg-[var(--surface-raised)] disabled:opacity-50 cursor-pointer"
              >
                {animationsEnabled && !reducedMotion ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/emergency"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--emergency)] px-3 text-[13px] font-semibold text-[#F4EFE6] hover:bg-[var(--emergency-hover)]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>112</span>
              </Link>

              <Link
                href={user ? "/profile" : "/login"}
                aria-label={user ? `Profile: ${user.name}` : "Sign in"}
                className="hidden h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface-raised)]/80 text-[var(--text)] hover:bg-[var(--surface-raised)] sm:inline-flex"
              >
                <User className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content">{children}</main>

        {/* Mobile bottom nav */}
        <MobileBottomBar pathname={pathname} onMore={() => setMoreOpen(true)} />
        <MoreDrawer open={moreOpen} onOpenChange={setMoreOpen} />
      </div>
    );
  }

  // App pages: slim collapsible Dusk sidebar + top bar
  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-[var(--bg)] text-[var(--text)]">
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden md:flex shrink-0 flex-col sticky top-0 h-screen border-r border-[var(--hairline)] bg-[var(--surface)] transition-[width] duration-200",
          sidebarCollapsed ? "md:w-[72px]" : "md:w-[72px] lg:w-[236px]"
        )}
      >
        <div className="flex h-[60px] items-center justify-between border-b border-[var(--hairline)] px-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <CompassLogo className="h-7 w-7 shrink-0" />
            {!sidebarCollapsed ? (
              <span className="hidden truncate font-heading text-[22px] font-semibold text-[var(--text)] lg:inline">
                Travelerly
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-[36px] w-[36px] items-center justify-center rounded-[8px] text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)] lg:inline-flex cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              {!sidebarCollapsed ? (
                <p className="hidden px-3 pb-1 text-[12px] font-medium text-[var(--muted)] lg:block">
                  {group.label}
                </p>
              ) : null}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={item.label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[38px] items-center gap-2.5 rounded-[10px] px-2.5 text-[14px] transition-colors",
                          sidebarCollapsed
                            ? "justify-center"
                            : "justify-center lg:justify-start",
                          active
                            ? "bg-[var(--surface-raised)] text-[var(--accent)] font-medium border border-[var(--hairline-strong)]"
                            : "text-[var(--text)]/85 hover:bg-[var(--surface-raised)] hover:text-[var(--text)] border border-transparent"
                        )}
                      >
                        <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed ? (
                          <span className="hidden min-w-0 flex-1 truncate lg:inline">
                            {item.label}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--hairline)] p-2">
          <Link
            href={user ? "/profile" : "/login"}
            className={cn(
              "flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-2.5 hover:bg-[var(--surface-raised)]",
              sidebarCollapsed ? "justify-center" : "justify-center lg:justify-start"
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-raised)] text-[var(--accent)]">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            {!sidebarCollapsed ? (
              <div className="hidden min-w-0 lg:block">
                <p className="truncate text-[13px] font-medium text-[var(--text)]">
                  {user ? user.name : "Sign in"}
                </p>
                <p className="truncate text-[12px] text-[var(--muted)]">
                  {user?.role === "admin" ? "Admin" : "Traveller"}
                </p>
              </div>
            ) : null}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-[72px] md:pb-0">
        <OfflineBanner />

        <header className="sticky top-0 z-30 flex min-h-[60px] items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg)]/90 px-4 backdrop-blur-md lg:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 md:hidden">
            <CompassLogo className="h-7 w-7 shrink-0" />
            <span className="font-heading text-[21px] font-semibold text-[var(--text)]">
              Travelerly
            </span>
          </Link>

          <p className="hidden truncate text-[14px] text-[var(--muted)] md:block">
            Every place shows its source, check date, and status.
          </p>

          <div className="flex shrink-0 items-center gap-2">
            {isDemoMode ? <DemoBadge /> : null}
            <button
              type="button"
              onClick={() => setAnimationsEnabled(!animationsEnabled)}
              aria-pressed={!animationsEnabled}
              aria-label={
                reducedMotion
                  ? "Animations off (system reduced motion)"
                  : animationsEnabled
                    ? "Turn animations off"
                    : "Turn animations on"
              }
              disabled={reducedMotion}
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-raised)] disabled:opacity-50 cursor-pointer"
            >
              {animationsEnabled && !reducedMotion ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <Link
              href="/emergency"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--emergency)] px-3 text-[13px] font-semibold text-[#F4EFE6] hover:bg-[var(--emergency-hover)]"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>112</span>
            </Link>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <MobileBottomBar pathname={pathname} onMore={() => setMoreOpen(true)} />
      <MoreDrawer open={moreOpen} onOpenChange={setMoreOpen} />
    </div>
  );
}

function MobileBottomBar({
  pathname,
  onMore,
}: {
  pathname: string;
  onMore: () => void;
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-md text-[var(--text)] md:hidden"
    >
      {MOBILE_PRIMARY_NAV.map((item) => {
        const active = isRouteActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium",
              active ? "text-[var(--accent)]" : "text-[var(--muted)]"
            )}
          >
            <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onMore}
        className="flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium text-[var(--muted)] cursor-pointer"
      >
        <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="truncate">More</span>
      </button>
    </nav>
  );
}

function MoreDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sheet="bottom">
        <DialogTitle>All Travelerly pages</DialogTitle>
        <DialogDescription>
          Jump to any section across Explore, Essentials, Trips, Safety, and Help.
        </DialogDescription>
        <div className="mt-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <h3 className="mb-2 text-[12px] font-medium text-[var(--muted)]">
                {group.label}
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => onOpenChange(false)}
                      className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface-raised)] px-3 py-2 text-[15px] text-[var(--text)] hover:bg-[#27303E]"
                    >
                      <NavIcon name={item.icon} className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
