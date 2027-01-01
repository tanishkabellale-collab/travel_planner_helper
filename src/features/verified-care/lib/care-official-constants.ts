import type { SupportedStateId } from "@/lib/state-theme";

export type CareOfficialStateFilter = SupportedStateId | "all";

export type CareOfficialFacilityTypeFilter =
  "all" | "aiims" | "medical_college_hospital" | "specialty_hospital" | "district_hospital";

export const CARE_OFFICIAL_STALE_DAYS = 180;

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

export const CARE_OFFICIAL_FACILITY_TYPES: readonly {
  id: CareOfficialFacilityTypeFilter;
  label: string;
}[] = [
  { id: "all", label: "All Facility Types" },
  { id: "aiims", label: "AIIMS" },
  { id: "medical_college_hospital", label: "Govt. Medical College & Hospital" },
  { id: "specialty_hospital", label: "Specialty Govt. Hospital" },
  { id: "district_hospital", label: "District / Regional Hospital" },
] as const;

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
  /** Computed only when user explicitly shares or selects a location (never defaulted silently). */
  distanceKm?: number | null;
  /** True when verifiedAt is missing, invalid, or older than CARE_OFFICIAL_STALE_DAYS. */
  isVerificationStale?: boolean;
}

export function isOfficialVerificationStale(
  verifiedAt: string | null,
  asOfIso: string = new Date().toISOString(),
): boolean {
  if (!verifiedAt) return true;
  const verifiedMs = Date.parse(verifiedAt);
  const asOfMs = Date.parse(asOfIso);
  if (!Number.isFinite(verifiedMs) || !Number.isFinite(asOfMs)) return true;
  const ageDays = (asOfMs - verifiedMs) / 86_400_000;
  return ageDays > CARE_OFFICIAL_STALE_DAYS;
}

export function formatOfficialVerifiedDate(verifiedAt: string | null): string | null {
  if (!verifiedAt) return null;
  const parsed = Date.parse(verifiedAt);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}

/**
 * Updates only Demo Simulator query parameters while preserving official-panel
 * parameters (`state`, `facilityType`, `officialQ`, `includeUnverified`) and
 * any unrelated URL parameters.
 */
export function buildCareDemoSearchParams(
  current: URLSearchParams,
  state: {
    query: string;
    specialtySlug: string;
    areaId: string;
    usingCustomGeo: boolean;
    coords: { lat: number; lng: number };
    radius: string;
    budgetInput: string;
    includeUnknownFees: boolean;
    dayOffset: string;
    timeSlot: string;
    verificationFilter: string;
  },
): URLSearchParams {
  const params = new URLSearchParams(current.toString());
  const setOrDelete = (key: string, value: string | null) => {
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
  };

  setOrDelete("q", state.query.trim() || null);
  setOrDelete("specialty", state.specialtySlug !== "all" ? state.specialtySlug : null);
  setOrDelete("area", state.areaId !== "pune-center" ? state.areaId : null);
  if (state.usingCustomGeo) {
    params.set("lat", state.coords.lat.toFixed(4));
    params.set("lng", state.coords.lng.toFixed(4));
  } else {
    params.delete("lat");
    params.delete("lng");
  }
  setOrDelete("radius", state.radius !== "10" ? state.radius : null);
  setOrDelete("maxBudget", state.budgetInput.trim() || null);
  setOrDelete(
    "includeUnknownFees",
    state.includeUnknownFees && state.budgetInput.trim() ? "1" : null,
  );
  setOrDelete("day", state.dayOffset !== "any" ? state.dayOffset : null);
  setOrDelete("time", state.timeSlot !== "any" ? state.timeSlot : null);
  setOrDelete("verification", state.verificationFilter !== "all" ? state.verificationFilter : null);

  return params;
}
