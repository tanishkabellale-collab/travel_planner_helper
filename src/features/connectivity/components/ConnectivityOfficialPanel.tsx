"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  CONNECTIVITY_OFFICIAL_STATES,
  type ConnectivityOfficialSource,
  type ConnectivityStateFilter,
} from "@/features/connectivity/lib/connectivity-official-constants";
import type { ApiResponse } from "@/types";

const KIND_LABEL: Record<ConnectivityOfficialSource["directoryKind"], string> = {
  government_regulator: "Government Regulator",
  public_wifi_framework: "Public Wi-Fi Framework",
  telecom_operator: "Official Telecom Operator",
};

export function ConnectivityOfficialPanel() {
  const [selectedState, setSelectedState] = useState<ConnectivityStateFilter>("all");
  const [sources, setSources] = useState<ConnectivityOfficialSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSources = useCallback(async (state: ConnectivityStateFilter, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/connectivity/official?state=${state}`, {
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
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadSources(selectedState, controller.signal);
    return () => controller.abort();
  }, [selectedState, loadSources]);

  return (
    <section
      aria-label="Official telecom and connectivity directories"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official Telecom &amp; Regulator Directories</Badge>
            <Badge variant="muted">Live coverage / speed data unavailable</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            Official Connectivity &amp; eSIM Portals
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Verified operator and regulator portals only — not street-level signal strength maps or
            live PM-WANI hotspot feeds. Safar Go never fabricates speeds, coverage, or recharge
            prices.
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
                onClick={() => setSelectedState(st.id)}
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
          title="Official connectivity sources unavailable"
          message={error}
          onRetry={() => void loadSources(selectedState)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official connectivity portals" rows={3} />
      ) : sources.length === 0 ? (
        <EmptyState
          title="No verified connectivity sources loaded yet"
          description="Apply Migration 012 and seed_connectivity_official.sql in Supabase SQL Editor to populate the verified TRAI, PM-WANI, and telecom operator directories."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((src) => (
            <article
              key={src.id}
              className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="success">Official Source</Badge>
                  <Badge variant="muted">{KIND_LABEL[src.directoryKind]}</Badge>
                </div>
                <h3 className="text-sm font-bold text-text-primary">{src.name}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{src.coverageNotes}</p>
                <p className="font-mono text-[11px] text-text-subtle">
                  Live coverage: Unavailable · Tariffs: Not hardcoded
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                <a
                  href={src.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <span>Official portal</span>
                  <ExternalLinkIcon className="h-3 w-3" />
                </a>
                {src.verifiedAt ? (
                  <span className="font-mono text-[11px] text-text-muted">
                    Checked {src.verifiedAt.slice(0, 10)}
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
