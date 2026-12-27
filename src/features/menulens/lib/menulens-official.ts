import {
  filterVerifiedMenuLensSources,
  MENULENS_OFFICIAL_STATES,
  type MenuLensOfficialSource,
  type MenuLensStateFilter,
  type MenuLensStateSlug,
} from "@/features/menulens/lib/menulens-official-constants";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const VALID_STATES = new Set<MenuLensStateFilter>(MENULENS_OFFICIAL_STATES.map((s) => s.id));

export function parseMenuLensStateParam(raw: string | null | undefined): MenuLensStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() || "all";
  if (!VALID_STATES.has(normalized as MenuLensStateFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message:
        "State filter must be one of: all, maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala.",
      status: 400,
      expose: true,
    });
  }
  return normalized as MenuLensStateFilter;
}

interface RawMenuLensOfficialRow {
  id: number;
  slug: string;
  name: string;
  directory_kind: "food_safety_regulator" | "national_tourism_portal" | "state_cuisine_portal";
  states_covered: MenuLensStateSlug[] | null;
  source_url: string;
  source_type: "government" | "state-tourism";
  source_specificity: "cuisine_page" | "root_portal";
  cuisine_notes: string;
  traditional_dishes: string[] | null;
  verified_at: string | null;
  data_status: string;
}

function mapRow(row: RawMenuLensOfficialRow): MenuLensOfficialSource {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    directoryKind: row.directory_kind,
    statesCovered: Array.isArray(row.states_covered) ? row.states_covered : [],
    sourceUrl: row.source_url,
    sourceType: row.source_type,
    sourceSpecificity: row.source_specificity,
    cuisineNotes: row.cuisine_notes,
    traditionalDishes: Array.isArray(row.traditional_dishes) ? row.traditional_dishes : [],
    isRestaurantMenu: false,
    menuPricesAvailable: false,
    allergenCertificationAvailable: false,
    nutritionDataAvailable: false,
    verifiedAt: row.verified_at,
    dataStatus: row.data_status === "verified" ? "verified" : "unverified",
  };
}

export async function fetchOfficialMenuLensSources(
  state: MenuLensStateFilter = "all",
): Promise<MenuLensOfficialSource[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Menu Lens database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }

  const { data, error } = await supabase
    .from("menulens_official_sources")
    .select(
      "id, slug, name, directory_kind, states_covered, source_url, source_type, source_specificity, cuisine_notes, traditional_dishes, verified_at, data_status",
    )
    .eq("is_published", true)
    .eq("data_status", "verified")
    .order("directory_kind", { ascending: true })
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
      message: "Unable to load official cuisine sources right now.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  const mapped = ((data ?? []) as RawMenuLensOfficialRow[]).map(mapRow);
  return filterVerifiedMenuLensSources(mapped, state);
}
