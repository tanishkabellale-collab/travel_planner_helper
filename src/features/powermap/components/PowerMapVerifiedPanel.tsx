"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  getDirectionsUrl,
  getStatusMeta,
  isPowerMapStateFilter,
  POWERMAP_PRIORITY_CATEGORIES,
  POWERMAP_STATES,
} from "@/features/powermap/lib/powermap-service";
import type { PowerMapLocation, PowerMapStateFilter } from "@/features/powermap/types";
import type { ApiResponse } from "@/types";

function parseUrlState(raw: string | null): PowerMapStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  return isPowerMapStateFilter(normalized) ? normalized : "all";
}

function formatVerifiedDate(raw: string | null | undefined): string {
  if (!raw) return "Pending";
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return "Pending";
  return new Date(parsed).toISOString().slice(0, 10);
}

function getStateLabel(state: string | null | undefined): string {
  if (!state) return "State unspecified";
  return POWERMAP_STATES.find((item) => item.id === state)?.label ?? state;
}

export function PowerMapVerifiedPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedState = parseUrlState(searchParams.get("state"));
  const [locations, setLocations] = useState<PowerMapLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateStateParam = useCallback(
    (nextState: PowerMapStateFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextState === "all") {
        params.delete("state");
      } else {
        params.set("state", nextState);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadVerifiedLocations = useCallback(
    async (state: PowerMapStateFilter, signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ dataset: "verified" });
        if (state !== "all") {
          qs.set("state", state);
        }

        const res = await fetch(`/api/powermap?${qs.toString()}`, {
          signal,
          cache: "no-store",
        });
        const body = (await res.json()) as ApiResponse<{
          locations: PowerMapLocation[];
        }>;
        if (!res.ok || !body.ok) {
          throw new Error(
            body.ok ? "Unable to load verified mobile charging locations." : body.error.message,
          );
        }
        setLocations(body.data.locations);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Unable to load verified mobile charging locations.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadVerifiedLocations(selectedState, controller.signal);
    return () => controller.abort();
  }, [selectedState, loadVerifiedLocations]);

  return (
    <section
      aria-label="Verified public mobile phone charging locations"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Verified Mobile Phone Charging</Badge>
            <Badge variant="muted">Live Availability Unavailable</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            Verified Public Phone-Charging Points
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Traveller-friendly mobile charging locations across six states — prioritizing{" "}
            {POWERMAP_PRIORITY_CATEGORIES.slice(0, 3).join(", ")}, airports, and transit hubs. Safar
            Go never fabricates charging points or real-time port availability.
          </p>
        </div>

        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter verified phone charging locations by state</legend>
          {POWERMAP_STATES.map((st) => {
            const active = selectedState === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => updateStateParam(st.id)}
                className={[
                  "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-navy-brand bg-navy-brand text-white"
                    : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                ].join(" ")}
              >
                {st.label}
              </button>
            );
          })}
        </fieldset>
      </div>

      {error ? (
        <ErrorState
          title="Verified charging locations unavailable"
          message={error}
          onRetry={() => void loadVerifiedLocations(selectedState)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading verified mobile charging locations" rows={3} />
      ) : locations.length === 0 ? (
        <EmptyState
          title="No verified phone-charging locations published yet"
          description={
            selectedState === "all"
              ? "Verified tourist attraction, railway station, and bus stand charging points will appear here as they are source-verified. No unverified or demo outlets are shown in this list."
              : `No verified phone-charging points are currently published for ${getStateLabel(selectedState)}. Switch to All States or preview the Pune Demo Simulator below.`
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((spot) => {
            const statusMeta = getStatusMeta(spot.reportedStatus);
            return (
              <article
                key={spot.id}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="navy">{spot.category}</Badge>
                    <Badge variant="muted">{getStateLabel(spot.state)}</Badge>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>

                  <h3 className="truncate text-sm font-bold text-text-primary">{spot.name}</h3>
                  <p className="text-xs leading-relaxed text-text-muted">
                    {[spot.area, spot.district, spot.city].filter(Boolean).join(", ")}
                  </p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {spot.usbCAvailable === true ? <Badge variant="muted">USB-C</Badge> : null}
                    {spot.usbAAvailable === true ? <Badge variant="muted">USB-A</Badge> : null}
                    {spot.fastChargingAvailable === true ? (
                      <Badge variant="muted">Fast Charge</Badge>
                    ) : null}
                    {spot.socketTypes.length > 0 ? (
                      <Badge variant="muted">{spot.socketTypes.join(" / ")}</Badge>
                    ) : null}
                    {spot.socketTypes.length === 0 &&
                    spot.usbCAvailable !== true &&
                    spot.usbAAvailable !== true &&
                    spot.fastChargingAvailable !== true ? (
                      <Badge variant="muted">Port details not verified</Badge>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2 border-t border-border-subtle pt-3 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-text-muted">
                    <span className="font-mono">
                      Verified: {formatVerifiedDate(spot.verifiedAt)}
                    </span>
                    <span className="capitalize">{spot.accessType} access</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/features/powermap/${spot.slug}`}
                      className="font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      View details
                    </Link>

                    <div className="flex items-center gap-3">
                      {spot.sourceUrl ? (
                        <a
                          href={spot.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <span>Source</span>
                          <ExternalLinkIcon className="h-3 w-3" />
                        </a>
                      ) : null}
                      <a
                        href={getDirectionsUrl(spot.coordinates.lat, spot.coordinates.lng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <span>Directions</span>
                        <ExternalLinkIcon className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
