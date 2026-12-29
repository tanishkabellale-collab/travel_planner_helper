import type { FeatureDefinition } from "@/types";

export const fairPriceFeature: FeatureDefinition = {
  slug: "fair-price",
  number: 8,
  name: "Fair Price & Scam Guide",
  shortLabel: "Fair Price",
  description:
    "Check quoted prices against clearly labelled demo benchmarks, estimate metered fares, and review common tourist scam warnings.",
  plannedRoute: "/features/fair-price",
  status: "active",
  capabilities: [
    "Quote fairness checker with category tolerance bands and honest insufficient-data state",
    "Transparent metered auto/taxi fare estimator with night surcharge & waiting time",
    "Clearly labelled DEMO benchmark dataset (never claimed as live verified tariffs)",
    "General-awareness scam alerts with red flags and practical action steps",
    "Device-local community quote log saved in localStorage",
  ],
};
