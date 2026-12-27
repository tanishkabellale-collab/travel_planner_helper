"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { useSafarState } from "@/components/state/StateContext";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LinkButton } from "@/components/ui/Button";
import { BoltIcon, CategoryIcon, MenuIcon } from "@/components/ui/Icons";
import { getCatalogFeaturesByCategory, NAV_CATEGORIES, type NavCategoryId } from "@/lib/navigation";

interface SiteHeaderProps {
  userEmail: string | null;
  isConfigured: boolean;
  isMobileNavOpen?: boolean;
  onOpenMobileNav?: () => void;
  onOpenHelpNow?: () => void;
}

export function SiteHeader({
  userEmail,
  isConfigured,
  isMobileNavOpen = false,
  onOpenMobileNav,
  onOpenHelpNow,
}: SiteHeaderProps) {
  const router = useRouter();
  const { selectedState, stateConfig, clearSelectedState } = useSafarState();
  const [openCategory, setOpenCategory] = useState<NavCategoryId | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openCategory && !profileOpen) {
      return;
    }

    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (headerRef.current && !headerRef.current.contains(target)) {
        setOpenCategory(null);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenCategory(null);
        setProfileOpen(false);
      }
    }

    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [openCategory, profileOpen]);

  const avatarInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "G";
  const activeCategoryMeta = NAV_CATEGORIES.find((cat) => cat.id === openCategory) ?? null;
  const activeFeatures = openCategory ? getCatalogFeaturesByCategory(openCategory) : [];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border-subtle bg-surface-elevated/95 backdrop-blur-xs"
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          {onOpenMobileNav ? (
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              aria-expanded={isMobileNavOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-muted lg:hidden"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
          ) : null}

          <Link
            href="/"
            onClick={() => setOpenCategory(null)}
            className="flex min-w-0 shrink-0 items-center"
            title="SAFAR GO — Your verified local travel companion"
          >
            <BrandLogo size="sm" />
          </Link>
        </div>

        <nav aria-label="Primary categories" className="hidden items-center gap-0.5 lg:flex">
          {NAV_CATEGORIES.map((category) => {
            const isExpanded = openCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-expanded={isExpanded}
                onClick={() => {
                  setProfileOpen(false);
                  setOpenCategory((prev) => (prev === category.id ? null : category.id));
                }}
                className={[
                  "group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 xl:px-3 xl:text-[13px]",
                  isExpanded
                    ? "bg-navy-brand text-white"
                    : "text-text-primary hover:bg-surface-muted hover:text-accent",
                ].join(" ")}
              >
                <CategoryIcon
                  id={category.id}
                  className={[
                    "h-4 w-4 shrink-0 transition-all duration-200 motion-reduce:transition-none",
                    isExpanded
                      ? "text-white"
                      : "text-text-primary group-hover:translate-x-[1.5px] group-hover:scale-105 group-hover:text-accent motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:scale-100",
                  ].join(" ")}
                />
                <span>{category.label}</span>
                <span aria-hidden="true" className="text-[10px] opacity-75">
                  ▾
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOpenCategory(null);
              setProfileOpen(false);
              onOpenHelpNow?.();
            }}
            className="group inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-cta-bg)] px-3 py-1.5 text-xs font-bold text-[var(--accent-cta-text)] transition-colors duration-200 hover:bg-[var(--accent-cta-hover)] sm:px-3.5 sm:text-sm"
          >
            <BoltIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
            <span>Help Now</span>
          </button>

          {userEmail ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenCategory(null);
                  setProfileOpen((open) => !open);
                }}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface py-1 pr-2.5 pl-1 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18211D] font-mono text-xs font-semibold text-white"
                >
                  {avatarInitial}
                </span>
                <span className="hidden max-w-28 truncate xl:inline">Profile</span>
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
            <div className="hidden items-center gap-1.5 sm:flex">
              <LinkButton href="/login" variant="outline" size="sm">
                Sign in
              </LinkButton>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden shrink-0 rounded-full border border-border-subtle bg-surface px-3 py-1 font-mono text-xs font-medium text-text-muted transition-colors hover:text-text-primary sm:inline-flex"
            >
              Profile
            </Link>
          )}
        </div>
      </div>

      {activeCategoryMeta ? (
        <section
          aria-label={`${activeCategoryMeta.label} features menu`}
          className="hidden border-t border-border-subtle bg-surface-elevated shadow-lg lg:block"
        >
          <div className="mx-auto w-full max-w-7xl px-6 py-6">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-accent">
                  <CategoryIcon id={activeCategoryMeta.id} className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#18211D]">{activeCategoryMeta.label}</h2>
                  <p className="text-xs text-[#625D55]">{activeCategoryMeta.shortDescription}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenCategory(null)}
                className="rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-medium text-[#625D55] hover:bg-surface-muted hover:text-[#18211D]"
              >
                Close (Esc)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {activeFeatures.map((feature) => (
                <Link
                  key={`${activeCategoryMeta.id}-${feature.id}`}
                  href={feature.href}
                  onClick={() => setOpenCategory(null)}
                  className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-[#E29A54] hover:bg-surface-elevated"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#5F5A52]">
                        Feature #{feature.number}
                      </span>
                      <Badge variant={feature.isAvailable ? "success" : "muted"}>
                        {feature.isAvailable ? "Available" : "Coming Soon"}
                      </Badge>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#18211D] group-hover:text-accent">
                      {feature.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#625D55]">
                      {feature.description}
                    </p>
                  </div>

                  <p className="mt-3 font-mono text-[11px] font-medium text-[#756F66]">
                    {feature.isAvailable ? "Open live demo →" : "View preview →"}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
      {selectedState !== null ? (
        <div className="hidden border-t border-border-subtle bg-surface/85 lg:block">
          <div className="mx-auto flex h-9 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <p className="flex items-center gap-2 text-xs font-medium text-text-muted">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: stateConfig?.accentHex ?? "#C65D21" }}
              />
              <span>
                Region:{" "}
                <strong className="font-semibold text-text-primary">
                  {stateConfig?.name ?? selectedState}
                </strong>
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                setOpenCategory(null);
                setProfileOpen(false);
                clearSelectedState();
                router.push("/");
                router.refresh();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border-subtle bg-surface-elevated px-3 py-0.5 text-xs font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span aria-hidden="true">←</span>
              <span>Explore India</span>
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
