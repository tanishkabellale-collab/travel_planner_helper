import type { FeatureDefinition } from "@/types";

export const helpNowFeature: FeatureDefinition = {
  slug: "help-now",
  number: 20,
  name: "Help Now / Emergency Support",
  shortLabel: "Help Now",
  description:
    "Problem-first emergency router with deterministic escalation checklists, official 112/181/1930/1363/139 numbers, consular links, and private incident logs.",
  plannedRoute: "/features/help-now",
  status: "active",
  capabilities: [
    "10 problem-first incident categories with deterministic urgent escalation guidance",
    "Official India emergency numbers (112, 181, 1091, 1098, 108, 100, 101, 1930, 1363, 139)",
    "Official consular directory portals (MEA India, US State Dept, UK FCDO, EU 112)",
    "Device-local incident log & document readiness checklist (never uploads files)",
    "Explicit disclaimer: Safar Go does not dispatch emergency services or live agents",
  ],
};
