import type { SupportedStateId } from "@/lib/state-theme";

export type PowerMapStateFilter = SupportedStateId | "all";

export const POWERMAP_OFFICIAL_STATES: readonly {
  id: PowerMapStateFilter;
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

export interface PowerMapOfficialEvNetwork {
  id: string;
  slug: string;
  name: string;
  networkKind: "government_portal" | "state_nodal_agency" | "cpo_operator";
  statesCovered: SupportedStateId[];
  sourceUrl: string;
  sourceType: "government" | "official-provider";
  coverageNotes: string;
  liveStatusAvailable: boolean;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
}
