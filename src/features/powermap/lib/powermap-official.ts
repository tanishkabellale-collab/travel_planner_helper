import {
  POWERMAP_OFFICIAL_STATES,
  type PowerMapOfficialEvNetwork,
  type PowerMapStateFilter,
} from "@/features/powermap/lib/powermap-official-constants";
import { AppError } from "@/lib/errors";
import type { SupportedStateId } from "@/lib/state-theme";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const VALID_STATES = new Set<PowerMapStateFilter>(POWERMAP_OFFICIAL_STATES.map((s) => s.id));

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

export function filterOfficialEvNetworks(
  networks: readonly PowerMapOfficialEvNetwork[],
  state: PowerMapStateFilter,
): PowerMapOfficialEvNetwork[] {
  const verifiedOnly = networks.filter((n) => n.dataStatus === "verified");
  if (state === "all") return verifiedOnly;
  return verifiedOnly.filter((n) => n.statesCovered.includes(state));
}

export async function fetchOfficialEvNetworks(
  state: PowerMapStateFilter,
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

  return filterOfficialEvNetworks(mapped, state);
}
