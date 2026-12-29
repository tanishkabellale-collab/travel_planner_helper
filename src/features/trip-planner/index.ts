import type { FeatureDefinition } from "@/types";

export const tripPlannerFeature: FeatureDefinition = {
  slug: "trip-planner",
  number: 10,
  name: "Trip Planner / Itinerary",
  shortLabel: "Trip Planner",
  description:
    "Unified trip workspace with lifecycle tracking, day-by-day itinerary builder, time-overlap detection, and budget totals.",
  plannedRoute: "/features/trip-planner",
  status: "active",
  capabilities: [
    "Full ported tripPlannerUtils (lifecycle grouping, overlap detection, reordering, cost summation)",
    "Local offline persistence via localStorage",
    "Links to destination language hints and existing SAFAR GO modules",
    "Supabase schema ready (migration 202612290004)",
  ],
};
