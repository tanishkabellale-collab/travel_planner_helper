import type { FeatureDefinition } from "@/types";

export const trueCostFeature: FeatureDefinition = {
  slug: "true-cost",
  number: 7,
  name: "True Cost Calculator",
  shortLabel: "True Cost",
  description:
    "Itemized trip cost estimator covering transport, stays, food, activities, hidden FX/platform fees, and contingency buffer.",
  plannedRoute: "/features/true-cost",
  status: "active",
  capabilities: [
    "Multi-section itemized trip budget with per-person, per-day, and per-night billing",
    "Percentage hidden-cost analyzer (card FX markups, OTA convenience fees)",
    "Adults and child cost factor scaling with budget variance tracking",
    "Live /api/fx indicative conversion with manual rate fallback and CSV export",
    "Honest user-entered / illustrative estimate labels saved locally on device",
  ],
};
