import type { FeatureDefinition } from "@/types";

export const trueCostFeature: FeatureDefinition = {
  slug: "true-cost",
  number: 7,
  name: "True Cost Calculator",
  shortLabel: "True Cost",
  description:
    "Itemized trip, transport, accommodation, hidden-fee, and multi-currency cost calculator with MoSPI CPI provenance support.",
  plannedRoute: "/features/true-cost",
  status: "active",
  capabilities: [
    "Full ported calculationEngine (traveller metrics, transport, accommodation, expenses, hidden fees)",
    "Per-day and per-traveller breakdowns across multi-currency budgets",
    "Explicit Estimated vs. Official CPI provenance labels",
    "Works offline immediately; Supabase schema ready (migration 202612290001 + 202612290002)",
  ],
};
