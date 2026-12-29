import type { FeatureDefinition } from "@/types";

export const tripPlannerFeature: FeatureDefinition = {
  slug: "trip-planner",
  number: 10,
  name: "Trip Planner & Itinerary",
  shortLabel: "Trip Planner",
  description:
    "Create multi-day itineraries, organize activities by day, catch schedule overlaps, track estimated spend, and export JSON backups.",
  plannedRoute: "/features/trip-planner",
  status: "active",
  capabilities: [
    "Multiple trips grouped automatically as Upcoming, Ongoing, or Completed",
    "Day-by-day activity builder with reordering, status toggles, and time-overlap warnings",
    "Per-trip and per-day estimated spend rollup",
    "Private local-device storage (localStorage) with one-click JSON backup export",
  ],
};
