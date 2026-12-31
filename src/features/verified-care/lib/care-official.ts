import {
  CARE_OFFICIAL_FACILITY_TYPES,
  CARE_OFFICIAL_STATES,
  type CareOfficialFacility,
  type CareOfficialFacilityTypeFilter,
  type CareOfficialStateFilter,
  isOfficialVerificationStale,
} from "@/features/verified-care/lib/care-official-constants";
import { computeHaversineKm } from "@/features/verified-care/lib/care-ranking";
import { AppError } from "@/lib/errors";
import type { SupportedStateId } from "@/lib/state-theme";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export {
  CARE_OFFICIAL_FACILITY_TYPES,
  CARE_OFFICIAL_STALE_DAYS,
  CARE_OFFICIAL_STATES,
  type CareOfficialFacility,
  type CareOfficialFacilityTypeFilter,
  type CareOfficialStateFilter,
  formatOfficialVerifiedDate,
  isOfficialVerificationStale,
} from "@/features/verified-care/lib/care-official-constants";

const VALID_CARE_STATE_IDS = new Set<CareOfficialStateFilter>(
  CARE_OFFICIAL_STATES.map((s) => s.id),
);

const VALID_FACILITY_TYPE_IDS = new Set<CareOfficialFacilityTypeFilter>(
  CARE_OFFICIAL_FACILITY_TYPES.map((t) => t.id),
);

interface RawOfficialCareFacilityRow {
  id: number;
  slug: string;
  name: string;
  state: SupportedStateId | null;
  district: string | null;
  area: string;
  city: string;
  address: string | null;
  latitude: number;
  longitude: number;
  facility_type: string | null;
  ownership_type: string | null;
  contact_phone: string | null;
  emergency_available: boolean | null;
  official_website: string | null;
  source_name: string | null;
  source_url: string | null;
  verified_at: string | null;
  data_status: string | null;
  is_demo: boolean;
  is_synthetic: boolean;
}

export interface CareOfficialFilterOptions {
  state?: CareOfficialStateFilter;
  facilityType?: CareOfficialFacilityTypeFilter;
  query?: string;
  userLocation?: { lat: number; lng: number } | null;
  asOfIso?: string;
  includeUnverified?: boolean;
}

export function parseCareOfficialStateParam(raw: string | null): CareOfficialStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (!VALID_CARE_STATE_IDS.has(normalized as CareOfficialStateFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "State filter must be one of: all, maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala.",
      status: 400,
      expose: true,
    });
  }
  return normalized as CareOfficialStateFilter;
}

export function parseCareOfficialFacilityTypeParam(
  raw: string | null,
): CareOfficialFacilityTypeFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (!VALID_FACILITY_TYPE_IDS.has(normalized as CareOfficialFacilityTypeFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "Facility type must be one of: all, aiims, medical_college_hospital, specialty_hospital, district_hospital.",
      status: 400,
      expose: true,
    });
  }
  return normalized as CareOfficialFacilityTypeFilter;
}

export function parseCareOfficialLocationParams(
  latRaw: string | null,
  lngRaw: string | null,
): { lat: number; lng: number } | null {
  const hasLat = latRaw !== null && latRaw.trim() !== "";
  const hasLng = lngRaw !== null && lngRaw.trim() !== "";

  if (!hasLat && !hasLng) return null;
  if (!hasLat || !hasLng) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Both lat and lng must be provided together for distance sorting.",
      status: 400,
      expose: true,
    });
  }

  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Coordinates must be valid numbers with lat in [-90, 90] and lng in [-180, 180].",
      status: 400,
      expose: true,
    });
  }

  return { lat, lng };
}

export function filterOfficialCareFacilities(
  rows: readonly CareOfficialFacility[],
  state: CareOfficialStateFilter,
): CareOfficialFacility[] {
  if (state === "all") return [...rows];
  return rows.filter((row) => row.state === state);
}

/**
 * Applies deterministic state, facility-type, and keyword filters, annotates
 * verification staleness, and sorts by distance when a user location is supplied.
 */
export function filterAndSortOfficialCareFacilities(
  rows: readonly CareOfficialFacility[],
  options: CareOfficialFilterOptions = {},
): CareOfficialFacility[] {
  const state = options.state ?? "all";
  const facilityType = options.facilityType ?? "all";
  const query = (options.query ?? "").trim().toLowerCase();
  const userLocation = options.userLocation ?? null;
  const asOfIso = options.asOfIso ?? new Date().toISOString();

  const filtered = rows
    .filter((row) => {
      if (state !== "all" && row.state !== state) return false;
      if (facilityType !== "all" && (row.facilityType ?? "").toLowerCase() !== facilityType) {
        return false;
      }
      if (query) {
        const haystack = [
          row.name,
          row.city,
          row.district ?? "",
          row.area,
          row.address ?? "",
          row.sourceName ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .map((row): CareOfficialFacility => {
      const distanceKm =
        userLocation && Number.isFinite(row.latitude) && Number.isFinite(row.longitude)
          ? Math.round(
              computeHaversineKm(userLocation.lat, userLocation.lng, row.latitude, row.longitude) *
                10,
            ) / 10
          : null;
      return {
        ...row,
        distanceKm,
        isVerificationStale: isOfficialVerificationStale(row.verifiedAt, asOfIso),
      };
    });

  filtered.sort((a, b) => {
    if (userLocation) {
      const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (distA !== distB) return distA - distB;
    }
    return a.id - b.id;
  });

  return filtered;
}

export async function fetchOfficialCareFacilities(
  state: CareOfficialStateFilter,
  options: Omit<CareOfficialFilterOptions, "state"> = {},
): Promise<CareOfficialFacility[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Verified Care database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }

  const includeUnverified = Boolean(options.includeUnverified);

  let query = supabase
    .from("care_facilities")
    .select(
      "id, slug, name, state, district, area, city, address, latitude, longitude, facility_type, ownership_type, contact_phone, emergency_available, official_website, source_name, source_url, verified_at, data_status, is_demo, is_synthetic",
    )
    .eq("is_published", true)
    .eq("is_demo", false)
    .eq("is_synthetic", false)
    .order("id", { ascending: true });

  if (includeUnverified) {
    query = query.in("data_status", ["verified", "unverified"]);
  } else {
    query = query.eq("data_status", "verified");
  }

  if (state !== "all") {
    query = query.eq("state", state);
  }

  const { data, error } = await query;
  if (error) {
    // Graceful empty response if Migration 010 has not yet been applied on remote Supabase
    if (error.code === "42703" || error.message?.toLowerCase().includes("column")) {
      return [];
    }
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      message: "Unable to load official government healthcare facilities right now.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  const rows = (data ?? []) as RawOfficialCareFacilityRow[];
  const mapped: CareOfficialFacility[] = rows
    .filter(
      (r): r is RawOfficialCareFacilityRow & { state: SupportedStateId } =>
        Boolean(r.state) &&
        !r.is_demo &&
        !r.is_synthetic &&
        (r.data_status === "verified" || (includeUnverified && r.data_status === "unverified")),
    )
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      state: r.state,
      district: r.district,
      area: r.area,
      city: r.city,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
      facilityType: r.facility_type,
      ownershipType: r.ownership_type,
      contactPhone: r.contact_phone,
      emergencyAvailable: r.emergency_available,
      officialWebsite: r.official_website,
      sourceName: r.source_name,
      sourceUrl: r.source_url,
      verifiedAt: r.verified_at,
      dataStatus: r.data_status === "verified" ? "verified" : "unverified",
    }));

  return filterAndSortOfficialCareFacilities(mapped, { state, ...options });
}
