"use client";

import { CloseIcon, SearchIcon } from "@/components/ui/Icons";
import { CONNECTIVITY_FILTERS } from "@/features/connectivity/lib/connectivity-service";
import type { ConnectivityFilter } from "@/features/connectivity/types";

interface ConnectivityFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  activeFilter: ConnectivityFilter;
  onFilterChange: (filter: ConnectivityFilter) => void;
  totalCount: number;
}

export function ConnectivityFilters({
  query,
  onQueryChange,
  activeFilter,
  onFilterChange,
  totalCount,
}: ConnectivityFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="connectivity-search" className="sr-only">
            Search hotels, cafés, airports, areas, or connectivity services
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="connectivity-search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search hotels, cafés, airports, Pune areas, WiFi, eSIM..."
            className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pr-10 pl-10 text-sm text-text-primary placeholder:text-text-muted/80"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:bg-surface-muted hover:text-text-primary"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <p className="shrink-0 font-mono text-xs text-text-muted">
          {totalCount} {totalCount === 1 ? "location" : "locations"} shown
        </p>
      </div>

      <fieldset
        aria-label="Filter connectivity options"
        className="m-0 flex flex-wrap items-center gap-2 border-0 p-0"
      >
        {CONNECTIVITY_FILTERS.map((chip) => {
          const isActive = activeFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(chip.id)}
              className={[
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                isActive
                  ? "border-accent bg-accent text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
              ].join(" ")}
            >
              {chip.label}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
