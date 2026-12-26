"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import {
  DISCOVER_ASSAM_ITEMS,
  DISCOVER_MAHARASHTRA_ITEMS,
  type DiscoverCategory,
  type SafarTrustLevel,
  type SupportedStateId,
} from "@/lib/state-theme";

const MAHARASHTRA_FILTERS: readonly ("All" | DiscoverCategory)[] = [
  "All",
  "Forts",
  "Nature",
  "Food",
  "Local Experiences",
  "Heritage",
  "Adventure",
];

const ASSAM_FILTERS: readonly ("All" | DiscoverCategory)[] = [
  "All",
  "River & Islands",
  "Weaving & Gamosa",
  "Tea Landscapes",
  "Biodiversity",
  "Food",
  "Heritage",
];

const TRUST_VARIANT: Record<SafarTrustLevel, BadgeVariant> = {
  "Official source": "success",
  "Verified information": "success",
  "Community reported": "navy",
  Estimated: "muted",
  "Sample / demo data": "amber",
  "Needs verification": "coral",
};

interface DiscoverMaharashtraSectionProps {
  stateId?: SupportedStateId;
}

export function DiscoverMaharashtraSection({
  stateId = "maharashtra",
}: DiscoverMaharashtraSectionProps) {
  const [selectedFilter, setSelectedFilter] = useState<"All" | DiscoverCategory>("All");

  const isAssam = stateId === "assam";
  const filterOptions = isAssam ? ASSAM_FILTERS : MAHARASHTRA_FILTERS;
  const sourceItems = isAssam ? DISCOVER_ASSAM_ITEMS : DISCOVER_MAHARASHTRA_ITEMS;
  const heading = isAssam ? "Discover Assam" : "Discover Maharashtra";
  const subtitle = isAssam
    ? "From Brahmaputra river islands to handloom looms and tea gardens, explore with context you can trust."
    : "From historic forts to local experiences, discover places with context you can trust.";

  const visibleItems =
    selectedFilter === "All"
      ? sourceItems
      : sourceItems.filter((item) => item.category === selectedFilter);

  return (
    <section
      id="discover-state"
      aria-labelledby="discover-state-heading"
      className="relative overflow-hidden border-t border-border-subtle bg-surface-elevated py-12 sm:py-16"
    >
      {isAssam ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 20"
              preserveAspectRatio="none"
              className="block h-4 w-full opacity-35"
            >
              <path
                d="M0 10 C240 18 480 2 720 10 C960 18 1200 2 1440 10"
                fill="none"
                stroke="#4A7C89"
                strokeWidth="1.25"
              />
            </svg>
          </div>
          <Image
            src="/images/states/assam-tea-leaves.gif"
            alt=""
            aria-hidden="true"
            width={92}
            height={78}
            unoptimized
            loading="lazy"
            className="pointer-events-none absolute top-4 right-4 hidden h-[72px] w-[84px] select-none object-contain opacity-30 lg:block motion-reduce:hidden"
          />
        </>
      ) : null}

      <div className="relative mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-label">
              {isAssam ? "RIVER VALLEY & HERITAGE EXPLORATION" : "CURATED STATE EXPLORATION"}
            </p>
            <h2
              id="discover-state-heading"
              className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
            >
              {heading}
            </h2>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">{subtitle}</p>
          </div>

          <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">Filter state discovery cards</legend>
            {filterOptions.map((category) => {
              const active = selectedFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedFilter(category)}
                  className={[
                    "min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-navy-brand bg-navy-brand text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:border-[var(--card-hover-border)]",
                  ].join(" ")}
                >
                  {category}
                </button>
              );
            })}
          </fieldset>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface/50 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--card-hover-border)] hover:bg-surface-elevated"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-text-primary">
                    {item.category}
                  </span>
                  <Badge variant={TRUST_VARIANT[item.trustLevel]}>{item.trustLevel}</Badge>
                </div>

                <h3 className="mt-4 text-lg font-bold text-text-primary">{item.title}</h3>
                <p className="mt-1 font-mono text-xs text-text-subtle">{item.region}</p>
                <p className="mt-3 text-sm leading-relaxed text-text-muted">{item.summary}</p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary hover:text-accent"
                >
                  <span>{item.linkedModuleLabel}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
