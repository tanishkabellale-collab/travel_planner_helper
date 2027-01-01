import {
  OFFLINE_CONNECTIVITY_TIPS,
  PUNE_MAP_CENTER,
} from "@/features/connectivity/data/offline-tips";
import type {
  ConnectivityFilter,
  ConnectivityLocation,
  ConnectivitySearchCriteria,
  OfflineConnectivityTip,
} from "@/features/connectivity/types";

export const CONNECTIVITY_FILTERS: readonly { id: ConnectivityFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "wifi", label: "WiFi" },
  { id: "esim", label: "eSIM" },
  { id: "local-sim", label: "Local SIM" },
  { id: "offline", label: "Offline" },
];

export { OFFLINE_CONNECTIVITY_TIPS, PUNE_MAP_CENTER };

export function buildConnectivitySearchParams(
  current: URLSearchParams,
  next: {
    query: string;
    filter: ConnectivityFilter;
    spotId: string | null;
    nearby: boolean;
  },
): URLSearchParams {
  const params = new URLSearchParams(current.toString());
  const trimmed = next.query.trim();
  if (trimmed) {
    params.set("q", trimmed);
  } else {
    params.delete("q");
  }
  if (next.filter !== "all") {
    params.set("type", next.filter);
  } else {
    params.delete("type");
  }
  if (next.spotId) {
    params.set("spot", next.spotId);
  } else {
    params.delete("spot");
  }
  if (next.nearby) {
    params.set("nearby", "1");
  } else {
    params.delete("nearby");
  }
  return params;
}

export function isConnectivityFilter(
  value: string | null | undefined,
): value is ConnectivityFilter {
  return CONNECTIVITY_FILTERS.some((item) => item.id === value);
}

export function getDirectionsUrl(lat: number, lng: number): string {
  const coords = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(coords)}#map=16/${lat.toFixed(5)}/${lng.toFixed(5)}`;
}

export function getReliabilityTier(score: number): {
  label: string;
  variant: "success" | "amber" | "coral";
} {
  if (score >= 90) {
    return { label: "High", variant: "success" };
  }
  if (score >= 82) {
    return { label: "Moderate", variant: "amber" };
  }
  return { label: "Variable", variant: "coral" };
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
  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(a));
}

export function filterLocationsInMemory(
  locations: readonly ConnectivityLocation[],
  criteria: ConnectivitySearchCriteria,
): readonly ConnectivityLocation[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return locations.filter((spot) => {
    const matchesFilter =
      criteria.filter === "all" || spot.connectivityTypes.includes(criteria.filter);
    if (!matchesFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = [
      spot.name,
      spot.category,
      spot.area,
      spot.city,
      spot.address,
      spot.description,
      ...spot.connectivityTypes,
      ...spot.tags,
      ...spot.amenities,
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(normalizedQuery);
  });
}

export function getOfflineTips(): readonly OfflineConnectivityTip[] {
  return OFFLINE_CONNECTIVITY_TIPS;
}
