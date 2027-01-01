import {
  computeHaversineMeters,
  filterPowerMapInMemory,
} from "@/features/powermap/lib/powermap-service";
import {
  isUuid,
  mapCountryPlugGuideRowToDomain,
  mapPowerMapLocationRowToDomain,
  mapPowerMapReportRowToDomain,
  sanitizePostgrestSearch,
  validatePowerMapIdentifier,
} from "@/features/powermap/lib/powermap-validation";
import type {
  ChargingStatus,
  CountryPlugGuide,
  CountryPlugGuideRow,
  PowerMapFilterCriteria,
  PowerMapLocation,
  PowerMapLocationRow,
  PowerMapNearbyCriteria,
  PowerMapQueryResult,
  PowerMapReport,
  PowerMapReportRow,
  SpatialQueryEngine,
} from "@/features/powermap/types";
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
  "socket_types",
  "usb_a_available",
  "usb_c_available",
  "fast_charging_available",
  "access_type",
  "access_restrictions",
  "operating_hours",
  "reported_status",
  "last_reported_at",
  "verification_status",
  "is_demo",
  "state",
  "district",
  "source_name",
  "source_url",
  "source_type",
  "verified_at",
  "data_status",
].join(", ");

const REPORT_SELECT_COLUMNS = [
  "id",
  "location_id",
  "reporter_label",
  "status",
  "note",
  "ports_working_count",
  "verification_status",
  "is_demo",
  "reported_at",
].join(", ");

const PLUG_GUIDE_SELECT_COLUMNS = [
  "id",
  "country_code",
  "country_name",
  "plug_types",
  "voltage",
  "frequency",
  "adapter_needed_from_india",
  "adapter_notes",
  "is_demo",
].join(", ");

