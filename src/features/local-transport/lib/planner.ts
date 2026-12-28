export type TransportMode =
  "bus" | "metro" | "train" | "ferry" | "auto_rickshaw" | "taxi" | "airport_transfer" | "walking";

export type TransportInfoType =
  "live_info" | "published_schedule" | "estimated_info" | "community_info" | "demo_data";

export type RouteAccessibilityStatus = "accessible" | "partial" | "not_accessible" | "unknown";

export interface TransportOption {
  id: string;
  stateId: "kerala" | "uttar-pradesh" | "maharashtra" | "assam";
  name: string;
  mode: TransportMode;
  origin: { name: string; area: string; city: string };
  destination: { name: string; area: string; city: string };
  accessibilityStatus: RouteAccessibilityStatus;
  infoType: TransportInfoType;
  notes: string;
}

export const TRANSPORT_MODE_LABEL: Record<TransportMode, string> = {
  bus: "Local Bus",
  metro: "Metro",
  train: "Train",
  ferry: "Water Ferry",
  auto_rickshaw: "Auto-rickshaw / E-rickshaw",
  taxi: "Taxi / Cab",
  airport_transfer: "Airport Transfer",
  walking: "Walking",
};

export const TRANSPORT_INFO_TYPE_META: Record<
  TransportInfoType,
  { label: string; description: string }
> = {
  live_info: {
    label: "Live information",
    description: "Real-time departure or vehicle status from an active feed.",
  },
  published_schedule: {
    label: "Published schedule",
    description: "Timetable published by the operator — not a live departure guarantee.",
  },
  estimated_info: {
    label: "Estimated information",
    description: "Approximate duration or fare range based on typical conditions.",
  },
  community_info: {
    label: "Community-submitted",
    description: "Submitted by travellers and awaiting or completing moderation.",
  },
  demo_data: {
    label: "Demo data",
    description: "Sample transport record for prototype review — not live operational data.",
  },
};

export const ROUTE_ACCESS_META: Record<
  RouteAccessibilityStatus,
  { label: string; variant: "success" | "amber" | "danger" | "muted" }
> = {
  accessible: { label: "Accessible", variant: "success" },
  partial: { label: "Partially accessible", variant: "amber" },
  not_accessible: { label: "Not accessible", variant: "danger" },
  unknown: { label: "Access unknown", variant: "muted" },
};

export interface RoutePlanQuery {
  originQuery?: string;
  destinationQuery?: string;
  mode?: TransportMode | "all";
  wheelchairOnly?: boolean;
}

/**
 * Ported from origin/develop:lib/transport/planner.ts (Prathmesh).
 */
export function planAccessibleRoutes(
  options: readonly TransportOption[],
  query: RoutePlanQuery,
): TransportOption[] {
  const originNeedle = query.originQuery?.trim().toLowerCase() ?? "";
  const destNeedle = query.destinationQuery?.trim().toLowerCase() ?? "";

  return options.filter((opt) => {
    if (query.mode && query.mode !== "all" && opt.mode !== query.mode) return false;
    if (query.wheelchairOnly && opt.accessibilityStatus !== "accessible") return false;
    if (originNeedle) {
      const hay =
        `${opt.origin.name} ${opt.origin.area} ${opt.origin.city} ${opt.name}`.toLowerCase();
      if (!hay.includes(originNeedle)) return false;
    }
    if (destNeedle) {
      const hay =
        `${opt.destination.name} ${opt.destination.area} ${opt.destination.city} ${opt.name}`.toLowerCase();
      if (!hay.includes(destNeedle)) return false;
    }
    return true;
  });
}

export const SAMPLE_TRANSPORT_OPTIONS: readonly TransportOption[] = [
  {
    id: "kl-water-metro",
    stateId: "kerala",
    name: "Kochi Water Metro (Demo Reference)",
    mode: "ferry",
    origin: { name: "High Court Jetty", area: "Ernakulam", city: "Kochi" },
    destination: { name: "Fort Kochi Jetty", area: "Fort Kochi", city: "Kochi" },
    accessibilityStatus: "partial",
    infoType: "demo_data",
    notes: "Sample prototype entry — verify ramp/jetty access and current timings locally.",
  },
  {
    id: "kl-ksrtc-demo",
    stateId: "kerala",
    name: "Low-Floor City Bus (Demo Reference)",
    mode: "bus",
    origin: { name: "Alappuzha Bus Stand", area: "Town", city: "Alappuzha" },
    destination: { name: "Alappuzha Beach", area: "Coast", city: "Alappuzha" },
    accessibilityStatus: "unknown",
    infoType: "demo_data",
    notes: "Sample prototype entry — live low-floor availability not connected.",
  },
  {
    id: "up-lucknow-metro-demo",
    stateId: "uttar-pradesh",
    name: "Metro Corridor Reference (Demo)",
    mode: "metro",
    origin: { name: "Charbagh Station", area: "Central", city: "Lucknow" },
    destination: { name: "Hazratganj", area: "Central", city: "Lucknow" },
    accessibilityStatus: "accessible",
    infoType: "demo_data",
    notes: "Sample prototype entry — verify lift status at station before travel.",
  },
  {
    id: "up-erickshaw-demo",
    stateId: "uttar-pradesh",
    name: "Local E-Rickshaw Zone (Demo)",
    mode: "auto_rickshaw",
    origin: { name: "Agra Cantt Station", area: "Cantt", city: "Agra" },
    destination: { name: "Taj East Gate", area: "Tajganj", city: "Agra" },
    accessibilityStatus: "not_accessible",
    infoType: "demo_data",
    notes: "Sample prototype entry — confirm fares upfront or use official prepaid counters.",
  },
];
