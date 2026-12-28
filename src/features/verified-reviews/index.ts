import type { FeatureDefinition } from "@/types";

export const verifiedReviewsFeature: FeatureDefinition = {
  slug: "verified-reviews",
  number: 11,
  name: "Verified Reviews & Trust Score",
  shortLabel: "Review Trust",
  description:
    "Heuristic review trust signals flagging burst activity, duplicate wording, rating anomalies, and missing visit evidence for human review.",
  plannedRoute: "/features/verified-reviews",
  status: "active",
  capabilities: [
    "Jaccard text similarity detection for duplicate wording",
    "Burst activity and repetitive submission checks",
    "Rating anomaly detection against recent averages",
    "Explicit human-review escalation (never automatic bans)",
  ],
};
