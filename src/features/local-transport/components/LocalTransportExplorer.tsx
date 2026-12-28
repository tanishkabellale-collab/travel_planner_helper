"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import {
  planAccessibleRoutes,
  ROUTE_ACCESS_META,
  SAMPLE_TRANSPORT_OPTIONS,
  TRANSPORT_INFO_TYPE_META,
  TRANSPORT_MODE_LABEL,
  type TransportMode,
} from "@/features/local-transport/lib/planner";

export function LocalTransportExplorer() {
  const [originQuery, setOriginQuery] = useState("");
  const [destinationQuery, setDestinationQuery] = useState("");
  const [mode, setMode] = useState<"all" | TransportMode>("all");
  const [wheelchairOnly, setWheelchairOnly] = useState(false);

  const routes = useMemo(
    () =>
      planAccessibleRoutes(SAMPLE_TRANSPORT_OPTIONS, {
        originQuery,
        destinationQuery,
        mode,
        wheelchairOnly,
      }),
    [originQuery, destinationQuery, mode, wheelchairOnly],
  );

  function reset() {
    setOriginQuery("");
    setDestinationQuery("");
    setMode("all");
    setWheelchairOnly(false);
  }

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Demo Transport Records:</span> Sample routes below are
          prototype references — live operational feeds and timetable APIs are not connected yet.
        </p>
        <Badge variant="amber">Demo Data</Badge>
      </div>

      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5 md:grid-cols-4">
        <input
          type="search"
          aria-label="Origin search"
          value={originQuery}
          onChange={(e) => setOriginQuery(e.target.value)}
          placeholder="From (e.g. Kochi, Lucknow)..."
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
        />
        <input
          type="search"
          aria-label="Destination search"
          value={destinationQuery}
          onChange={(e) => setDestinationQuery(e.target.value)}
          placeholder="To (e.g. Fort Kochi, Taj)..."
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
        />
        <select
          aria-label="Transport mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as "all" | TransportMode)}
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
        >
          <option value="all">All 8 modes</option>
          {Object.entries(TRANSPORT_MODE_LABEL).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-text-primary">
          <input
            type="checkbox"
            checked={wheelchairOnly}
            onChange={(e) => setWheelchairOnly(e.target.checked)}
            className="h-4 w-4 rounded border-border-subtle"
          />
          <span>Accessible only</span>
        </label>
      </section>

      {routes.length === 0 ? (
        <EmptyState
          title="No matching transport routes"
          description="Try clearing filters or disabling the accessible-only filter."
          actionLabel="Reset filters"
          onAction={reset}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {routes.map((route) => {
            const access = ROUTE_ACCESS_META[route.accessibilityStatus];
            const info = TRANSPORT_INFO_TYPE_META[route.infoType];
            return (
              <article
                key={route.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="navy">{TRANSPORT_MODE_LABEL[route.mode]}</Badge>
                    <Badge variant={access.variant}>{access.label}</Badge>
                    <Badge variant="muted">{info.label}</Badge>
                  </div>
                  <h2 className="text-base font-bold text-text-primary">{route.name}</h2>
                  <p className="text-xs font-medium text-text-primary">
                    {route.origin.name} ({route.origin.city}) → {route.destination.name} (
                    {route.destination.city})
                  </p>
                  <p className="text-xs leading-relaxed text-text-muted">{route.notes}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
