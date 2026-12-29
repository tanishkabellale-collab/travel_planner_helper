import type { FeatureDefinition } from "@/types";

export const fairPriceFeature: FeatureDefinition = {
  slug: "fair-price",
  number: 8,
  name: "Fair Price & Scam Guide",
  shortLabel: "Fair Price",
  description:
    "Fair-price assessment engine, transport fare estimator, quote comparison, and tourist scam awareness guides.",
  plannedRoute: "/features/fair-price",
  status: "active",
  capabilities: [
    "Full ported pricingEngine (fair-price assessment, transport fare estimator, quote comparison)",
    "Searchable scam-awareness guides with risk levels",
    "Explicit Demo / Estimated labels (never claims unverified live rates)",
    "Supabase schema ready (migration 202612290003)",
  ],
};
