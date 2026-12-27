import type { SupportedStateId } from "@/lib/state-theme";

export type ConnectivityStateFilter = SupportedStateId | "all";

export const CONNECTIVITY_OFFICIAL_STATES: readonly {
  id: ConnectivityStateFilter;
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

export interface ConnectivityOfficialSource {
  id: string;
  slug: string;
  name: string;
  directoryKind: "government_regulator" | "public_wifi_framework" | "telecom_operator";
  statesCovered: SupportedStateId[];
  sourceUrl: string;
  sourceType: "government" | "official-provider";
  coverageNotes: string;
  liveCoverageAvailable: boolean;
  pricingAvailable: boolean;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
}
