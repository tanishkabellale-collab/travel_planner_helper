"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { CategoryIcon } from "@/components/ui/Icons";
import { getCatalogFeaturesByCategory, NAV_CATEGORIES, type NavCategoryId } from "@/lib/navigation";

export function CategoryExplorerSection() {
  const [selectedCategory, setSelectedCategory] = useState<NavCategoryId>("plan");
  const activeMeta = NAV_CATEGORIES.find((cat) => cat.id === selectedCategory) ?? NAV_CATEGORIES[0];
  const categoryFeatures = getCatalogFeaturesByCategory(selectedCategory);

  return (
    <section
      id="what-do-you-need"
      aria-labelledby="what-do-you-need-heading"
      className="bg-surface py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-label">
            WHAT DO YOU NEED RIGHT NOW?
          </p>
          <h2
            id="what-do-you-need-heading"
            className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
          >
            One journey. Everything you need.
          </h2>
          <p className="text-sm leading-relaxed text-text-muted sm:text-base">
            Choose a travel category below to open available Safar Go tools or inspect planned
            modules.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_CATEGORIES.map((category) => {
            const isSelected = category.id === selectedCategory;
            const featureCount = getCatalogFeaturesByCategory(category.id).length;

            return (
              <button
                key={category.id}
                type="button"
                aria-expanded={isSelected}
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(category.id)}
                className={[
                  "group flex min-h-[144px] flex-col justify-between rounded-[18px] border bg-surface-elevated p-6 text-left transition-all duration-200 hover:-translate-y-0.5",
                  isSelected
                    ? "border-[var(--card-hover-border)] ring-2 ring-[var(--card-hover-border)]/25"
                    : "border-border-subtle hover:border-[var(--card-hover-border)]",
                ].join(" ")}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 motion-reduce:transition-none",
                        isSelected
                          ? "border-[var(--card-hover-border)] bg-[var(--state-secondary-soft)] text-accent"
                          : "border-border-subtle bg-surface text-text-primary group-hover:border-[var(--card-hover-border)] group-hover:bg-[var(--state-secondary-soft)] group-hover:text-accent",
                      ].join(" ")}
                    >
                      <CategoryIcon
                        id={category.id}
                        className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-[1.5px] group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:scale-100"
                      />
                    </span>
                    <h3 className="text-lg font-bold text-text-primary">{category.label}</h3>
                  </div>

                  <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-text-label">
                    {featureCount} tools
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-text-muted">
                  {category.shortDescription}
                </p>
              </button>
            );
          })}
        </div>

        {activeMeta ? (
          <section
            aria-label={`${activeMeta.label} category features`}
            className="rounded-[18px] border border-border-subtle bg-surface-elevated p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-accent">
                  <CategoryIcon id={activeMeta.id} className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-text-primary">
                    {activeMeta.label} · Related Features
                  </h3>
                  <p className="text-xs text-text-muted">{activeMeta.shortDescription}</p>
                </div>
              </div>
              <span className="font-mono text-xs font-medium text-text-label">
                {categoryFeatures.filter((item) => item.isAvailable).length} live ·{" "}
                {categoryFeatures.filter((item) => !item.isAvailable).length} coming soon
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categoryFeatures.map((feature) => (
                <Link
                  key={`${activeMeta.id}-${feature.id}`}
                  href={feature.href}
                  className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface/65 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--card-hover-border)] hover:bg-surface-elevated"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-text-label">
                        #{feature.number}
                      </span>
                      <Badge variant={feature.isAvailable ? "success" : "muted"}>
                        {feature.isAvailable ? "Available" : "Coming Soon"}
                      </Badge>
                    </div>
                    <h4 className="mt-2 text-sm font-bold text-text-primary">{feature.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-text-muted">
                      {feature.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-2.5 text-xs font-semibold text-text-primary">
                    <span>{feature.isAvailable ? "Open live feature" : "Coming Soon preview"}</span>
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
}
