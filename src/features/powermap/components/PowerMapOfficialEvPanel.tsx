"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  formatPowerMapVerifiedDate,
  POWERMAP_NETWORK_KINDS,
  POWERMAP_OFFICIAL_STALE_DAYS,
  POWERMAP_OFFICIAL_STATES,
  type PowerMapNetworkKindFilter,
  type PowerMapOfficialEvNetwork,
  type PowerMapStateFilter,
} from "@/features/powermap/lib/powermap-official-constants";
import type { ApiResponse } from "@/types";

const VALID_STATE_IDS = new Set<PowerMapStateFilter>(POWERMAP_OFFICIAL_STATES.map((s) => s.id));
const VALID_KIND_IDS = new Set<PowerMapNetworkKindFilter>(POWERMAP_NETWORK_KINDS.map((k) => k.id));

function parseUrlState(raw: string | null): PowerMapStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as PowerMapStateFilter;
  return VALID_STATE_IDS.has(normalized) ? normalized : "all";
}

function parseUrlKind(raw: string | null): PowerMapNetworkKindFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as PowerMapNetworkKindFilter;
  return VALID_KIND_IDS.has(normalized) ? normalized : "all";
}

const NETWORK_KIND_LABEL: Record<PowerMapOfficialEvNetwork["networkKind"], string> = {
  government_portal: "Government Portal",
  state_nodal_agency: "State Nodal Agency",
  cpo_operator: "Official EV Operator",
};

export function PowerMapOfficialEvPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedState = parseUrlState(searchParams.get("state"));
  const selectedKind = parseUrlKind(searchParams.get("kind"));

  const [networks, setNetworks] = useState<PowerMapOfficialEvNetwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateOfficialParams = useCallback(
    (nextState: PowerMapStateFilter, nextKind: PowerMapNetworkKindFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextState === "all") {
        params.delete("state");
      } else {
        params.set("state", nextState);
      }
      if (nextKind === "all") {
        params.delete("kind");
      } else {
        params.set("kind", nextKind);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadNetworks = useCallback(
    async (state: PowerMapStateFilter, kind: PowerMapNetworkKindFilter, signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        qs.set("state", state);
        if (kind !== "all") qs.set("kind", kind);

        const res = await fetch(`/api/powermap/official?${qs.toString()}`, {
          signal,
          cache: "no-store",
        });
        const body = (await res.json()) as ApiResponse<{
          networks: PowerMapOfficialEvNetwork[];
        }>;
        if (!res.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to load official EV networks." : body.error.message);
        }
        setNetworks(body.data.networks);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Unable to load official EV networks.");
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadNetworks(selectedState, selectedKind, controller.signal);
    return () => controller.abort();
  }, [selectedState, selectedKind, loadNetworks]);

  const hasActiveFilters = selectedState !== "all" || selectedKind !== "all";

  function handleResetFilters() {
    updateOfficialParams("all", "all");
  }

  return (
    <section
      aria-label="Official EV charging networks and government portals"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official EV Portals &amp; CPO Networks</Badge>
            <Badge variant="muted">No live availability, pricing, or charging speeds</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">Verified EV Charging Directories</h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Official agency and operator links only — they do <strong>not</strong> provide live
            station availability, pricing, connector kW ratings, or charging speeds. Check the
            operator app directly for live station details. The synthetic Pune outlet simulator
            below is separate and illustrative only.
          </p>
        </div>

        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter official EV networks by state</legend>
          {POWERMAP_OFFICIAL_STATES.map((st) => {
            const active = selectedState === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => updateOfficialParams(st.id, selectedKind)}
                className={[
                  "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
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

      {/* Network-kind filter */}
      <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface p-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <label
            htmlFor="official-powermap-kind"
            className="block font-mono text-[11px] font-medium text-text-muted"
          >
            Network type
          </label>
          <select
            id="official-powermap-kind"
            value={selectedKind}
            onChange={(e) =>
              updateOfficialParams(selectedState, e.target.value as PowerMapNetworkKindFilter)
            }
            className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {POWERMAP_NETWORK_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span className="font-mono tabular-nums">{networks.length} verified networks</span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[32px] rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1 font-medium text-text-primary transition hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Official EV networks unavailable"
          message={error}
          onRetry={() => void loadNetworks(selectedState, selectedKind)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official EV charging networks" rows={3} />
      ) : networks.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No verified EV networks match your filters"
              : "No verified EV networks loaded yet"
          }
          description={
            hasActiveFilters
              ? "Try resetting the state or network type filter to view available official EV portals."
              : "Apply Migration 011 and seed_powermap_official.sql in Supabase SQL Editor to populate the verified EV government portals and operator directories."
          }
          actionLabel={hasActiveFilters ? "Reset filters" : undefined}
          onAction={hasActiveFilters ? handleResetFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {networks.map((network) => {
            const verifiedDate = formatPowerMapVerifiedDate(network.verifiedAt);
            const needsRecheck = Boolean(network.isVerificationStale) || verifiedDate === null;
            return (
              <article
                key={network.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="success">Official Source</Badge>
                    <Badge variant="muted">{NETWORK_KIND_LABEL[network.networkKind]}</Badge>
                    {needsRecheck ? (
                      <Badge variant="amber">
                        Needs recheck (
                        {verifiedDate
                          ? `>${POWERMAP_OFFICIAL_STALE_DAYS} days`
                          : "date missing/invalid"}
                        )
                      </Badge>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">{network.name}</h3>
                  <p className="text-xs leading-relaxed text-text-muted">{network.coverageNotes}</p>
                  <p className="font-mono text-[11px] text-text-subtle">
                    Live availability: Unavailable · Pricing &amp; speeds: Not provided
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                  <a
                    href={network.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <span>Official portal</span>
                    <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                  <span className="font-mono text-[11px] text-text-muted">
                    {verifiedDate
                      ? `Verified ${verifiedDate}${needsRecheck ? " · Recheck" : ""}`
                      : "Date unavailable · Recheck"}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
