import {
  isPowerMapVerificationStale,
  POWERMAP_NETWORK_KINDS,
  POWERMAP_OFFICIAL_STATES,
  type PowerMapNetworkKindFilter,
  type PowerMapOfficialEvNetwork,
  type PowerMapStateFilter,
} from "@/features/powermap/lib/powermap-official-constants";
import { AppError } from "@/lib/errors";
import type { SupportedStateId } from "@/lib/state-theme";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export {
  formatPowerMapVerifiedDate,
  isPowerMapVerificationStale,
  POWERMAP_NETWORK_KINDS,
  POWERMAP_OFFICIAL_STALE_DAYS,
  POWERMAP_OFFICIAL_STATES,
  type PowerMapNetworkKind,
  type PowerMapNetworkKindFilter,
  type PowerMapOfficialEvNetwork,
  type PowerMapStateFilter,
} from "@/features/powermap/lib/powermap-official-constants";

const VALID_STATES = new Set<PowerMapStateFilter>(POWERMAP_OFFICIAL_STATES.map((s) => s.id));
const VALID_NETWORK_KINDS = new Set<PowerMapNetworkKindFilter>(
  POWERMAP_NETWORK_KINDS.map((k) => k.id),
);

interface RawEvNetworkRow {
  id: string;
  slug: string;
  name: string;
  network_kind: "government_portal" | "state_nodal_agency" | "cpo_operator";
  states_covered: SupportedStateId[] | null;
  source_url: string;
  source_type: "government" | "official-provider";
  coverage_notes: string;
  live_status_available: boolean;
  verified_at: string | null;
  data_status: string;
}

export function parsePowerMapStateParam(raw: string | null): PowerMapStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (!VALID_STATES.has(normalized as PowerMapStateFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "State filter must be one of: all, maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala.",
      status: 400,
      expose: true,
    });
  }
  return normalized as PowerMapStateFilter;
}

export function parsePowerMapNetworkKindParam(raw: string | null): PowerMapNetworkKindFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (!VALID_NETWORK_KINDS.has(normalized as PowerMapNetworkKindFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "Network kind must be one of: all, government_portal, state_nodal_agency, cpo_operator.",
      status: 400,
      expose: true,
    });
  }
  return normalized as PowerMapNetworkKindFilter;
}

export function filterOfficialEvNetworks(
  networks: readonly PowerMapOfficialEvNetwork[],
  state: PowerMapStateFilter,
  networkKind: PowerMapNetworkKindFilter = "all",
  asOfIso: string = new Date().toISOString(),
): PowerMapOfficialEvNetwork[] {
  return networks
    .filter((n) => {
      if (n.dataStatus !== "verified") return false;
      if (state !== "all" && !n.statesCovered.includes(state)) return false;
      if (networkKind !== "all" && n.networkKind !== networkKind) return false;
      return true;
    })
    .map((n) => ({
      ...n,
      liveStatusAvailable: false,
      isVerificationStale: isPowerMapVerificationStale(n.verifiedAt, asOfIso),
    }));
}

export async function fetchOfficialEvNetworks(
  state: PowerMapStateFilter,
  networkKind: PowerMapNetworkKindFilter = "all",
): Promise<PowerMapOfficialEvNetwork[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "PowerMap database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }

  const { data, error } = await supabase
    .from("powermap_official_ev_networks")
    .select(
      "id, slug, name, network_kind, states_covered, source_url, source_type, coverage_notes, live_status_available, verified_at, data_status",
    )
    .eq("is_published", true)
    .eq("data_status", "verified")
    .order("name", { ascending: true });

  if (error) {
    // Graceful empty fallback before Migration 011 is applied on remote Supabase
    if (
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      error.message?.toLowerCase().includes("could not find the table")
    ) {
      return [];
    }
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      message: "Unable to load official EV charging networks right now.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  const mapped: PowerMapOfficialEvNetwork[] = ((data ?? []) as RawEvNetworkRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    networkKind: row.network_kind,
    statesCovered: row.states_covered ?? [],
    sourceUrl: row.source_url,
    sourceType: row.source_type,
    coverageNotes: row.coverage_notes,
    liveStatusAvailable: false,
    verifiedAt: row.verified_at,
    dataStatus: row.data_status === "verified" ? "verified" : "unverified",
  }));

  return filterOfficialEvNetworks(mapped, state, networkKind);
}
