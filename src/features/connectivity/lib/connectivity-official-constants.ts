import type { SupportedStateId } from "@/lib/state-theme";

export type ConnectivityStateFilter = SupportedStateId | "all";

export type ConnectivityDirectoryKind =
  "government_regulator" | "public_wifi_framework" | "telecom_operator";

export type ConnectivityDirectoryKindFilter = ConnectivityDirectoryKind | "all";

export const CONNECTIVITY_OFFICIAL_STALE_DAYS = 180;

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

export const CONNECTIVITY_DIRECTORY_KINDS: readonly {
  id: ConnectivityDirectoryKindFilter;
  label: string;
}[] = [
  { id: "all", label: "All Directory Types" },
  { id: "government_regulator", label: "Government Regulator" },
  { id: "public_wifi_framework", label: "Public Wi-Fi Framework" },
  { id: "telecom_operator", label: "Official Telecom Operator" },
] as const;

export interface ConnectivityOfficialSource {
  id: string;
  slug: string;
  name: string;
  directoryKind: ConnectivityDirectoryKind;
  statesCovered: SupportedStateId[];
  sourceUrl: string;
  sourceType: "government" | "official-provider";
  coverageNotes: string;
  liveCoverageAvailable: boolean;
  pricingAvailable: boolean;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
  /** True when verifiedAt is missing, invalid, or older than 180 days. */
  isVerificationStale?: boolean;
}

export function isConnectivityVerificationStale(
  verifiedAt: string | null,
  asOfIso: string = new Date().toISOString(),
): boolean {
  if (!verifiedAt) return true;
  const verifiedMs = Date.parse(verifiedAt);
  const asOfMs = Date.parse(asOfIso);
  if (!Number.isFinite(verifiedMs) || !Number.isFinite(asOfMs)) return true;
  const ageDays = (asOfMs - verifiedMs) / 86_400_000;
  return ageDays > CONNECTIVITY_OFFICIAL_STALE_DAYS;
}

export function formatConnectivityVerifiedDate(verifiedAt: string | null): string | null {
  if (!verifiedAt) return null;
  const parsed = Date.parse(verifiedAt);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}
