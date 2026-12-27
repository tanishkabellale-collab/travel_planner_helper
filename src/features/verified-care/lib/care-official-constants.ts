import type { SupportedStateId } from "@/lib/state-theme";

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
