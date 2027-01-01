import {
  isPowerMapDatasetFilter,
  isPowerMapStateFilter,
} from "@/features/powermap/lib/powermap-service";
import {
  type ChargingAccessFilter,
  type ChargingAccessType,
  type ChargingPortFilter,
  type ChargingStatus,
  type ChargingStatusFilter,
  type CountryPlugGuide,
  type CountryPlugGuideRow,
  mapPowerMapProvenance,
  type PowerMapCategory,
  type PowerMapDataStatus,
  type PowerMapDatasetFilter,
  type PowerMapFilterCriteria,
  type PowerMapLocation,
  type PowerMapLocationRow,
  type PowerMapNearbyCriteria,
  type PowerMapReport,
  type PowerMapReportRow,
  type PowerMapStateFilter,
} from "@/features/powermap/types";
import { AppError } from "@/lib/errors";

const VALID_PORTS = new Set<ChargingPortFilter>([
  "all",
  "usb-c",
  "usb-a",
  "ac-socket",
  "fast-charge",
]);
const VALID_ACCESS = new Set<ChargingAccessFilter>(["all", "free", "paid"]);
const VALID_STATUS = new Set<ChargingStatusFilter>(["all", "working", "occupied", "unknown"]);
const VALID_REPORT_STATUS = new Set<ChargingStatus>(["working", "occupied", "unknown"]);

const VALID_CATEGORIES = new Set<PowerMapCategory>([
  "Tourist Attraction",
  "Railway Station",
  "Bus Stand",
  "Airport",
  "Transit Hub",
  "Café",
  "Coworking",
  "Mall",
  "Library",
  "Hotel",
  "Public Lounge",
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9-]+$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function validatePowerMapIdentifier(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed || (!isUuid(trimmed) && !SLUG_REGEX.test(trimmed))) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid PowerMap location identifier.",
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

export function parsePowerMapSearchParams(searchParams: URLSearchParams): {
  criteria: PowerMapFilterCriteria;
  nearby?: PowerMapNearbyCriteria;
} {
  const query = searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const rawPort = searchParams.get("port") ?? "all";
  const rawAccess = searchParams.get("access") ?? "all";
  const rawStatus = searchParams.get("status") ?? "all";
  const rawState = (searchParams.get("state") ?? "all").trim().toLowerCase();
  const rawDataset = (searchParams.get("dataset") ?? "verified").trim().toLowerCase();

  if (!VALID_PORTS.has(rawPort as ChargingPortFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid charging port filter.",
      status: 400,
      expose: true,
    });
  }
  if (!VALID_ACCESS.has(rawAccess as ChargingAccessFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid access filter. Allowed values: all, free, paid.",
      status: 400,
      expose: true,
    });
  }
  if (!VALID_STATUS.has(rawStatus as ChargingStatusFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid status filter. Allowed values: all, working, occupied, unknown.",
      status: 400,
      expose: true,
    });
  }
  if (!isPowerMapStateFilter(rawState)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "State filter must be one of: all, maharashtra, kerala, uttar-pradesh, himachal-pradesh, rajasthan, assam.",
      status: 400,
      expose: true,
    });
  }
  if (!isPowerMapDatasetFilter(rawDataset)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Dataset filter must be one of: verified, demo, all.",
      status: 400,
      expose: true,
    });
  }

  const rawLat = searchParams.get("lat");
  const rawLng = searchParams.get("lng");
  const rawRadius = searchParams.get("radius");

  let nearby: PowerMapNearbyCriteria | undefined;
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
      port: rawPort as ChargingPortFilter,
      access: rawAccess as ChargingAccessFilter,
      status: rawStatus as ChargingStatusFilter,
      state: rawState as PowerMapStateFilter,
      dataset: rawDataset as PowerMapDatasetFilter,
    },
    nearby,
  };
}

export function parseCreateReportPayload(raw: unknown): {
  status: ChargingStatus;
  note: string;
  portsWorkingCount: number | null;
} {
  if (!raw || typeof raw !== "object") {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid report payload.",
      status: 400,
      expose: true,
    });
  }

  const record = raw as Record<string, unknown>;
  const status = typeof record.status === "string" ? record.status.trim().toLowerCase() : "";
  if (!VALID_REPORT_STATUS.has(status as ChargingStatus)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Status must be working, occupied, or unknown.",
      status: 400,
      expose: true,
    });
  }

  const note = typeof record.note === "string" ? record.note.trim().slice(0, 500) : "";

  let portsWorkingCount: number | null = null;
  if (
    record.portsWorkingCount !== undefined &&
    record.portsWorkingCount !== null &&
    record.portsWorkingCount !== ""
  ) {
    const parsed = Number(record.portsWorkingCount);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Working ports count must be an integer between 0 and 100.",
        status: 400,
        expose: true,
      });
    }
    portsWorkingCount = parsed;
  }

  return {
    status: status as ChargingStatus,
    note,
    portsWorkingCount,
  };
}