interface PostgrestErrorLike {
  code?: string;
  message?: string;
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
        "PowerMap database tables are not initialized yet. Apply Migration 004 and seed_powermap.sql in Supabase.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  if (code === "42501" || message.includes("permission denied")) {
    return new AppError({
      code: "FORBIDDEN",
      message: "Access to PowerMap records is restricted by database security policy.",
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
        "PowerMap database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }
  return supabase;
}

export async function fetchPowerMapLocations(
  criteria: PowerMapFilterCriteria,
  nearby?: PowerMapNearbyCriteria,
): Promise<PowerMapQueryResult> {
  const supabase = await requireSupabaseClient();

  if (nearby) {
    const { data: rpcData, error: rpcError } = await supabase.rpc("get_nearby_powermap_locations", {
      p_lat: nearby.lat,
      p_lng: nearby.lng,
      p_radius_meters: nearby.radiusMeters,
      p_limit: 50,
    });

    if (!rpcError && Array.isArray(rpcData)) {
      const rows = rpcData as PowerMapLocationRow[];
      const engineRaw = rows[0]?.spatial_engine;
      const spatialEngine: SpatialQueryEngine =
        engineRaw === "postgis" ? "postgis" : "haversine-fallback";
      const mapped = rows.map(mapPowerMapLocationRowToDomain);
      return {
        locations: filterPowerMapInMemory(mapped, criteria),
        spatialEngine,
      };
    }

    const isMissingRpc =
      rpcError?.code === "42883" ||
      rpcError?.code === "PGRST202" ||
      rpcError?.message?.toLowerCase().includes("could not find the function");

    if (rpcError && !isMissingRpc) {
      throw mapSupabaseError(rpcError, "nearby PowerMap locations");
    }
  }

  let queryBuilder = supabase
    .from("powermap_locations")
    .select(LOCATION_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq("power_kind", "device_outlet");

  if (criteria.dataset === "verified") {
    queryBuilder = queryBuilder.eq("is_demo", false).eq("data_status", "verified");
  } else if (criteria.dataset === "demo") {
    queryBuilder = queryBuilder.eq("is_demo", true);
  }

  if (criteria.state && criteria.state !== "all") {
    queryBuilder = queryBuilder.eq("state", criteria.state);
  }

  if (criteria.port === "usb-c") {
    queryBuilder = queryBuilder.eq("usb_c_available", true);
  } else if (criteria.port === "usb-a") {
    queryBuilder = queryBuilder.eq("usb_a_available", true);
  } else if (criteria.port === "fast-charge") {
    queryBuilder = queryBuilder.eq("fast_charging_available", true);
  } else if (criteria.port === "ac-socket") {
    queryBuilder = queryBuilder.not("socket_types", "eq", "{}");
  }

  if (criteria.access !== "all") {
    queryBuilder = queryBuilder.eq("access_type", criteria.access);
  }

  if (criteria.status !== "all") {
    queryBuilder = queryBuilder.eq("reported_status", criteria.status);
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
    .order("last_reported_at", { ascending: false, nullsFirst: false })
    .limit(50);

  if (error) {
    throw mapSupabaseError(error, "PowerMap locations");
  }

  const rows = (data ?? []) as unknown as PowerMapLocationRow[];
  const mapped = rows.map(mapPowerMapLocationRowToDomain);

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

export async function fetchPowerMapLocationById(
  rawIdentifier: string,
): Promise<PowerMapLocation | null> {
  const identifier = validatePowerMapIdentifier(rawIdentifier);
  const supabase = await requireSupabaseClient();

  const column = isUuid(identifier) ? "id" : "slug";
  const { data, error } = await supabase
    .from("powermap_locations")
    .select(LOCATION_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq(column, identifier)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, "PowerMap location details");
  }

  if (!data) {
    return null;
  }

  return mapPowerMapLocationRowToDomain(data as unknown as PowerMapLocationRow);
}

export async function fetchPowerMapReports(locationId: string): Promise<readonly PowerMapReport[]> {
  const supabase = await requireSupabaseClient();

  const { data, error } = await supabase
    .from("powermap_reports")
    .select(REPORT_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq("location_id", locationId)
    .order("reported_at", { ascending: false })
    .limit(15);

  if (error) {
    throw mapSupabaseError(error, "PowerMap community reports");
  }

  const rows = (data ?? []) as unknown as PowerMapReportRow[];
  return rows.map(mapPowerMapReportRowToDomain);
}

export async function fetchCountryPlugGuides(): Promise<readonly CountryPlugGuide[]> {
  const supabase = await requireSupabaseClient();

  const { data, error } = await supabase
    .from("country_plug_guides")
    .select(PLUG_GUIDE_SELECT_COLUMNS)
    .eq("is_published", true)
    .order("country_name", { ascending: true })
    .limit(50);

  if (error) {
    throw mapSupabaseError(error, "country plug guides");
  }

  const rows = (data ?? []) as unknown as CountryPlugGuideRow[];
  return rows.map(mapCountryPlugGuideRowToDomain);
}

export async function submitPowerMapReport(
  rawIdentifier: string,
  input: { status: ChargingStatus; note: string; portsWorkingCount: number | null },
): Promise<PowerMapReport> {
  const supabase = await requireSupabaseClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser();

  if (userErr || !userData.user) {
    throw new AppError({
      code: "UNAUTHORIZED",
      message: "Sign in to submit a charging status report.",
      status: 401,
      expose: true,
    });
  }

  const location = await fetchPowerMapLocationById(rawIdentifier);
  if (!location) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Charging location not found.",
      status: 404,
      expose: true,
    });
  }

  const reporterLabel = userData.user.email?.split("@")[0] || "Traveler";

  const { data, error } = await supabase
    .from("powermap_reports")
    .insert({
      location_id: location.id,
      user_id: userData.user.id,
      reporter_label: reporterLabel,
      status: input.status,
      note: input.note,
      ports_working_count: input.portsWorkingCount,
      verification_status: "community_reported",
      is_demo: false,
      is_published: true,
    })
    .select(REPORT_SELECT_COLUMNS)
    .single();

  if (error) {
    throw mapSupabaseError(error, "submit PowerMap report");
  }

  return mapPowerMapReportRowToDomain(data as unknown as PowerMapReportRow);
}
