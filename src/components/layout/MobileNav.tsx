"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { useSafarState } from "@/components/state/StateContext";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LinkButton } from "@/components/ui/Button";
import { BoltIcon, CategoryIcon, CloseIcon } from "@/components/ui/Icons";
import { getCatalogFeaturesByCategory, NAV_CATEGORIES, type NavCategoryId } from "@/lib/navigation";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  isConfigured: boolean;
  onOpenHelpNow?: () => void;
}

export function MobileNav({
  isOpen,
  onClose,
  userEmail,
  isConfigured,
  onOpenHelpNow,
}: MobileNavProps) {
  const router = useRouter();
  const { selectedState, stateConfig, clearSelectedState } = useSafarState();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [expandedCategory, setExpandedCategory] = useState<NavCategoryId | null>("plan");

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
        className="fixed inset-0 bg-[#18211D]/55 backdrop-blur-[1px]"
      />

      <div className="relative flex h-full w-80 max-w-[88vw] flex-col border-r border-border-subtle bg-surface-elevated shadow-lg">
        <div className="flex h-16 items-center justify-between gap-3 border-b border-border-subtle px-4">
          <Link href="/" onClick={onClose} className="flex min-w-0 items-center">
            <BrandLogo size="sm" />
          </Link>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface text-text-primary hover:bg-surface-muted"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Expandable category navigation" className="flex-1 overflow-y-auto p-4">
          {selectedState !== null ? (
            <button
              type="button"
              onClick={() => {
                clearSelectedState();
                onClose();
                router.push("/");
                router.refresh();
              }}
              className="mb-3 flex min-h-[42px] w-full items-center justify-between rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent hover:bg-surface-muted"
            >
              <span>← Explore India</span>
              <span className="font-mono text-[11px] text-text-muted">
                {stateConfig?.name ?? selectedState}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHelpNow?.();
            }}
            className="mb-4 flex min-h-[44px] w-full items-center justify-between rounded-xl bg-[var(--accent-cta-bg)] px-4 py-2.5 text-sm font-bold text-[var(--accent-cta-text)] transition-colors hover:bg-[var(--accent-cta-hover)]"
          >
            <span className="inline-flex items-center gap-2">
              <BoltIcon className="h-[18px] w-[18px] shrink-0" />
              <span>Help Now</span>
            </span>
            <span aria-hidden="true">→</span>
          </button>

          <p className="mb-2 px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5F5A52]">
            All 20 Features · 6 Categories
          </p>

          <div className="space-y-2">
            {NAV_CATEGORIES.map((category) => {
              const isExpanded = expandedCategory === category.id;
              const features = getCatalogFeaturesByCategory(category.id);

              return (
                <div
                  key={category.id}
                  className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedCategory((prev) => (prev === category.id ? null : category.id))
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-[#18211D]"
                  >
                    <span className="flex items-center gap-2.5">
                      <CategoryIcon
                        id={category.id}
                        className={[
                          "h-[18px] w-[18px] shrink-0 transition-colors duration-200 motion-reduce:transition-none",
                          isExpanded ? "text-accent" : "text-text-primary",
                        ].join(" ")}
                      />
                      <span>{category.label}</span>
                    </span>
                    <span aria-hidden="true" className="text-xs text-[#625D55]">
                      {isExpanded ? "▴" : "▾"}
                    </span>
                  </button>

                  {isExpanded ? (
                    <ul className="space-y-1 border-t border-border-subtle bg-surface-elevated p-2">
                      {features.map((feature) => (
                        <li key={`${category.id}-${feature.id}`}>
                          <Link
                            href={feature.href}
                            onClick={onClose}
                            className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18211D] hover:bg-surface"
                          >
                            <span className="min-w-0 truncate">
                              #{feature.number} {feature.title}
                            </span>
                            <Badge variant={feature.isAvailable ? "success" : "muted"}>
                              {feature.isAvailable ? "Live" : "Soon"}
                            </Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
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
