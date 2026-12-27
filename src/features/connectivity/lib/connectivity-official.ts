import {
  CONNECTIVITY_OFFICIAL_STATES,
  type ConnectivityOfficialSource,
  type ConnectivityStateFilter,
} from "@/features/connectivity/lib/connectivity-official-constants";
import { AppError } from "@/lib/errors";
import type { SupportedStateId } from "@/lib/state-theme";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const VALID_STATES = new Set<ConnectivityStateFilter>(
  CONNECTIVITY_OFFICIAL_STATES.map((s) => s.id),
);

interface RawOfficialConnectivityRow {
  id: string;
  slug: string;
  name: string;
  directory_kind: "government_regulator" | "public_wifi_framework" | "telecom_operator";
  states_covered: SupportedStateId[] | null;
  source_url: string;
  source_type: "government" | "official-provider";
  coverage_notes: string;
  live_coverage_available: boolean;
  pricing_available: boolean;
  verified_at: string | null;
  data_status: string;
}

export function parseConnectivityStateParam(raw: string | null): ConnectivityStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (!VALID_STATES.has(normalized as ConnectivityStateFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "State filter must be one of: all, maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala.",
      status: 400,
      expose: true,
    });
  }
  return normalized as ConnectivityStateFilter;
}

export function filterOfficialConnectivitySources(
  rows: readonly ConnectivityOfficialSource[],
  state: ConnectivityStateFilter,
): ConnectivityOfficialSource[] {
  const verifiedOnly = rows.filter((r) => r.dataStatus === "verified");
  if (state === "all") return verifiedOnly;
  return verifiedOnly.filter((r) => r.statesCovered.includes(state));
}

export async function fetchOfficialConnectivitySources(
  state: ConnectivityStateFilter,
): Promise<ConnectivityOfficialSource[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Connectivity database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }

  const { data, error } = await supabase
    .from("connectivity_official_sources")
    .select(
      "id, slug, name, directory_kind, states_covered, source_url, source_type, coverage_notes, live_coverage_available, pricing_available, verified_at, data_status",
    )
    .eq("is_published", true)
    .eq("data_status", "verified")
    .order("name", { ascending: true });

  if (error) {
    if (
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      error.message?.toLowerCase().includes("could not find the table")
    ) {
      return [];
    }
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      message: "Unable to load official connectivity sources right now.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  const mapped: ConnectivityOfficialSource[] = ((data ?? []) as RawOfficialConnectivityRow[]).map(
    (row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      directoryKind: row.directory_kind,
      statesCovered: row.states_covered ?? [],
      sourceUrl: row.source_url,
      sourceType: row.source_type,
      coverageNotes: row.coverage_notes,
      liveCoverageAvailable: false,
      pricingAvailable: false,
      verifiedAt: row.verified_at,
      dataStatus: row.data_status === "verified" ? "verified" : "unverified",
    }),
  );

  return filterOfficialConnectivitySources(mapped, state);
}
