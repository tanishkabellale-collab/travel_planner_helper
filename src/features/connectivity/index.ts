import type { FeatureDefinition } from "@/types";

export const connectivityFeature: FeatureDefinition = {
  slug: "connectivity",
  number: 1,
  name: "Smart Connectivity Finder",
  shortLabel: "Connectivity",
  description:
    "Discover nearby Wi-Fi hotspots, cellular coverage notes, and work-friendly connectivity spots.",
  plannedRoute: "/features/connectivity",
  status: "planned",
  capabilities: [
    "Spatial hotspot lookup",
    "Speed & reliability provenance",
    "Offline/fallback states",
  ],
};

export type { ConnectivitySpotStub } from "./types";
