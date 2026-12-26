import type { FeatureDefinition } from "@/types";

export const womenSafetyFeature: FeatureDefinition = {
  slug: "women-safety",
  number: 2,
  name: "Women-First Safety",
  shortLabel: "Safety",
  description:
    "Verified India & Pune official helplines, Sakhi One Stop Centre notes, one-time location share, and device-only trusted contacts.",
  plannedRoute: "/features/women-safety",
  status: "active",
  capabilities: [
    "Direct 112 / 181 / Pune official helplines",
    "One-time on-device location share & local contacts",
    "Explicit Needs Verification disclosures (no safety scores)",
  ],
};

export {
  CRIME_STATS_STALE_DAYS,
  SAFETY_OFFICIAL,
  SAFETY_RULES_STALE_DAYS,
} from "./data/safety-official-data";
export { formatSafetyCheckedDate, isSafetyRecordStale } from "./lib/safety-freshness";
export * from "./types";