function normalizeCategory(raw: string): PowerMapCategory {
  return VALID_CATEGORIES.has(raw as PowerMapCategory) ? (raw as PowerMapCategory) : "Café";
}

function normalizeAccessType(raw: string): ChargingAccessType {
  return raw === "paid" ? "paid" : "free";
}

function normalizeStatus(raw: string): ChargingStatus {
  if (raw === "working" || raw === "occupied") {
    return raw;
  }
  return "unknown";
}

function formatDateLabel(iso: string | null): string {
  if (!iso) {
    return "Not reported yet";
  }
  const datePart = iso.split("T")[0];
  return datePart || iso;
}

function normalizeDataStatus(raw: string | null | undefined, isDemo: boolean): PowerMapDataStatus {
  if (raw === "verified" && !isDemo) return "verified";
  if (raw === "unverified" && !isDemo) return "unverified";
  return isDemo ? "demo" : "unverified";
}

function normalizeState(
  raw: string | null | undefined,
): Exclude<PowerMapStateFilter, "all"> | null {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (normalized && normalized !== "all" && isPowerMapStateFilter(normalized)) {
    return normalized as Exclude<PowerMapStateFilter, "all">;
  }
  return null;
}

export function mapPowerMapLocationRowToDomain(row: PowerMapLocationRow): PowerMapLocation {
  const isDemo = Boolean(row.is_demo);
  const dataStatus = normalizeDataStatus(row.data_status, isDemo);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: normalizeCategory(row.category),
    description: row.description,
    address: row.address,
    area: row.area,
    city: row.city,
    coordinates: {
      lat: Number(row.latitude),
      lng: Number(row.longitude),
    },
    socketTypes: row.socket_types ?? [],
    usbAAvailable: row.usb_a_available === null ? null : Boolean(row.usb_a_available),
    usbCAvailable: row.usb_c_available === null ? null : Boolean(row.usb_c_available),
    fastChargingAvailable:
      row.fast_charging_available === null ? null : Boolean(row.fast_charging_available),
    accessType: normalizeAccessType(row.access_type),
    accessRestrictions: row.access_restrictions || "Check venue terms on arrival",
    operatingHours: row.operating_hours || "Hours not specified",
    reportedStatus: normalizeStatus(row.reported_status),
    lastReportedAt: formatDateLabel(row.last_reported_at),
    isDemo,
    state: normalizeState(row.state),
    district: row.district ?? null,
    sourceName: row.source_name ?? null,
    sourceUrl: row.source_url ?? null,
    sourceType: row.source_type ?? null,
    ...(row.verified_at ? { verifiedAt: row.verified_at } : {}),
    dataStatus,
    provenance: mapPowerMapProvenance(row.verification_status, isDemo),
    source:
      row.source_name ??
      (isDemo ? "Safar Go PowerMap Demo Dataset (Supabase)" : "Safar Go Community Data"),
    ...(typeof row.distance_meters === "number"
      ? { distanceMeters: Math.round(row.distance_meters) }
      : {}),
  };
}

export function mapPowerMapReportRowToDomain(row: PowerMapReportRow): PowerMapReport {
  return {
    id: row.id,
    locationId: row.location_id,
    reporterLabel: row.reporter_label,
    status: normalizeStatus(row.status),
    note: row.note,
    portsWorkingCount: row.ports_working_count,
    reportedAt: formatDateLabel(row.reported_at),
    isDemo: Boolean(row.is_demo),
    provenance: mapPowerMapProvenance(row.verification_status, row.is_demo),
  };
}

export function mapCountryPlugGuideRowToDomain(row: CountryPlugGuideRow): CountryPlugGuide {
  return {
    id: row.id,
    countryCode: row.country_code,
    countryName: row.country_name,
    plugTypes: row.plug_types ?? [],
    voltage: row.voltage,
    frequency: row.frequency,
    adapterNeededFromIndia: Boolean(row.adapter_needed_from_india),
    adapterNotes: row.adapter_notes,
    isDemo: Boolean(row.is_demo),
  };
}
