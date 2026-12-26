"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  ChevronDown,
  Info,
  MapPin,
  MoreHorizontal,
  Pause,
  Play,
  User,
} from "lucide-react";
import { useTravelerlyTheme } from "./theme-provider";
import { AVAILABLE_CITIES } from "@/lib/constants";
import { MOBILE_PRIMARY_NAV, NAV_GROUPS } from "@/lib/navigation";
import type { AuthSessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CompassLogo, PalaceLineArt, SidebarArchTop } from "./heritage-art";
import { NavIcon } from "./nav-icon";
import { OfflineBanner } from "./state-panels";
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

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, user, isDemoMode }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { animationsEnabled, setAnimationsEnabled, reducedMotion } =
    useTravelerlyTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [city, setCity] = useState("Pune");

  // Emergency route stays ultra-clean: no decoration, no sidebar clutter, zero animation.
  if (pathname === "/emergency") {
    return (
      <div className="min-h-screen bg-[var(--cream)] text-[var(--ink)]">
        <OfflineBanner />
        <main id="main-content">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-[var(--cream)]">
      {/* Desktop (1024px+): 240px Maroon Arched Sidebar | Tablet (768-1023px): 72px Icon Rail */}
      <aside
        aria-label="Primary navigation"
        className="sidebar-surface hidden md:flex md:w-[72px] lg:w-[240px] shrink-0 flex-col sticky top-0 h-screen bg-[var(--cream)]"
      >
        {/* Arched crown at top of sidebar (desktop full width) */}
        <SidebarArchTop className="hidden h-[28px] w-full shrink-0 lg:block" />
        <div className="flex min-h-0 flex-1 flex-col bg-[var(--maroon)] text-[#FBF1DC] border-r border-[var(--gold)]/35 md:rounded-tr-[16px] lg:rounded-none">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-4 lg:px-5 lg:py-4 shrink-0 hover:bg-[var(--maroon-deep)]/50 transition-colors"
          >
            <CompassLogo className="h-10 w-10 shrink-0" />
            <div className="hidden min-w-0 lg:block">
              <span className="block font-heading text-[26px] font-bold leading-none tracking-tight text-[#FFF8EA]">
                Travelerly
              </span>
              <span className="mt-1 block text-[12px] tracking-wide text-[var(--amber)]">
                Explore · Plan · Travel
              </span>
            </div>
          </Link>

          {/* Grouped navigation */}
          <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 lg:px-3">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="mb-4">
                <p className="hidden px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--amber)]/80 lg:block">
                  {group.label}
                </p>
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
                            "flex min-h-[44px] items-center justify-center lg:justify-start gap-3 rounded-full px-2.5 lg:px-3 py-2 text-[15px] font-medium transition-colors",
                            active
                              ? "bg-[var(--gold)] text-[var(--ink)] font-semibold shadow-sm"
                              : "text-[#FBF1DC]/92 hover:bg-[var(--maroon-deep)] hover:text-white"
                          )}
                        >
                          <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
                          <span className="hidden min-w-0 flex-1 truncate lg:inline">
                            {item.label}
                          </span>
                          {item.badge ? (
                            <span
                              className={cn(
                                "hidden rounded-full px-2 py-0.5 text-[11px] font-bold lg:inline",
                                active
                                  ? "bg-[var(--maroon)] text-[#FFF8EA]"
                                  : "bg-[var(--gold)]/20 text-[var(--amber)]"
                              )}
                            >
                              {item.badge}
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

          {/* Faint palace art + profile footer */}
          <div className="shrink-0 border-t border-[var(--gold)]/25 pt-2">
            <PalaceLineArt
              className="pointer-events-none hidden h-[56px] w-full opacity-35 px-2 lg:block"
              stroke="#E2B04A"
            />
            <Link
              href={user && !user.isDemo ? "/profile" : isDemoMode ? "/profile" : "/login"}
              className="flex min-h-[48px] items-center justify-center lg:justify-start gap-3 px-3 py-3 hover:bg-[var(--maroon-deep)]/70 transition-colors"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon-deep)] text-[var(--gold)]">
                <User className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="hidden min-w-0 lg:block">
                <p className="truncate text-[14px] font-semibold text-[#FFF8EA]">
                  {user ? user.name : "Sign in"}
                </p>
                <p className="truncate text-[12px] text-[var(--amber)]">
                  {user
                    ? user.isDemo
                      ? user.role === "admin"
                        ? "Demo mode · Local admin"
                        : "Demo mode"
                      : user.role === "admin"
                        ? "Admin account"
                        : "Traveller account"
                    : "Email sign-in"}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-[76px] md:pb-0">
        {/* Demo Mode Banner */}
        {isDemoMode ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--amber)]/55 px-4 py-2 text-[14px] text-[var(--ink)] lg:px-6"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-[var(--maroon)]" aria-hidden="true" />
              <span className="min-w-0">
                <strong>Demo mode:</strong> Showing invented Pune seed data in
                server memory. Add Supabase keys in <code>.env.local</code> for
                persistent storage.
              </span>
            </div>
            <Link
              href="/admin"
              className="shrink-0 font-semibold text-[var(--maroon)] underline underline-offset-2"
            >
              Admin queue
            </Link>
          </div>
        ) : null}

        <OfflineBanner />

        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex min-h-[60px] flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--cream)]/95 px-3 py-2 backdrop-blur-sm sm:flex-nowrap sm:gap-3 sm:px-4 lg:px-6">
          {/* Mobile brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2 md:hidden">
            <CompassLogo className="h-8 w-8 shrink-0" />
            <span className="font-heading text-[22px] font-bold leading-none text-[var(--maroon)]">
              Travelerly
            </span>
          </Link>

          {/* Desktop subtle tagline */}
          <p className="hidden truncate text-[14px] text-[var(--ink-muted)] md:block">
            Every place shows its facts, source, date, and verification status.
          </p>

          {/* Top-right controls: City selector, notifications, avatar */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <label className="relative flex items-center">
              <span className="sr-only">Select city</span>
              <MapPin
                className="pointer-events-none absolute left-2.5 h-4 w-4 text-[var(--maroon)]"
                aria-hidden="true"
              />
              <select
                value={city}
                onChange={(e) => {
                  const selected = e.target.value;
                  setCity(selected);
                  if (selected === "Pune") {
                    router.push("/explore");
                  }
                }}
                aria-label="Active city"
                className="min-h-[44px] w-[108px] sm:w-auto appearance-none rounded-[8px] border border-[var(--border)] bg-[var(--card)] pl-7 pr-6 sm:pl-8 sm:pr-8 text-[14px] font-semibold text-[var(--ink)] cursor-pointer"
              >
                {AVAILABLE_CITIES.map((c) => (
                  <option key={c.name} value={c.name} disabled={!c.ready}>
                    {c.name}
                    {c.ready ? "" : " (Soon)"}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-4 w-4 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </label>

            <button
              type="button"
              onClick={() => setAnimationsEnabled(!animationsEnabled)}
              aria-pressed={!animationsEnabled}
              aria-label={
                reducedMotion
                  ? "Animations paused by system reduced motion"
                  : animationsEnabled
                    ? "Turn animations off"
                    : "Turn animations on"
              }
              title={
                reducedMotion
                  ? "Reduced motion active"
                  : animationsEnabled
                    ? "Animations on (click to pause)"
                    : "Animations off (click to enable)"
              }
              disabled={reducedMotion}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--ink)] hover:bg-[#F3E5C5] disabled:opacity-60 cursor-pointer"
            >
              {animationsEnabled && !reducedMotion ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--ink)] hover:bg-[#F3E5C5] cursor-pointer"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              <span
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--maroon)]"
                aria-hidden="true"
              />
            </button>

            <Link
              href={user ? "/profile" : "/login"}
              aria-label={user ? `Profile: ${user.name}` : "Sign in"}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[var(--border)] bg-[var(--maroon)] text-[var(--gold)] hover:bg-[var(--maroon-deep)]"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Page body */}
        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (<768px): Home, Explore, My Trips, Emergency, More */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-[var(--border)] bg-[var(--maroon)] text-[#FBF1DC] md:hidden"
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
                active ? "text-[var(--gold)]" : "text-[#FBF1DC]/90"
              )}
            >
              <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium text-[#FBF1DC]/90 cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate">More</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent sheet="bottom">
          <DialogTitle>All Travelerly pages</DialogTitle>
          <DialogDescription>
            Phase 1 routes are live. Other sections open a preview page.
          </DialogDescription>
          <div className="mt-4 space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <h3 className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
                  {group.label}
                </h3>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className="flex min-h-[44px] items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--cream)] px-3 py-2 text-[15px] font-medium text-[var(--ink)] hover:bg-[#EFE0BF]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <NavIcon name={item.icon} className="h-4 w-4 shrink-0 text-[var(--maroon)]" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {!item.built ? (
                          <span className="shrink-0 text-[11px] text-[var(--ink-muted)]">
                            Soon
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Notifications dialog */}
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent>
          <DialogTitle>Updates & verification notices</DialogTitle>
          <DialogDescription>
            Latest trust notices for your selected city ({city}).
          </DialogDescription>
          <div className="mt-4 space-y-3">
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--cream)] p-4">
              <p className="text-[15px] font-semibold text-[var(--ink)]">
                Pune demo dataset loaded
              </p>
              <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                All 8 places in Phase 1 use invented names and are marked &ldquo;Demo
                data&rdquo;. Submit a report and approve it in Admin Queue to test
                the full trust workflow.
              </p>
            </div>
            <Link
              href="/admin"
              onClick={() => setNotifOpen(false)}
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--green)] px-4 py-2 text-[15px] font-semibold text-[#FFF8EA]"
            >
              Open Admin Queue
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
