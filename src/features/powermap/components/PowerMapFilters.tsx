"use client";

import { CloseIcon, LocalPicksIcon, SearchIcon } from "@/components/ui/Icons";
import {
  ACCESS_FILTERS,
  PORT_FILTERS,
  STATUS_FILTERS,
} from "@/features/powermap/lib/powermap-service";
import type {
  ChargingAccessFilter,
  ChargingPortFilter,
  ChargingStatusFilter,
} from "@/features/powermap/types";

interface PowerMapFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  portFilter: ChargingPortFilter;
  onPortFilterChange: (port: ChargingPortFilter) => void;
  accessFilter: ChargingAccessFilter;
  onAccessFilterChange: (access: ChargingAccessFilter) => void;
  statusFilter: ChargingStatusFilter;
  onStatusFilterChange: (status: ChargingStatusFilter) => void;
  nearbyActive: boolean;
  nearbyLabel: string | null;
  onToggleNearby: () => void;
  totalCount: number;
}

export function PowerMapFilters({
  query,
  onQueryChange,
  portFilter,
  onPortFilterChange,
  accessFilter,
  onAccessFilterChange,
  statusFilter,
  onStatusFilterChange,
  nearbyActive,
  nearbyLabel,
  onToggleNearby,
  totalCount,
}: PowerMapFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="powermap-search" className="sr-only">
            Search charging points by location, area, venue type, or socket
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="powermap-search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search charging points, Pune areas, cafés, airports, sockets..."
            className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pr-10 pl-10 text-sm text-text-primary placeholder:text-text-muted/80"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear PowerMap search"
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:bg-surface-muted hover:text-text-primary"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-pressed={nearbyActive}
            onClick={onToggleNearby}
            className={[
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
              nearbyActive
                ? "border-navy-brand bg-navy-brand text-white"
                : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
            ].join(" ")}
          >
            <LocalPicksIcon className="h-3.5 w-3.5" />
            <span>{nearbyActive ? (nearbyLabel ?? "Nearby sorted") : "Sort Nearby"}</span>
          </button>

          <p className="shrink-0 font-mono text-xs text-text-muted">
            {totalCount} {totalCount === 1 ? "station" : "stations"}
          </p>
        </div>
      </div>

      <div className="space-y-3 border-t border-border-subtle pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-medium uppercase text-text-muted">
            Charging:
          </span>
          <fieldset
            aria-label="Filter by charging type"
            className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
          >
            {PORT_FILTERS.map((item) => {
              const active = portFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPortFilterChange(item.id)}
                  className={[
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {item.label}
                </button>
              );
            })}
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-medium uppercase text-text-muted">
              Access:
            </span>
            <fieldset
              aria-label="Filter by free or paid access"
              className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
            >
              {ACCESS_FILTERS.map((item) => {
                const active = accessFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onAccessFilterChange(item.id)}
                    className={[
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      active
                        ? "border-navy-brand bg-navy-brand text-white"
                        : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-medium uppercase text-text-muted">
              Status:
            </span>
            <fieldset
              aria-label="Filter by reported charging availability"
              className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
            >
              {STATUS_FILTERS.map((item) => {
                const active = statusFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onStatusFilterChange(item.id)}
                    className={[
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </fieldset>
          </div>
        </div>
      </div>
    </div>
  );
}
