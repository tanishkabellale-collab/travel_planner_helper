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
  "Sahyadri & Hill Stations",
  "Konkan Coast",
  "Ancient Heritage",
  "Spiritual Tourism",
  "Cities & Culture",
  "Art & Traditions",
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
  const heading = isAssam ? "Discover Assam" : "Explore Maharashtra";
  const subtitle = isAssam
    ? "From Brahmaputra river islands to handloom looms and tea gardens, explore with context you can trust."
    : "From misty Sahyadri ridges and Konkan shores to ancient caves, sacred ghats, cities, and Warli traditions.";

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
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 18"
            preserveAspectRatio="none"
            className="block h-3.5 w-full opacity-45"
          >
            <pattern id="discover-mh-warli" width="32" height="18" patternUnits="userSpaceOnUse">
              <path
                d="M0 9 L8 2 L16 9 L8 16 Z M16 9 L24 2 L32 9 L24 16 Z"
                fill="none"
                stroke="#B58A45"
                strokeWidth="1"
              />
            </pattern>
            <rect width="1440" height="18" fill="url(#discover-mh-warli)" />
          </svg>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-label">
              {isAssam
                ? "RIVER VALLEY & HERITAGE EXPLORATION"
                : "SIX REGIONAL PERSPECTIVES · SAHYADRI TO KONKAN"}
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className={
                item.imageSrc
                  ? "group flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#B58A45]/40 bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-[#B58A45] hover:bg-surface-elevated"
                  : "flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface/50 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--card-hover-border)] hover:bg-surface-elevated"
              }
            >
              {item.imageSrc ? (
                <>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#173F35]">
                    <Image
                      src={item.imageSrc}
                      alt={item.imageAlt ?? item.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#292722]/80 via-transparent to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3.5">
                      <span className="rounded-md border border-[#B58A45]/60 bg-[#173F35]/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#F8F1E3]">
                        {item.category}
                      </span>
                      <Badge variant={TRUST_VARIANT[item.trustLevel]}>{item.trustLevel}</Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="font-mono text-[11px] text-text-subtle">{item.region}</p>
                      <h3 className="mt-1.5 text-lg font-bold text-text-primary">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.summary}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-navy-brand"
                      >
                        <span>{item.linkedModuleLabel}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <>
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
                </>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
