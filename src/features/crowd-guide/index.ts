import type { FeatureDefinition } from "@/types";

export const crowdGuideFeature: FeatureDefinition = {
  slug: "crowd-guide",
  number: 13,
  name: "Crowd & Overtourism Guide",
  shortLabel: "Crowd Guide",
  description:
    "Freshness-gated crowd levels, historical busy/quiet windows, and explicit sample-count forecast transparency.",
  plannedRoute: "/features/crowd-guide",
  status: "active",
  capabilities: [
    "3-hour freshness gate distinguishing live vs. historical/stale crowd data",
    "Minimum sample thresholds (5 historical / 10 forecast)",
    "Busy and quiet time-window bucketing",
    "Explicit unknown state when observations are stale or missing",
  ],
};
