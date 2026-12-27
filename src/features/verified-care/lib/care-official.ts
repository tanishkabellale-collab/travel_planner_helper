import { AppError } from "@/lib/errors";
import type { SupportedStateId } from "@/lib/state-theme";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CareOfficialStateFilter = SupportedStateId | "all";

export const CARE_OFFICIAL_STATES: readonly {
  id: CareOfficialStateFilter;
  label: string;
}[] = [
  { id: "all", label: "All States" },
  { id: "maharashtra", label: "Maharashtra" },
  { id: "assam", label: "Assam" },
  { id: "uttar-pradesh", label: "Uttar Pradesh" },
  { id: "rajasthan", label: "Rajasthan" },
  { id: "himachal-pradesh", label: "Himachal Pradesh" },
  { id: "kerala", label: "Kerala" },
] as const;

const VALID_CARE_STATE_IDS = new Set<CareOfficialStateFilter>(
  CARE_OFFICIAL_STATES.map((s) => s.id),
);

export interface CareOfficialFacility {
  id: number;
  slug: string;
  name: string;
  state: SupportedStateId;
  district: string | null;
  area: string;
  city: string;
  address: string | null;
  latitude: number;
  longitude: number;
  facilityType: string | null;
  ownershipType: string | null;
  contactPhone: string | null;
  emergencyAvailable: boolean | null;
  officialWebsite: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
}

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

export function filterOfficialCareFacilities(
  rows: readonly CareOfficialFacility[],
  state: CareOfficialStateFilter,
): CareOfficialFacility[] {
  if (state === "all") return [...rows];
  return rows.filter((row) => row.state === state);
}

export async function fetchOfficialCareFacilities(
  state: CareOfficialStateFilter,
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

  let query = supabase
    .from("care_facilities")
    .select(
      "id, slug, name, state, district, area, city, address, latitude, longitude, facility_type, ownership_type, contact_phone, emergency_available, official_website, source_name, source_url, verified_at, data_status, is_demo, is_synthetic",
    )
    .eq("is_published", true)
    .eq("is_demo", false)
    .eq("is_synthetic", false)
    .eq("data_status", "verified")
    .order("id", { ascending: true });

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
  return rows
    .filter(
      (r): r is RawOfficialCareFacilityRow & { state: SupportedStateId } =>
        Boolean(r.state) && !r.is_demo && !r.is_synthetic && r.data_status === "verified",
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
      dataStatus: "verified",
    }));
}
