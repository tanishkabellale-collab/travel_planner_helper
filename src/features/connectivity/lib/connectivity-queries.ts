import {
  computeHaversineMeters,
  filterLocationsInMemory,
} from "@/features/connectivity/lib/connectivity-service";
import {
  isUuid,
  mapLocationRowToDomain,
  mapPlanRowToDomain,
  sanitizePostgrestSearch,
  validateLocationIdentifier,
} from "@/features/connectivity/lib/connectivity-validation";
import type {
  ConnectivityLocation,
  ConnectivityLocationRow,
  ConnectivityPlanRow,
  ConnectivityQueryResult,
  ConnectivitySearchCriteria,
  DemoConnectivityPlan,
  NearbySearchCriteria,
  SpatialQueryEngine,
} from "@/features/connectivity/types";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const LOCATION_SELECT_COLUMNS = [
  "id",
  "slug",
  "name",
  "category",
  "description",
  "address",
  "area",
  "city",
  "latitude",
  "longitude",
  "internet_speed_mbps",
  "upload_speed_mbps",
  "reliability_score",
  "security_level",
  "security_summary",
  "security_recommendation",
  "charging_available",
  "charging_notes",
  "seating_available",
  "seating_notes",
  "wifi_available",
  "esim_available",
  "local_sim_available",
  "offline_friendly",
  "hours",
  "amenities",
  "tags",
  "last_tested_at",
  "verification_status",
  "is_demo",
].join(", ");

const PLAN_SELECT_COLUMNS = [
  "id",
  "slug",
  "provider_name",
  "plan_type",
  "country",
  "data_amount",
  "validity_days",
  "price",
  "currency",
  "purchase_url",
  "description",
  "is_demo",
].join(", ");

interface PostgrestErrorLike {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

function mapSupabaseError(error: PostgrestErrorLike, context: string): AppError {
  const code = error.code ?? "";
  const message = error.message?.toLowerCase() ?? "";

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("could not find the table") ||
    message.includes("relation")
  ) {
    return new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Connectivity database tables are not initialized yet. Apply the Phase 1.3 migrations and seed data in Supabase.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  if (code === "42501" || message.includes("permission denied")) {
    return new AppError({
      code: "FORBIDDEN",
      message: "Access to connectivity records is restricted by database security policy.",
      status: 403,
      expose: true,
      cause: error,
    });
  }

  return new AppError({
    code: "EXTERNAL_SERVICE_ERROR",
    message: `Unable to load ${context} from the database right now. Please try again.`,
    status: 503,
    expose: true,
    cause: error,
  });
}

async function requireSupabaseClient() {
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
  return supabase;
}

export async function fetchConnectivityLocations(
  criteria: ConnectivitySearchCriteria,
  nearby?: NearbySearchCriteria,
): Promise<ConnectivityQueryResult> {
  const supabase = await requireSupabaseClient();

  if (nearby) {
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "get_nearby_connectivity_locations",
      {
        p_lat: nearby.lat,
        p_lng: nearby.lng,
        p_radius_meters: nearby.radiusMeters,
        p_limit: 50,
      },
    );

    if (!rpcError && Array.isArray(rpcData)) {
      const rows = rpcData as ConnectivityLocationRow[];
      const engineRaw = rows[0]?.spatial_engine;
      const spatialEngine: SpatialQueryEngine =
        engineRaw === "postgis" ? "postgis" : "haversine-fallback";
      const mapped = rows.map(mapLocationRowToDomain);
      return {
        locations: filterLocationsInMemory(mapped, criteria),
        spatialEngine,
      };
    }

    const isMissingRpc =
      rpcError?.code === "42883" ||
      rpcError?.code === "PGRST202" ||
      rpcError?.message?.toLowerCase().includes("could not find the function");

    if (rpcError && !isMissingRpc) {
      throw mapSupabaseError(rpcError, "nearby connectivity locations");
    }
  }

  let queryBuilder = supabase
    .from("connectivity_locations")
    .select(LOCATION_SELECT_COLUMNS)
    .eq("is_published", true);

  if (criteria.filter === "wifi") {
    queryBuilder = queryBuilder.eq("wifi_available", true);
  } else if (criteria.filter === "esim") {
    queryBuilder = queryBuilder.eq("esim_available", true);
  } else if (criteria.filter === "local-sim") {
    queryBuilder = queryBuilder.eq("local_sim_available", true);
  } else if (criteria.filter === "offline") {
    queryBuilder = queryBuilder.eq("offline_friendly", true);
  }

  const sanitizedSearch = sanitizePostgrestSearch(criteria.query);
  if (sanitizedSearch) {
    const pattern = `%${sanitizedSearch}%`;
    queryBuilder = queryBuilder.or(
      [
        `name.ilike.${pattern}`,
        `category.ilike.${pattern}`,
        `area.ilike.${pattern}`,
        `city.ilike.${pattern}`,
        `address.ilike.${pattern}`,
        `description.ilike.${pattern}`,
      ].join(","),
    );
  }

  const { data, error } = await queryBuilder
    .order("reliability_score", { ascending: false })
    .limit(50);

  if (error) {
    throw mapSupabaseError(error, "connectivity locations");
  }

  const rows = (data ?? []) as unknown as ConnectivityLocationRow[];
  const mapped = rows.map(mapLocationRowToDomain);

  if (nearby) {
    const withDistances = mapped
      .map((spot) => ({
        ...spot,
        distanceMeters: Math.round(
          computeHaversineMeters(
            nearby.lat,
            nearby.lng,
            spot.coordinates.lat,
            spot.coordinates.lng,
          ),
        ),
      }))
      .filter((spot) => (spot.distanceMeters ?? Number.POSITIVE_INFINITY) <= nearby.radiusMeters)
      .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));

    return {
      locations: withDistances,
      spatialEngine: "client-haversine",
    };
  }

  return {
    locations: mapped,
    spatialEngine: "none",
  };
}

export async function fetchConnectivityLocationById(
  rawIdentifier: string,
): Promise<ConnectivityLocation | null> {
  const identifier = validateLocationIdentifier(rawIdentifier);
  const supabase = await requireSupabaseClient();

  const column = isUuid(identifier) ? "id" : "slug";
  const { data, error } = await supabase
    .from("connectivity_locations")
    .select(LOCATION_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq(column, identifier)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, "connectivity location details");
  }

  if (!data) {
    return null;
  }

  return mapLocationRowToDomain(data as unknown as ConnectivityLocationRow);
}

export async function fetchConnectivityPlans(
  planType?: "esim" | "local_sim",
): Promise<readonly DemoConnectivityPlan[]> {
  const supabase = await requireSupabaseClient();

  let queryBuilder = supabase
    .from("connectivity_plans")
    .select(PLAN_SELECT_COLUMNS)
    .eq("is_published", true);

  if (planType) {
    queryBuilder = queryBuilder.eq("plan_type", planType);
  }

  const { data, error } = await queryBuilder.order("validity_days", { ascending: true }).limit(20);

  if (error) {
    throw mapSupabaseError(error, "connectivity plans");
  }

  const rows = (data ?? []) as unknown as ConnectivityPlanRow[];
  return rows.map(mapPlanRowToDomain);
}
