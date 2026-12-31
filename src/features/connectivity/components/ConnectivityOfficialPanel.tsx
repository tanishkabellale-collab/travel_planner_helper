"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  CONNECTIVITY_DIRECTORY_KINDS,
  CONNECTIVITY_OFFICIAL_STALE_DAYS,
  CONNECTIVITY_OFFICIAL_STATES,
  type ConnectivityDirectoryKindFilter,
  type ConnectivityOfficialSource,
  type ConnectivityStateFilter,
  formatConnectivityVerifiedDate,
} from "@/features/connectivity/lib/connectivity-official-constants";
import type { ApiResponse } from "@/types";

const VALID_STATE_IDS = new Set<ConnectivityStateFilter>(
  CONNECTIVITY_OFFICIAL_STATES.map((s) => s.id),
);
const VALID_KIND_IDS = new Set<ConnectivityDirectoryKindFilter>(
  CONNECTIVITY_DIRECTORY_KINDS.map((k) => k.id),
);

function parseUrlState(raw: string | null): ConnectivityStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as ConnectivityStateFilter;
  return VALID_STATE_IDS.has(normalized) ? normalized : "all";
}

function parseUrlKind(raw: string | null): ConnectivityDirectoryKindFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as ConnectivityDirectoryKindFilter;
  return VALID_KIND_IDS.has(normalized) ? normalized : "all";
}

const KIND_LABEL: Record<ConnectivityOfficialSource["directoryKind"], string> = {
  government_regulator: "Government Regulator",
  public_wifi_framework: "Public Wi-Fi Framework",
  telecom_operator: "Official Telecom Operator",
};

export function ConnectivityOfficialPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedState = parseUrlState(searchParams.get("state"));
  const selectedKind = parseUrlKind(searchParams.get("kind"));

  const [sources, setSources] = useState<ConnectivityOfficialSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateOfficialParams = useCallback(
    (nextState: ConnectivityStateFilter, nextKind: ConnectivityDirectoryKindFilter) => {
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

  const loadSources = useCallback(
    async (
      state: ConnectivityStateFilter,
      kind: ConnectivityDirectoryKindFilter,
      signal?: AbortSignal,
    ) => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        qs.set("state", state);
        if (kind !== "all") qs.set("kind", kind);

        const res = await fetch(`/api/connectivity/official?${qs.toString()}`, {
          signal,
          cache: "no-store",
        });
        const body = (await res.json()) as ApiResponse<{
          sources: ConnectivityOfficialSource[];
        }>;
        if (!res.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to load official sources." : body.error.message);
        }
        setSources(body.data.sources);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Unable to load official sources.");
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
    void loadSources(selectedState, selectedKind, controller.signal);
    return () => controller.abort();
  }, [selectedState, selectedKind, loadSources]);

  const hasActiveFilters = selectedState !== "all" || selectedKind !== "all";

  function handleResetFilters() {
    updateOfficialParams("all", "all");
  }

  return (
    <section
      aria-label="Official telecom and connectivity directories"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official Telecom &amp; Regulator Directories</Badge>
            <Badge variant="muted">No live coverage, hotspots, or pricing</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            Official Connectivity &amp; eSIM Portals
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Official portal links only — they do <strong>not</strong> provide live coverage, hotspot
            availability, speeds, or current recharge pricing. Check your telecom circle directly on
            the operator site. The synthetic Pune hotspot simulator below is separate and
            illustrative only.
          </p>
        </div>

        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter official connectivity sources by state</legend>
          {CONNECTIVITY_OFFICIAL_STATES.map((st) => {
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

      {/* Directory-kind filter */}
      <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface p-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <label
            htmlFor="official-connectivity-kind"
            className="block font-mono text-[11px] font-medium text-text-muted"
          >
            Directory type
          </label>
          <select
            id="official-connectivity-kind"
            value={selectedKind}
            onChange={(e) =>
              updateOfficialParams(selectedState, e.target.value as ConnectivityDirectoryKindFilter)
            }
            className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {CONNECTIVITY_DIRECTORY_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span className="font-mono tabular-nums">{sources.length} verified portals</span>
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
          title="Official connectivity sources unavailable"
          message={error}
          onRetry={() => void loadSources(selectedState, selectedKind)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official connectivity portals" rows={3} />
      ) : sources.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No verified connectivity sources match your filters"
              : "No verified connectivity sources loaded yet"
          }
          description={
            hasActiveFilters
              ? "Try resetting the state or directory type filter to view available official portals."
              : "Apply Migration 012 and seed_connectivity_official.sql in Supabase SQL Editor to populate the verified TRAI, PM-WANI, and telecom operator directories."
          }
          actionLabel={hasActiveFilters ? "Reset filters" : undefined}
          onAction={hasActiveFilters ? handleResetFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((src) => {
            const verifiedDate = formatConnectivityVerifiedDate(src.verifiedAt);
            const needsRecheck = Boolean(src.isVerificationStale) || verifiedDate === null;
            return (
              <article
                key={src.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="success">Official Source</Badge>
                    <Badge variant="muted">{KIND_LABEL[src.directoryKind]}</Badge>
                    {needsRecheck ? (
                      <Badge variant="amber">
                        Needs recheck (
                        {verifiedDate
                          ? `>${CONNECTIVITY_OFFICIAL_STALE_DAYS} days`
                          : "date missing/invalid"}
                        )
                      </Badge>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">{src.name}</h3>
                  <p className="text-xs leading-relaxed text-text-muted">{src.coverageNotes}</p>
                  <p className="font-mono text-[11px] text-text-subtle">
                    Live coverage: Unavailable · Hotspot availability: Unavailable · Current
                    pricing: Not provided
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                  <a
                    href={src.sourceUrl}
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
