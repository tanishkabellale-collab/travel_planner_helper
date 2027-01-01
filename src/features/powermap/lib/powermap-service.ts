import type {
  ChargingAccessFilter,
  ChargingPortFilter,
  ChargingStatus,
  ChargingStatusFilter,
  PowerMapDatasetFilter,
  PowerMapFilterCriteria,
  PowerMapLocation,
  PowerMapStateFilter,
} from "@/features/powermap/types";

export const POWERMAP_CENTER = {
  lat: 18.5362,
  lng: 73.8615,
} as const;

export const POWERMAP_STATES: readonly { id: PowerMapStateFilter; label: string }[] = [
  { id: "all", label: "All States" },
  { id: "maharashtra", label: "Maharashtra" },
  { id: "kerala", label: "Kerala" },
  { id: "uttar-pradesh", label: "Uttar Pradesh" },
  { id: "himachal-pradesh", label: "Himachal Pradesh" },
  { id: "rajasthan", label: "Rajasthan" },
  { id: "assam", label: "Assam" },
] as const;

export const POWERMAP_VALID_STATE_IDS = new Set<PowerMapStateFilter>(
  POWERMAP_STATES.map((item) => item.id),
);

export const POWERMAP_PRIORITY_CATEGORIES = [
  "Tourist Attraction",
  "Railway Station",
  "Bus Stand",
  "Airport",
  "Transit Hub",
] as const;

export function isPowerMapStateFilter(
  value: string | null | undefined,
): value is PowerMapStateFilter {
  return POWERMAP_VALID_STATE_IDS.has((value ?? "").trim().toLowerCase() as PowerMapStateFilter);
}

export function isPowerMapDatasetFilter(
  value: string | null | undefined,
): value is PowerMapDatasetFilter {
  const normalized = (value ?? "").trim().toLowerCase();
  return normalized === "verified" || normalized === "demo" || normalized === "all";
}

export const PORT_FILTERS: readonly { id: ChargingPortFilter; label: string }[] = [
  { id: "all", label: "All Ports" },
  { id: "usb-c", label: "USB-C" },
  { id: "usb-a", label: "USB-A" },
  { id: "ac-socket", label: "AC Sockets" },
  { id: "fast-charge", label: "Fast Charge" },
];

export const ACCESS_FILTERS: readonly { id: ChargingAccessFilter; label: string }[] = [
  { id: "all", label: "All Access" },
  { id: "free", label: "Free" },
  { id: "paid", label: "Paid" },
];

export const STATUS_FILTERS: readonly { id: ChargingStatusFilter; label: string }[] = [
  { id: "all", label: "All Status" },
  { id: "working", label: "Working" },
  { id: "occupied", label: "Occupied" },
  { id: "unknown", label: "Unknown" },
];

export function isPortFilter(value: string | null | undefined): value is ChargingPortFilter {
  return PORT_FILTERS.some((item) => item.id === value);
}

export function isAccessFilter(value: string | null | undefined): value is ChargingAccessFilter {
  return ACCESS_FILTERS.some((item) => item.id === value);
}

export function isStatusFilter(value: string | null | undefined): value is ChargingStatusFilter {
  return STATUS_FILTERS.some((item) => item.id === value);
}

export function getStatusMeta(status: ChargingStatus): {
  label: string;
  variant: "success" | "amber" | "muted";
  pinColor: string;
} {
  switch (status) {
    case "working":
      return { label: "Working", variant: "success", pinColor: "#16A34A" };
    case "occupied":
      return { label: "Occupied", variant: "amber", pinColor: "#EA580C" };
    case "unknown":
      return { label: "Unknown", variant: "muted", pinColor: "#52525B" };
  }
}

export function getDirectionsUrl(lat: number, lng: number): string {
  const coords = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(coords)}#map=16/${lat.toFixed(5)}/${lng.toFixed(5)}`;
}

export function formatUsbPortSummary(
  spot: Pick<PowerMapLocation, "usbAAvailable" | "usbCAvailable" | "fastChargingAvailable">,
): string {
  const confirmed = [
    spot.usbCAvailable === true ? "USB-C" : null,
    spot.usbAAvailable === true ? "USB-A" : null,
    spot.fastChargingAvailable === true ? "Fast PD" : null,
  ].filter(Boolean);
  if (confirmed.length > 0) return confirmed.join(" · ");

  const hasUnknown =
    spot.usbAAvailable === null ||
    spot.usbCAvailable === null ||
    spot.fastChargingAvailable === null;
  return hasUnknown ? "Port details not verified" : "AC outlets only";
}

export function formatSocketSummary(spot: Pick<PowerMapLocation, "socketTypes">): string {
  return spot.socketTypes.length > 0 ? spot.socketTypes.join(", ") : "Port details not verified";
}

export function computeHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const earthRadiusMeters = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusMeters * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function filterPowerMapInMemory(
  locations: readonly PowerMapLocation[],
  criteria: PowerMapFilterCriteria,
): readonly PowerMapLocation[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return locations.filter((spot) => {
    if (criteria.dataset === "verified") {
      if (spot.isDemo || spot.dataStatus !== "verified") return false;
    } else if (criteria.dataset === "demo") {
      if (!spot.isDemo && spot.dataStatus !== "demo") return false;
    }

    if (criteria.state && criteria.state !== "all") {
      if (spot.state !== criteria.state) return false;
    }

    if (criteria.port === "usb-c" && spot.usbCAvailable !== true) return false;
    if (criteria.port === "usb-a" && spot.usbAAvailable !== true) return false;
    if (criteria.port === "ac-socket" && spot.socketTypes.length === 0) return false;
    if (criteria.port === "fast-charge" && spot.fastChargingAvailable !== true) return false;

    if (criteria.access !== "all" && spot.accessType !== criteria.access) return false;
    if (criteria.status !== "all" && spot.reportedStatus !== criteria.status) return false;

    if (!normalizedQuery) return true;

    const searchable = [
      spot.name,
      spot.category,
      spot.area,
      spot.city,
      spot.district ?? "",
      spot.state ?? "",
      spot.address,
      spot.description,
      spot.accessRestrictions,
      ...spot.socketTypes,
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}
