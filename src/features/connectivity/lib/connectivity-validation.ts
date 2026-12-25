import {
  type ConnectivityFilter,
  type ConnectivityLocation,
  type ConnectivityLocationRow,
  type ConnectivityPlanRow,
  type ConnectivitySearchCriteria,
  type ConnectivityType,
  type DemoConnectivityPlan,
  type LocationCategory,
  mapVerificationStatusToProvenance,
  type NearbySearchCriteria,
  type SecurityLevel,
} from "@/features/connectivity/types";
import { AppError } from "@/lib/errors";

const VALID_FILTERS = new Set<ConnectivityFilter>(["all", "wifi", "esim", "local-sim", "offline"]);

const VALID_CATEGORIES = new Set<LocationCategory>([
  "Café",
  "Hotel",
  "Library",
  "Airport",
  "Coworking",
  "Connectivity Hub",
]);

const VALID_SECURITY_LEVELS = new Set<SecurityLevel>(["encrypted", "portal", "open"]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9-]+$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function validateLocationIdentifier(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed || (!isUuid(trimmed) && !SLUG_REGEX.test(trimmed))) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid connectivity location identifier.",
      status: 400,
      expose: true,
    });
  }
  return trimmed;
}

export function sanitizePostgrestSearch(rawQuery: string): string {
  return rawQuery
    .trim()
    .slice(0, 100)
    .replaceAll(/[,()*%\\]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

export function parseConnectivitySearchParams(searchParams: URLSearchParams): {
  criteria: ConnectivitySearchCriteria;
  nearby?: NearbySearchCriteria;
} {
  const query = searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const rawType = searchParams.get("type") ?? "all";

  if (!VALID_FILTERS.has(rawType as ConnectivityFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid filter type. Allowed values: all, wifi, esim, local-sim, offline.",
      status: 400,
      expose: true,
    });
  }

  const rawLat = searchParams.get("lat");
  const rawLng = searchParams.get("lng");
  const rawRadius = searchParams.get("radius");

  let nearby: NearbySearchCriteria | undefined;
  if (rawLat !== null || rawLng !== null) {
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    const radiusMeters = rawRadius !== null ? Number(rawRadius) : 15000;

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Latitude must be a number between -90 and 90.",
        status: 400,
        expose: true,
      });
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Longitude must be a number between -180 and 180.",
        status: 400,
        expose: true,
      });
    }
    if (!Number.isFinite(radiusMeters) || radiusMeters < 100 || radiusMeters > 50000) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Radius must be between 100 and 50000 meters.",
        status: 400,
        expose: true,
      });
    }

    nearby = {
      lat,
      lng,
      radiusMeters: Math.round(radiusMeters),
    };
  }

  return {
    criteria: {
      query,
      filter: rawType as ConnectivityFilter,
    },
    nearby,
  };
}

export function parsePlanTypeParam(rawType: string | null): "esim" | "local_sim" | undefined {
  if (!rawType) {
    return undefined;
  }
  if (rawType === "esim" || rawType === "local_sim" || rawType === "local-sim") {
    return rawType === "local-sim" ? "local_sim" : rawType;
  }
  throw new AppError({
    code: "BAD_REQUEST",
    message: "Invalid plan type. Allowed values: esim, local_sim.",
    status: 400,
    expose: true,
  });
}

function normalizeCategory(raw: string): LocationCategory {
  return VALID_CATEGORIES.has(raw as LocationCategory) ? (raw as LocationCategory) : "Café";
}

function normalizeSecurityLevel(raw: string): SecurityLevel {
  return VALID_SECURITY_LEVELS.has(raw as SecurityLevel) ? (raw as SecurityLevel) : "encrypted";
}

function formatDateOnly(iso: string | null): string {
  if (!iso) {
    return "Not tested";
  }
  const datePart = iso.split("T")[0];
  return datePart || iso;
}

export function mapLocationRowToDomain(row: ConnectivityLocationRow): ConnectivityLocation {
  const download = Number(row.internet_speed_mbps ?? 0);
  const upload = Number(row.upload_speed_mbps ?? 0);
  const reliabilityScore = Math.round(Number(row.reliability_score ?? 0));

  const connectivityTypes: ConnectivityType[] = [];
  if (row.wifi_available) connectivityTypes.push("wifi");
  if (row.esim_available) connectivityTypes.push("esim");
  if (row.local_sim_available) connectivityTypes.push("local-sim");
  if (row.offline_friendly) connectivityTypes.push("offline");

  const speedLabel =
    download > 0
      ? upload > 0
        ? `${download} Mbps down / ${upload} Mbps up`
        : `${download} Mbps down`
      : "Speed not recorded";

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: normalizeCategory(row.category),
    area: row.area,
    city: row.city,
    address: row.address,
    coordinates: {
      lat: Number(row.latitude),
      lng: Number(row.longitude),
    },
    connectivityTypes,
    speedMbps: {
      download,
      upload,
      label: speedLabel,
    },
    reliabilityScore,
    lastTestedDate: formatDateOnly(row.last_tested_at),
    security: {
      level: normalizeSecurityLevel(row.security_level),
      summary: row.security_summary || "Standard network security",
      recommendation:
        row.security_recommendation || "Use HTTPS and a VPN for sensitive transactions.",
    },
    chargingAvailable: Boolean(row.charging_available),
    chargingAvailability:
      row.charging_notes ||
      (row.charging_available ? "Charging outlets available" : "No public outlets listed"),
    seatingAvailable: Boolean(row.seating_available),
    seatingAvailability:
      row.seating_notes || (row.seating_available ? "Seating available" : "Limited seating"),
    hours: row.hours || "Hours not specified",
    description: row.description,
    amenities: row.amenities ?? [],
    tags: row.tags ?? [],
    isDemo: Boolean(row.is_demo),
    provenance: mapVerificationStatusToProvenance(row.verification_status, row.is_demo),
    source: row.is_demo ? "Safar Go Pune Demo Dataset (Supabase)" : "Safar Go Database",
    ...(typeof row.distance_meters === "number"
      ? { distanceMeters: Math.round(row.distance_meters) }
      : {}),
  };
}

export function mapPlanRowToDomain(row: ConnectivityPlanRow): DemoConnectivityPlan {
  const numericPrice = Number(row.price);
  const formattedPrice =
    row.currency === "INR"
      ? `~₹${numericPrice.toFixed(0)} INR (Demo)`
      : `~$${numericPrice.toFixed(0)} ${row.currency} (Demo)`;

  return {
    id: row.id,
    slug: row.slug,
    kind: row.plan_type === "local_sim" ? "local-sim" : "esim",
    providerLabel: row.provider_name,
    planName: `${row.provider_name} · ${row.data_amount}`,
    country: row.country,
    dataAllowance: row.data_amount,
    validityDays: row.validity_days,
    validity: `${row.validity_days} ${row.validity_days === 1 ? "day" : "days"}`,
    price: numericPrice,
    currency: row.currency,
    samplePrice: formattedPrice,
    purchaseUrl: row.purchase_url,
    notes: row.description,
    isDemo: Boolean(row.is_demo),
    provenance: row.is_demo ? "simulated" : "unknown",
    source: row.is_demo ? "Safar Go Demo Tariff Guide (Supabase)" : "Safar Go Database",
  };
}
