"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  POWERMAP_OFFICIAL_STATES,
  type PowerMapOfficialEvNetwork,
  type PowerMapStateFilter,
} from "@/features/powermap/lib/powermap-official-constants";
import type { ApiResponse } from "@/types";

const NETWORK_KIND_LABEL: Record<PowerMapOfficialEvNetwork["networkKind"], string> = {
  government_portal: "Government Portal",
  state_nodal_agency: "State Nodal Agency",
  cpo_operator: "Official EV Operator",
};

export function PowerMapOfficialEvPanel() {
  const [selectedState, setSelectedState] = useState<PowerMapStateFilter>("all");
  const [networks, setNetworks] = useState<PowerMapOfficialEvNetwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNetworks = useCallback(async (state: PowerMapStateFilter, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/powermap/official?state=${state}`, {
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
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadNetworks(selectedState, controller.signal);
    return () => controller.abort();
  }, [selectedState, loadNetworks]);

  return (
    <section
      aria-label="Official EV charging networks and government portals"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official EV Portals &amp; CPO Networks</Badge>
            <Badge variant="muted">Live status unavailable.</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">Verified EV Charging Directories</h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Government agencies and official EV charging operators covering all six states. No free
            public API currently exposes verified individual station addresses, connectors, tariffs,
            or live availability — Safar Go does not invent them.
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
          title="Official EV networks unavailable"
          message={error}
          onRetry={() => void loadNetworks(selectedState)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official EV charging networks" rows={3} />
      ) : networks.length === 0 ? (
        <EmptyState
          title="No verified EV networks loaded yet"
          description="Apply Migration 011 and seed_powermap_official.sql in Supabase SQL Editor to populate the verified EV government portals and operator directories."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {networks.map((network) => (
            <article
              key={network.id}
              className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="success">Official Source</Badge>
                  <Badge variant="muted">{NETWORK_KIND_LABEL[network.networkKind]}</Badge>
                </div>
                <h3 className="text-sm font-bold text-text-primary">{network.name}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{network.coverageNotes}</p>
                <p className="font-mono text-[11px] text-text-subtle">
                  Live status unavailable. · Individual station API: Not connected
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                <a
                  href={network.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <span>Official portal</span>
                  <ExternalLinkIcon className="h-3 w-3" />
                </a>
                {network.verifiedAt ? (
                  <span className="font-mono text-[11px] text-text-muted">
                    Checked {network.verifiedAt.slice(0, 10)}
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
