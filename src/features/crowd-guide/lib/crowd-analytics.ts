export type CrowdLevel = "low" | "moderate" | "high" | "very_high" | "unknown";

export type CrowdDataType =
  "live_observation" | "historical_pattern" | "forecast" | "community_report" | "demo_data";

export const LIVE_FRESHNESS_MS = 3 * 60 * 60 * 1000;
export const MIN_HISTORICAL_SAMPLES = 5;
export const MIN_FORECAST_SAMPLES = 10;

export const CROWD_LEVEL_META: Record<
  CrowdLevel,
  { label: string; variant: "success" | "amber" | "danger" | "muted" }
> = {
  low: { label: "Low", variant: "success" },
  moderate: { label: "Moderate", variant: "amber" },
  high: { label: "High", variant: "danger" },
  very_high: { label: "Very High", variant: "danger" },
  unknown: { label: "Unknown", variant: "muted" },
};

export const CROWD_DATA_TYPE_META: Record<CrowdDataType, { label: string; description: string }> = {
  live_observation: {
    label: "Live observation",
    description: "Supported by a recent, reliable observation.",
  },
  historical_pattern: {
    label: "Historical pattern",
    description: "Aggregated from past approved observations.",
  },
  forecast: {
    label: "Forecast",
    description: "Predicted from sufficient multi-day historical data.",
  },
  community_report: {
    label: "Community report",
    description: "Submitted by a traveller and awaiting or completing moderation.",
  },
  demo_data: {
    label: "Demo data",
    description: "Synthetic sample information for prototype review — not real-time.",
  },
};

export interface ObservationRecord {
  crowdLevel: CrowdLevel;
  dataType: CrowdDataType;
  observedAt: string;
  estimatedWaitMinutes: number | null;
  sourceLabel: string;
}

export interface ComputedCrowdAnalytics {
  currentLevel: CrowdLevel;
  dataType: CrowdDataType;
  estimatedWaitMinutes: number | null;
  busyPeriods: string[];
  quietPeriods: string[];
  forecastNotes: string;
  sourceLabel: string;
  sampleCount: number;
  lastUpdated: string | null;
  isStale: boolean;
}

const LEVEL_SCORE: Record<Exclude<CrowdLevel, "unknown">, number> = {
  low: 1,
  moderate: 2,
  high: 3,
  very_high: 4,
};

function scoreToLevel(avg: number): CrowdLevel {
  if (avg < 1.5) return "low";
  if (avg < 2.5) return "moderate";
  if (avg < 3.4) return "high";
  return "very_high";
}

function hourBucket(iso: string): string {
  const h = new Date(iso).getHours();
  if (h < 10) return "Early morning (06:00–10:00)";
  if (h < 13) return "Late morning (10:00–13:00)";
  if (h < 17) return "Afternoon (13:00–17:00)";
  return "Evening (17:00–21:00)";
}

/**
 * Ported from origin/develop:lib/crowd/analytics.ts (Prathmesh).
 */
export function computeCrowdAnalytics(
  observations: readonly ObservationRecord[],
  nowMs = Date.now(),
): ComputedCrowdAnalytics {
  const valid = observations
    .filter((o) => o.crowdLevel !== "unknown")
    .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());

  const latest = valid[0];
  if (!latest) {
    return {
      currentLevel: "unknown",
      dataType: "community_report",
      estimatedWaitMinutes: null,
      busyPeriods: [],
      quietPeriods: [],
      forecastNotes: "Insufficient observations to generate a crowd pattern or forecast.",
      sourceLabel: "No crowd observations recorded yet",
      sampleCount: 0,
      lastUpdated: null,
      isStale: true,
    };
  }

  const latestMs = new Date(latest.observedAt).getTime();
  const isFresh = nowMs - latestMs <= LIVE_FRESHNESS_MS;

  const busyPeriods: string[] = [];
  const quietPeriods: string[] = [];
  if (valid.length >= MIN_HISTORICAL_SAMPLES) {
    const byBucket = new Map<string, number[]>();
    for (const obs of valid) {
      const b = hourBucket(obs.observedAt);
      const list = byBucket.get(b) ?? [];
      list.push(LEVEL_SCORE[obs.crowdLevel as Exclude<CrowdLevel, "unknown">]);
      byBucket.set(b, list);
    }
    for (const [bucket, scores] of byBucket.entries()) {
      const avg = scores.reduce((s, v) => s + v, 0) / scores.length;
      if (avg >= 2.8) busyPeriods.push(bucket);
      else if (avg <= 1.8) quietPeriods.push(bucket);
    }
  }

  const forecastNotes =
    valid.length >= MIN_FORECAST_SAMPLES
      ? `Based on ${valid.length} approved observations across time windows.`
      : `Forecast unavailable (${valid.length}/${MIN_FORECAST_SAMPLES} observations recorded).`;

  if (!isFresh) {
    if (valid.length >= MIN_HISTORICAL_SAMPLES) {
      const avgAll =
        valid.reduce((s, o) => s + LEVEL_SCORE[o.crowdLevel as Exclude<CrowdLevel, "unknown">], 0) /
        valid.length;
      return {
        currentLevel: scoreToLevel(avgAll),
        dataType: "historical_pattern",
        estimatedWaitMinutes: null,
        busyPeriods,
        quietPeriods,
        forecastNotes,
        sourceLabel: `Historical pattern (${valid.length} approved observations)`,
        sampleCount: valid.length,
        lastUpdated: latest.observedAt,
        isStale: true,
      };
    }

    return {
      currentLevel: "unknown",
      dataType: latest.dataType,
      estimatedWaitMinutes: null,
      busyPeriods,
      quietPeriods,
      forecastNotes,
      sourceLabel: "Latest observation is outdated; live crowd level is unknown.",
      sampleCount: valid.length,
      lastUpdated: latest.observedAt,
      isStale: true,
    };
  }

  return {
    currentLevel: latest.crowdLevel,
    dataType: latest.dataType,
    estimatedWaitMinutes:
      latest.dataType === "live_observation" ? latest.estimatedWaitMinutes : null,
    busyPeriods,
    quietPeriods,
    forecastNotes,
    sourceLabel: latest.sourceLabel,
    sampleCount: valid.length,
    lastUpdated: latest.observedAt,
    isStale: false,
  };
}
