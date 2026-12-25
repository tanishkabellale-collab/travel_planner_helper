import type { FeatureDefinition } from "@/types";

export const powerMapFeature: FeatureDefinition = {
  slug: "powermap",
  number: 3,
  name: "PowerMap",
  shortLabel: "PowerMap",
  description:
    "Locate public charging stations, outlet-equipped cafes, and regional plug/voltage guidance.",
  plannedRoute: "/features/powermap",
  status: "planned",
  capabilities: ["Outlet & charging map", "Plug standard guidance", "Availability provenance"],
};

export type { PowerOutletSpotStub } from "./types";
