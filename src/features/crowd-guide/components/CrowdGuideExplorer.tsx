"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import {
  CROWD_DATA_TYPE_META,
  CROWD_LEVEL_META,
  type CrowdLevel,
  computeCrowdAnalytics,
  MIN_FORECAST_SAMPLES,
  MIN_HISTORICAL_SAMPLES,
  type ObservationRecord,
} from "@/features/crowd-guide/lib/crowd-analytics";

function makeSamples(count: number, level: CrowdLevel, hoursAgo: number): ObservationRecord[] {
  const base = Date.now() - hoursAgo * 60 * 60 * 1000;
  return Array.from({ length: count }, (_, idx) => ({
    crowdLevel: level,
    dataType: hoursAgo <= 2 ? "demo_data" : "historical_pattern",
    observedAt: new Date(base - idx * 60 * 60 * 1000).toISOString(),
    estimatedWaitMinutes: null,
    sourceLabel: "Sample prototype observation (not real-time)",
  }));
}

export function CrowdGuideExplorer() {
  const [scenario, setScenario] = useState<"empty" | "stale_few" | "historical" | "demo_fresh">(
    "historical",
  );

  const observations = useMemo<ObservationRecord[]>(() => {
    if (scenario === "empty") return [];
    if (scenario === "stale_few") return makeSamples(2, "high", 10);
    if (scenario === "demo_fresh") return makeSamples(1, "moderate", 1);
    return makeSamples(6, "moderate", 8);
  }, [scenario]);

  const result = useMemo(() => computeCrowdAnalytics(observations), [observations]);
  const levelMeta = CROWD_LEVEL_META[result.currentLevel];
  const typeMeta = CROWD_DATA_TYPE_META[result.dataType];

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Freshness-Gated Analytics:</span> Crowd levels older than
          3 hours are never presented as live. Forecasts require at least {MIN_FORECAST_SAMPLES}{" "}
          approved samples (historical patterns require {MIN_HISTORICAL_SAMPLES}).
        </p>
        <Badge variant="amber">Demo Data</Badge>
      </div>

      <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "historical", label: "Historical Pattern (6 stale samples)" },
              { id: "demo_fresh", label: "Fresh Sample (1 recent demo obs)" },
              { id: "stale_few", label: "Stale & Insufficient (2 old samples)" },
              { id: "empty", label: "No Observations (Unknown)" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={scenario === item.id}
              onClick={() => setScenario(item.id)}
              className={[
                "min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                scenario === item.id
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:border-accent",
              ].join(" ")}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              Current Status
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={levelMeta.variant}>{levelMeta.label}</Badge>
              <Badge variant="muted">{typeMeta.label}</Badge>
            </div>
            <p className="text-xs text-text-muted">{result.sourceLabel}</p>
          </div>

          <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              Sample &amp; Forecast
            </p>
            <p className="font-mono text-xl font-bold text-text-primary">{result.sampleCount}</p>
            <p className="text-xs text-text-muted">{result.forecastNotes}</p>
          </div>

          <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              Freshness Gate
            </p>
            <Badge variant={result.isStale ? "amber" : "success"}>
              {result.isStale ? "Stale / Not Live" : "Within 3-hour window"}
            </Badge>
            <p className="text-xs text-text-muted">{typeMeta.description}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
