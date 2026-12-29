import type { SupportedStateId } from "@/lib/state-theme";

export type PowerMapStateFilter = SupportedStateId | "all";

export type PowerMapNetworkKind = "government_portal" | "state_nodal_agency" | "cpo_operator";

export type PowerMapNetworkKindFilter = PowerMapNetworkKind | "all";

export const POWERMAP_OFFICIAL_STALE_DAYS = 180;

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

export const POWERMAP_NETWORK_KINDS: readonly {
  id: PowerMapNetworkKindFilter;
  label: string;
}[] = [
  { id: "all", label: "All Network Types" },
  { id: "government_portal", label: "Government Portal" },
  { id: "state_nodal_agency", label: "State Nodal Agency" },
  { id: "cpo_operator", label: "Official EV Operator" },
] as const;

export interface PowerMapOfficialEvNetwork {
  id: string;
  slug: string;
  name: string;
  networkKind: PowerMapNetworkKind;
  statesCovered: SupportedStateId[];
  sourceUrl: string;
  sourceType: "government" | "official-provider";
  coverageNotes: string;
  liveStatusAvailable: boolean;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
  /** True when verifiedAt is missing, invalid, or older than 180 days. */
  isVerificationStale?: boolean;
}

export function isPowerMapVerificationStale(
  verifiedAt: string | null,
  asOfIso: string = new Date().toISOString(),
): boolean {
  if (!verifiedAt) return true;
  const verifiedMs = Date.parse(verifiedAt);
  const asOfMs = Date.parse(asOfIso);
  if (!Number.isFinite(verifiedMs) || !Number.isFinite(asOfMs)) return true;
  const ageDays = (asOfMs - verifiedMs) / 86_400_000;
  return ageDays > POWERMAP_OFFICIAL_STALE_DAYS;
}

export function formatPowerMapVerifiedDate(verifiedAt: string | null): string | null {
  if (!verifiedAt) return null;
  const parsed = Date.parse(verifiedAt);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}
