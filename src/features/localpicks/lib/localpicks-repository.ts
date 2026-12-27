import type { User } from "@supabase/supabase-js";
import {
  LOCALPICKS_AREA_PRESETS,
  LOCALPICKS_CROWD_TTL_DAYS,
} from "@/features/localpicks/lib/localpicks-constants";
import {
  rankLocalPickExperiences,
  scoreAndProjectExperience,
} from "@/features/localpicks/lib/localpicks-scoring";
import {
  parseLocalPickSearchParams,
  validateLocalPickIdentifier,
} from "@/features/localpicks/lib/localpicks-validation";
import type {
  LocalPickCatalogData,
  LocalPickCatalogResponse,
  LocalPickCategory,
  LocalPickCategoryRow,
  LocalPickCrowdInput,
  LocalPickCrowdObservation,
  LocalPickCrowdObservationRow,
  LocalPickDetailResponse,
  LocalPickExperienceInput,
  LocalPickExperienceRow,
  LocalPickExperienceTagRow,
  LocalPickHost,
  LocalPickHostRow,
  LocalPickHostSubmissionInput,
  LocalPickHostSubmissionRecord,
  LocalPickHostSubmissionRow,
  LocalPickHostVerification,
  LocalPickHostVerificationRow,
  LocalPickNearbyRpcRow,
  LocalPickPreferencesInput,
  LocalPickPreferencesRecord,
  LocalPickReview,
  LocalPickReviewInput,
  LocalPickReviewRow,
  LocalPickSavedExperienceItem,
  LocalPickSavedExperienceRow,
  LocalPickSearchFilters,
  LocalPickSpatialEngine,
  LocalPickSubmissionReviewInput,
  LocalPickTag,
  LocalPickTagRow,
  LocalPickUserPreferencesRow,
} from "@/features/localpicks/types";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MS_PER_DAY = 86_400_000;
const CROWD_BACKDATE_LIMIT_MS = MS_PER_DAY;
const CROWD_FUTURE_SKEW_LIMIT_MS = 5 * 60 * 1000;

export interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

export interface SupabaseAuthLike {
  getUser(): Promise<{
    data: { user: User | null };
    error: { name?: string; message?: string } | null;
  }>;
}

export interface SupabaseQueryResult {
  data: unknown;
  error: PostgrestErrorLike | null;
}

export interface SupabaseFilterBuilderLike extends PromiseLike<SupabaseQueryResult> {
  select(columns?: string): SupabaseFilterBuilderLike;
  eq(column: string, value: unknown): SupabaseFilterBuilderLike;
  order(column: string, options?: { ascending?: boolean }): SupabaseFilterBuilderLike;
  single(): Promise<SupabaseQueryResult>;
  maybeSingle(): Promise<SupabaseQueryResult>;
}

export interface SupabaseQueryBuilderLike {
  select(columns?: string): SupabaseFilterBuilderLike;
  insert(values: Record<string, unknown>): SupabaseFilterBuilderLike;
  update(values: Record<string, unknown>): SupabaseFilterBuilderLike;
  upsert(
    values: Record<string, unknown>,
    options?: { onConflict?: string },
  ): SupabaseFilterBuilderLike;
  delete(): SupabaseFilterBuilderLike;
}

/**
 * Minimal structural interface satisfied by `@supabase/supabase-js` SupabaseClient
 * and lightweight test doubles for deterministic repository testing.
 */
export interface SupabaseClientLike {
  auth: SupabaseAuthLike;
  from(table: string): SupabaseQueryBuilderLike;
  rpc(
    fn: string,
    params?: Record<string, unknown>,
  ): Promise<{ data: unknown; error: PostgrestErrorLike | null }>;
}

export interface LocalPicksRepositoryDeps {
  client?: SupabaseClientLike | null;
  now?: () => Date;
}

export function mapLocalPicksSupabaseError(error: PostgrestErrorLike, context: string): AppError {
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
        "Local Picks database tables are not initialized yet. Apply Migration 007 and seed_localpicks.sql in Supabase.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  if (code === "23505" || message.includes("duplicate key")) {
    return new AppError({
      code: "CONFLICT",
      message: `Duplicate record while attempting to ${context}.`,
      status: 409,
      expose: true,
      cause: error,
    });
  }

  if (code === "23503") {
    return new AppError({
      code: "BAD_REQUEST",
      message: `Referenced record was not found for ${context}.`,
      status: 400,
      expose: true,
      cause: error,
    });
  }

  if (
    code === "42501" ||
    message.includes("permission denied") ||
    message.includes("row-level security")
  ) {
    return new AppError({
      code: "FORBIDDEN",
      message: "Access to Local Picks records is restricted by database security policy.",
      status: 403,
      expose: true,
      cause: error,
    });
  }

  return new AppError({
    code: "EXTERNAL_SERVICE_ERROR",
    message: `Unable to ${context} right now. Please try again.`,
    status: 503,
    expose: true,
    cause: error,
  });
}

async function resolveClient(deps?: LocalPicksRepositoryDeps): Promise<SupabaseClientLike> {
  const client =
    deps && "client" in deps
      ? deps.client
      : ((await createSupabaseServerClient()) as unknown as SupabaseClientLike | null);

  if (!client) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Local Picks database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }
  return client;
}

async function requireAuthenticatedUser(
  client: SupabaseClientLike,
  actionDescription: string,
): Promise<User> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    const isExpired =
      Boolean(error) &&
      error?.name !== "AuthSessionMissingError" &&
      error?.message !== "Auth session missing!";
    throw new AppError({
      code: "UNAUTHORIZED",
      message: isExpired
        ? "Your session has expired. Please sign in again."
        : `Sign in to ${actionDescription}.`,
      status: 401,
      expose: true,
    });
  }
  return data.user;
}

function isAdminUser(user: User): boolean {
  const appRole = user.app_metadata?.role;
  return appRole === "admin";
}

function requireAdminUser(user: User): void {
  if (!isAdminUser(user)) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Administrative role is required for this operation.",
      status: 403,
      expose: true,
    });
  }
}

export function hydrateLocalPickCatalog(params: {
  hosts: readonly LocalPickHostRow[];
  verifications: readonly LocalPickHostVerificationRow[];
  categories: readonly LocalPickCategoryRow[];
  tags: readonly LocalPickTagRow[];
  experiences: readonly LocalPickExperienceRow[];
  experienceTags: readonly LocalPickExperienceTagRow[];
  reviews: readonly LocalPickReviewRow[];
  crowdObservations: readonly LocalPickCrowdObservationRow[];
  nearbyDistances?: ReadonlyMap<number, number | null>;
  spatialEngine?: LocalPickSpatialEngine;
}): LocalPickCatalogData {
  const hostsMap = new Map<number, LocalPickHost>();
  for (const row of params.hosts) {
    hostsMap.set(row.id, {
      id: row.id,
      slug: row.slug,
      displayName: row.display_name,
      bio: row.bio,
      homeArea: row.home_area,
      isSynthetic: row.is_synthetic,
      isDemo: row.is_demo,
      isPublished: row.is_published,
    });
  }

  const verificationsMap = new Map<number, LocalPickHostVerification>();
  for (const row of params.verifications) {
    verificationsMap.set(row.host_id, {
      hostId: row.host_id,
      evidenceType: row.evidence_type,
      status: row.status,
      verifiedAt: row.verified_at,
      expiresAt: row.expires_at,
      reviewerLabel: row.reviewer_label,
      isSynthetic: row.is_synthetic,
      isDemo: row.is_demo,
      isPublished: row.is_published,
    });
  }

  const categoriesMap = new Map<number, LocalPickCategory>();
  const categories: LocalPickCategory[] = params.categories.map((row) => {
    const mapped: LocalPickCategory = { id: row.id, slug: row.slug, name: row.name };
    categoriesMap.set(row.id, mapped);
    return mapped;
  });

  const tagsMap = new Map<number, LocalPickTag>();
  const tags: LocalPickTag[] = params.tags.map((row) => {
    const mapped: LocalPickTag = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      isCultural: row.is_cultural,
    };
    tagsMap.set(row.id, mapped);
    return mapped;
  });

  const tagsByExperience = new Map<number, LocalPickTag[]>();
  for (const link of params.experienceTags) {
    const tag = tagsMap.get(link.tag_id);
    if (!tag) continue;
    const list = tagsByExperience.get(link.experience_id) ?? [];
    list.push(tag);
    tagsByExperience.set(link.experience_id, list);
  }

  const reviewsByExperience = new Map<number, LocalPickReview[]>();
  for (const row of params.reviews) {
    const list = reviewsByExperience.get(row.experience_id) ?? [];
    list.push({
      id: row.id,
      experienceId: row.experience_id,
      reviewerType: row.reviewer_type,
      reviewerTypeVerified: row.reviewer_type_verified,
      rating: row.rating,
      comment: row.comment,
      isSynthetic: row.is_synthetic,
      isDemo: row.is_demo,
      isPublished: row.is_published,
      createdAt: row.created_at,
    });
    reviewsByExperience.set(row.experience_id, list);
  }

  const crowdByExperience = new Map<number, LocalPickCrowdObservation[]>();
  for (const row of params.crowdObservations) {
    const list = crowdByExperience.get(row.experience_id) ?? [];
    list.push({
      id: row.id,
      experienceId: row.experience_id,
      level: row.level,
      observedAt: row.observed_at,
      expiresAt: row.expires_at,
      isSynthetic: row.is_synthetic,
      isDemo: row.is_demo,
      isPublished: row.is_published,
    });
    crowdByExperience.set(row.experience_id, list);
  }

  const experiences: LocalPickExperienceInput[] = [];
  const areaSet = new Set<string>(LOCALPICKS_AREA_PRESETS.map((a) => a.area));

  for (const row of params.experiences) {
    const host = hostsMap.get(row.host_id);
    const category = categoriesMap.get(row.category_id);
    if (!host || !category) continue;

    areaSet.add(row.area);
    const isSensitive = Boolean(row.sensitive);
    const rpcDistance = isSensitive ? null : (params.nearbyDistances?.get(row.id) ?? null);

    experiences.push({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      host,
      verification: verificationsMap.get(row.host_id) ?? null,
      category,
      tags: tagsByExperience.get(row.id) ?? [],
      area: row.area,
      city: row.city,
      state: row.state ?? null,
      district: row.district ?? null,
      address: row.address ?? null,
      sensitive: isSensitive,
      // Enforce sensitive coordinate redaction right at hydration boundary.
      publicLatitude: isSensitive ? null : row.public_latitude,
      publicLongitude: isSensitive ? null : row.public_longitude,
      areaCentroidLatitude: row.area_centroid_latitude,
      areaCentroidLongitude: row.area_centroid_longitude,
      costInr:
        row.cost_inr === null || row.cost_inr === undefined
          ? null
          : typeof row.cost_inr === "number"
            ? row.cost_inr
            : Number(row.cost_inr),
      costIncludes: row.cost_includes,
      durationMin: row.duration_min ?? null,
      status: row.status,
      capacity: row.capacity,
      offPeak: row.off_peak,
      publicMeeting: row.public_meeting,
      officialWebsite: row.official_website ?? null,
      openingHours: row.opening_hours ?? null,
      imageUrl: row.image_url ?? null,
      sourceName: row.source_name ?? null,
      sourceUrl: row.source_url ?? null,
      sourceType: row.source_type ?? null,
      verifiedAt: row.verified_at ?? null,
      dataStatus: row.data_status ?? (row.is_demo || row.is_synthetic ? "demo" : "unverified"),
      reviews: reviewsByExperience.get(row.id) ?? [],
      crowdObservations: crowdByExperience.get(row.id) ?? [],
      precomputedDistanceMeters: rpcDistance,
      isSynthetic: row.is_synthetic,
      isDemo: row.is_demo,
      isPublished: row.is_published,
    });
  }

  return {
    experiences,
    categories,
    tags,
    areas: Array.from(areaSet),
    spatialEngine: params.spatialEngine ?? "client_haversine",
  };
}

export async function getLocalPickCatalog(
  spatialOptions?: { lat: number; lng: number; radiusMeters: number | null },
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickCatalogData> {
  const client = await resolveClient(deps);

  const fetchExperiencesWithOptionalProvenance = async () => {
    const withState = await client
      .from("localpicks_experiences")
      .select(
        "id, slug, title, description, host_id, category_id, state, district, area, city, address, sensitive, public_latitude, public_longitude, area_centroid_latitude, area_centroid_longitude, cost_inr, cost_includes, duration_min, status, capacity, off_peak, public_meeting, official_website, opening_hours, image_url, source_name, source_url, source_type, verified_at, data_status, is_synthetic, is_demo, is_published",
      )
      .eq("is_published", true)
      .eq("status", "approved")
      .order("id", { ascending: true });

    if (
      !withState.error ||
      (withState.error.code !== "42703" &&
        !withState.error.message?.toLowerCase().includes("column"))
    ) {
      return withState;
    }

    // Graceful compatibility before Migration 009 (state column) is applied.
    const extended = await client
      .from("localpicks_experiences")
      .select(
        "id, slug, title, description, host_id, category_id, area, city, district, address, sensitive, public_latitude, public_longitude, area_centroid_latitude, area_centroid_longitude, cost_inr, cost_includes, duration_min, status, capacity, off_peak, public_meeting, official_website, opening_hours, image_url, source_name, source_url, source_type, verified_at, data_status, is_synthetic, is_demo, is_published",
      )
      .eq("is_published", true)
      .eq("status", "approved")
      .order("id", { ascending: true });

    // Graceful compatibility before Migration 008 is manually applied on remote Supabase.
    if (
      extended.error &&
      (extended.error.code === "42703" || extended.error.message?.toLowerCase().includes("column"))
    ) {
      return client
        .from("localpicks_experiences")
        .select(
          "id, slug, title, description, host_id, category_id, area, city, sensitive, public_latitude, public_longitude, area_centroid_latitude, area_centroid_longitude, cost_inr, cost_includes, duration_min, status, capacity, off_peak, public_meeting, is_synthetic, is_demo, is_published",
        )
        .eq("is_published", true)
        .eq("status", "approved")
        .order("id", { ascending: true });
    }
    return extended;
  };

  const [
    hostsRes,
    verificationsRes,
    categoriesRes,
    tagsRes,
    experiencesRes,
    expTagsRes,
    reviewsRes,
    crowdRes,
  ] = await Promise.all([
    client
      .from("localpicks_hosts")
      .select("id, slug, display_name, bio, home_area, is_synthetic, is_demo, is_published")
      .eq("is_published", true),
    client
      .from("localpicks_host_verifications")
      .select(
        "host_id, evidence_type, status, verified_at, expires_at, reviewer_label, is_synthetic, is_demo, is_published",
      )
      .eq("is_published", true)
      .eq("status", "approved"),
    client
      .from("localpicks_categories")
      .select("id, slug, name")
      .eq("is_published", true)
      .order("id", { ascending: true }),
    client
      .from("localpicks_tags")
      .select("id, slug, name, is_cultural")
      .eq("is_published", true)
      .order("id", { ascending: true }),
    fetchExperiencesWithOptionalProvenance(),
    client
      .from("localpicks_experience_tags")
      .select("experience_id, tag_id")
      .eq("is_published", true),
    client
      .from("localpicks_reviews")
      .select(
        "id, experience_id, reviewer_type, reviewer_type_verified, rating, comment, is_synthetic, is_demo, is_published, created_at",
      )
      .eq("is_published", true)
      .order("id", { ascending: true }),
    client
      .from("localpicks_crowd_observations")
      .select(
        "id, experience_id, level, observed_at, expires_at, is_synthetic, is_demo, is_published",
      )
      .eq("is_published", true)
      .order("observed_at", { ascending: false }),
  ]);

  const errors: Array<[string, PostgrestErrorLike | null]> = [
    ["hosts", hostsRes.error],
    ["host verifications", verificationsRes.error],
    ["categories", categoriesRes.error],
    ["tags", tagsRes.error],
    ["experiences", experiencesRes.error],
    ["experience tags", expTagsRes.error],
    ["reviews", reviewsRes.error],
    ["crowd observations", crowdRes.error],
  ];
  for (const [ctx, err] of errors) {
    if (err) {
      throw mapLocalPicksSupabaseError(err, `load ${ctx}`);
    }
  }

  let nearbyDistances: Map<number, number | null> | undefined;
  let spatialEngine: LocalPickSpatialEngine = "client_haversine";

  if (spatialOptions) {
    const rpcRadius = spatialOptions.radiusMeters ?? 100_000;
    const rpcRes = await client.rpc("get_nearby_localpicks_experiences", {
      p_lat: spatialOptions.lat,
      p_lng: spatialOptions.lng,
      p_radius_meters: rpcRadius,
      p_limit: 100,
    });
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      const rows = rpcRes.data as LocalPickNearbyRpcRow[];
      nearbyDistances = new Map<number, number | null>();
      for (const row of rows) {
        nearbyDistances.set(row.id, row.distance_meters);
        if (row.spatial_engine === "postgis" || row.spatial_engine === "haversine_fallback") {
          spatialEngine = row.spatial_engine;
        }
      }
    }
  }

  return hydrateLocalPickCatalog({
    hosts: (hostsRes.data ?? []) as LocalPickHostRow[],
    verifications: (verificationsRes.data ?? []) as LocalPickHostVerificationRow[],
    categories: (categoriesRes.data ?? []) as LocalPickCategoryRow[],
    tags: (tagsRes.data ?? []) as LocalPickTagRow[],
    experiences: (experiencesRes.data ?? []) as LocalPickExperienceRow[],
    experienceTags: (expTagsRes.data ?? []) as LocalPickExperienceTagRow[],
    reviews: (reviewsRes.data ?? []) as LocalPickReviewRow[],
    crowdObservations: (crowdRes.data ?? []) as LocalPickCrowdObservationRow[],
    nearbyDistances,
    spatialEngine,
  });
}

export async function queryRankedLocalPicks(
  filters: LocalPickSearchFilters,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickCatalogResponse> {
  const catalog = await getLocalPickCatalog(
    {
      lat: filters.originLat,
      lng: filters.originLng,
      radiusMeters: filters.radiusMeters,
    },
    deps,
  );

  const ranked = rankLocalPickExperiences(catalog.experiences, filters);
  return {
    experiences: ranked,
    categories: catalog.categories,
    tags: catalog.tags,
    areas: catalog.areas,
    totalCount: ranked.length,
    evaluatedAt: filters.asOf,
    spatialEngine: catalog.spatialEngine,
    filters,
  };
}

export async function getLocalPickDetail(
  rawIdentifier: string,
  searchParams: URLSearchParams,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickDetailResponse> {
  const identifier = validateLocalPickIdentifier(rawIdentifier);
  const nowIso = (deps?.now?.() ?? new Date()).toISOString();
  const filters = parseLocalPickSearchParams(searchParams, { defaultAsOf: nowIso });
  const catalog = await getLocalPickCatalog(
    {
      lat: filters.originLat,
      lng: filters.originLng,
      radiusMeters: null,
    },
    deps,
  );

  const numericId = /^\d+$/.test(identifier) ? Number(identifier) : null;
  const match = catalog.experiences.find(
    (item) => item.slug === identifier || (numericId !== null && item.id === numericId),
  );

  if (match?.status !== "approved" || !match.isPublished) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Local Pick experience was not found.",
      status: 404,
      expose: true,
    });
  }

  const { projected } = scoreAndProjectExperience(match, filters);
  return {
    experience: projected,
    reviews: [...match.reviews],
    crowdHistory: [...match.crowdObservations],
    evaluatedAt: filters.asOf,
  };
}

export async function getUserLocalPickPreferences(
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickPreferencesRecord> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "view saved preferences");

  const { data, error } = await client
    .from("localpicks_user_preferences")
    .select(
      "user_id, preferred_city, preferred_area, preferred_tag_ids, max_budget_inr, max_duration_min, crowd_preference, verified_only, radius_meters, updated_at",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "load your preferences");
  }

  if (!data) {
    return {
      userId: user.id,
      preferredCity: "Pune",
      preferredArea: null,
      preferredTagIds: [],
      maxBudgetInr: null,
      maxDurationMin: null,
      crowdPreference: "low",
      verifiedOnly: false,
      radiusMeters: 15_000,
      updatedAt: null,
    };
  }

  const row = data as LocalPickUserPreferencesRow;
  return {
    userId: row.user_id,
    preferredCity: row.preferred_city,
    preferredArea: row.preferred_area,
    preferredTagIds: Array.isArray(row.preferred_tag_ids) ? row.preferred_tag_ids : [],
    maxBudgetInr:
      row.max_budget_inr === null || row.max_budget_inr === undefined
        ? null
        : Number(row.max_budget_inr),
    maxDurationMin: row.max_duration_min,
    crowdPreference: row.crowd_preference,
    verifiedOnly: row.verified_only,
    radiusMeters: row.radius_meters,
    updatedAt: row.updated_at,
  };
}

export async function upsertUserLocalPickPreferences(
  input: LocalPickPreferencesInput,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickPreferencesRecord> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "save preferences");

  const { data, error } = await client
    .from("localpicks_user_preferences")
    .upsert(
      {
        user_id: user.id,
        preferred_city: input.preferredCity,
        preferred_area: input.preferredArea,
        preferred_tag_ids: input.preferredTagIds,
        max_budget_inr: input.maxBudgetInr,
        max_duration_min: input.maxDurationMin,
        crowd_preference: input.crowdPreference,
        verified_only: input.verifiedOnly,
        radius_meters: input.radiusMeters,
      },
      { onConflict: "user_id" },
    )
    .select(
      "user_id, preferred_city, preferred_area, preferred_tag_ids, max_budget_inr, max_duration_min, crowd_preference, verified_only, radius_meters, updated_at",
    )
    .single();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "save your preferences");
  }

  const row = data as LocalPickUserPreferencesRow;
  return {
    userId: row.user_id,
    preferredCity: row.preferred_city,
    preferredArea: row.preferred_area,
    preferredTagIds: Array.isArray(row.preferred_tag_ids) ? row.preferred_tag_ids : [],
    maxBudgetInr:
      row.max_budget_inr === null || row.max_budget_inr === undefined
        ? null
        : Number(row.max_budget_inr),
    maxDurationMin: row.max_duration_min,
    crowdPreference: row.crowd_preference,
    verifiedOnly: row.verified_only,
    radiusMeters: row.radius_meters,
    updatedAt: row.updated_at,
  };
}

export async function listUserSavedExperiences(
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickSavedExperienceItem[]> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "view saved experiences");

  const { data, error } = await client
    .from("localpicks_saved_experiences")
    .select("id, user_id, experience_id, is_demo, created_at")
    .eq("user_id", user.id)
    .eq("is_demo", false)
    .order("created_at", { ascending: false });

  if (error) {
    throw mapLocalPicksSupabaseError(error, "load saved experiences");
  }

  const rows = (data ?? []) as LocalPickSavedExperienceRow[];
  if (rows.length === 0) {
    return [];
  }

  const nowIso = (deps?.now?.() ?? new Date()).toISOString();
  const filters = parseLocalPickSearchParams(new URLSearchParams(), { defaultAsOf: nowIso });
  const catalog = await getLocalPickCatalog(undefined, deps);
  const byId = new Map<number, LocalPickExperienceInput>(
    catalog.experiences.map((exp) => [exp.id, exp]),
  );

  return rows.map((row) => {
    const exp = byId.get(row.experience_id);
    const projected = exp ? scoreAndProjectExperience(exp, filters).projected : null;
    return {
      id: row.id,
      experienceId: row.experience_id,
      createdAt: row.created_at,
      experience: projected,
    };
  });
}

async function ensureApprovedExperience(
  client: SupabaseClientLike,
  rawIdentifier: string,
): Promise<{ id: number }> {
  const identifier = validateLocalPickIdentifier(rawIdentifier);
  const isNumeric = /^\d+$/.test(identifier);
  const query = client
    .from("localpicks_experiences")
    .select("id")
    .eq("is_published", true)
    .eq("status", "approved");

  const { data, error } = isNumeric
    ? await query.eq("id", Number(identifier)).maybeSingle()
    : await query.eq("slug", identifier).maybeSingle();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "verify target experience");
  }
  if (!data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Approved Local Pick experience not found.",
      status: 404,
      expose: true,
    });
  }
  return data as { id: number };
}

export async function saveUserExperience(
  experienceId: number,
  deps?: LocalPicksRepositoryDeps,
): Promise<{ id: string; experienceId: number; createdAt: string }> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "save experiences");
  await ensureApprovedExperience(client, String(experienceId));

  const { data, error } = await client
    .from("localpicks_saved_experiences")
    .insert({
      user_id: user.id,
      demo_traveller_id: null,
      experience_id: experienceId,
      is_demo: false,
    })
    .select("id, experience_id, created_at")
    .single();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "save experience");
  }

  const row = data as { id: string; experience_id: number; created_at: string };
  return {
    id: row.id,
    experienceId: row.experience_id,
    createdAt: row.created_at,
  };
}

export async function removeUserSavedExperience(
  experienceId: number,
  deps?: LocalPicksRepositoryDeps,
): Promise<{ deleted: true; experienceId: number }> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "remove saved experiences");

  const { data, error } = await client
    .from("localpicks_saved_experiences")
    .delete()
    .eq("user_id", user.id)
    .eq("experience_id", experienceId)
    .eq("is_demo", false)
    .select("id");

  if (error) {
    throw mapLocalPicksSupabaseError(error, "remove saved experience");
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Saved experience entry was not found.",
      status: 404,
      expose: true,
    });
  }

  return { deleted: true, experienceId };
}

export async function submitCrowdObservation(
  rawIdentifier: string,
  input: LocalPickCrowdInput,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickCrowdObservation> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "submit a crowd observation");
  const exp = await ensureApprovedExperience(client, rawIdentifier);

  const nowMs = (deps?.now?.() ?? new Date()).getTime();
  const observedMs = input.observedAt ? Date.parse(input.observedAt) : nowMs;
  if (
    observedMs > nowMs + CROWD_FUTURE_SKEW_LIMIT_MS ||
    observedMs < nowMs - CROWD_BACKDATE_LIMIT_MS
  ) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "observedAt must be within the last 24 hours and not in the future.",
      status: 400,
      expose: true,
    });
  }

  const observedAt = new Date(observedMs).toISOString();
  const expiresAt = new Date(observedMs + LOCALPICKS_CROWD_TTL_DAYS * MS_PER_DAY).toISOString();

  const { data, error } = await client
    .from("localpicks_crowd_observations")
    .insert({
      experience_id: exp.id,
      observer_user_id: user.id,
      level: input.level,
      observed_at: observedAt,
      expires_at: expiresAt,
      is_synthetic: false,
      is_demo: false,
      is_published: true,
    })
    .select(
      "id, experience_id, level, observed_at, expires_at, is_synthetic, is_demo, is_published",
    )
    .single();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "submit crowd observation");
  }

  const row = data as LocalPickCrowdObservationRow;
  return {
    id: row.id,
    experienceId: row.experience_id,
    level: row.level,
    observedAt: row.observed_at,
    expiresAt: row.expires_at,
    isSynthetic: row.is_synthetic,
    isDemo: row.is_demo,
    isPublished: row.is_published,
  };
}

export async function submitExperienceReview(
  rawIdentifier: string,
  input: LocalPickReviewInput,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickReview> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "submit a review");
  const exp = await ensureApprovedExperience(client, rawIdentifier);

  const { data, error } = await client
    .from("localpicks_reviews")
    .insert({
      experience_id: exp.id,
      user_id: user.id,
      reviewer_type: input.reviewerType,
      reviewer_type_verified: false,
      rating: input.rating,
      comment: input.comment,
      is_synthetic: false,
      is_demo: false,
      is_published: true,
    })
    .select(
      "id, experience_id, reviewer_type, reviewer_type_verified, rating, comment, is_synthetic, is_demo, is_published, created_at",
    )
    .single();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "submit review");
  }

  const row = data as LocalPickReviewRow;
  return {
    id: row.id,
    experienceId: row.experience_id,
    reviewerType: row.reviewer_type,
    reviewerTypeVerified: row.reviewer_type_verified,
    rating: row.rating,
    comment: row.comment,
    isSynthetic: row.is_synthetic,
    isDemo: row.is_demo,
    isPublished: row.is_published,
    createdAt: row.created_at,
  };
}

export async function deleteUserReview(
  rawIdentifier: string,
  reviewId: number,
  deps?: LocalPicksRepositoryDeps,
): Promise<{ deleted: true; reviewId: number }> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "delete your review");
  const exp = await ensureApprovedExperience(client, rawIdentifier);

  const { data, error } = await client
    .from("localpicks_reviews")
    .delete()
    .eq("id", reviewId)
    .eq("experience_id", exp.id)
    .eq("user_id", user.id)
    .eq("is_demo", false)
    .select("id");

  if (error) {
    throw mapLocalPicksSupabaseError(error, "delete review");
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Review was not found or cannot be deleted.",
      status: 404,
      expose: true,
    });
  }

  return { deleted: true, reviewId };
}

function mapSubmissionRow(row: LocalPickHostSubmissionRow): LocalPickHostSubmissionRecord {
  return {
    id: row.id,
    hostId: row.host_id,
    submittedByUserId: row.submitted_by_user_id,
    details: row.details ?? {},
    evidenceDetails: row.evidence_details ?? {},
    status: row.status,
    reviewerNotes: row.reviewer_notes,
    reviewedByUserId: row.reviewed_by_user_id,
    reviewedAt: row.reviewed_at,
    isDemo: row.is_demo,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listHostSubmissions(
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickHostSubmissionRecord[]> {
  const client = await resolveClient(deps);
  await requireAuthenticatedUser(client, "view host submissions");

  const { data, error } = await client
    .from("localpicks_host_submissions")
    .select(
      "id, host_id, submitted_by_user_id, details, evidence_details, status, reviewer_notes, reviewed_by_user_id, reviewed_at, is_demo, created_at, updated_at",
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw mapLocalPicksSupabaseError(error, "load host submissions");
  }

  return ((data ?? []) as LocalPickHostSubmissionRow[]).map(mapSubmissionRow);
}

export async function createHostSubmission(
  input: LocalPickHostSubmissionInput,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickHostSubmissionRecord> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "submit a host listing");

  const { data: hostData, error: hostErr } = await client
    .from("localpicks_hosts")
    .select("id, owner_user_id, is_demo")
    .eq("id", input.hostId)
    .maybeSingle();

  if (hostErr) {
    throw mapLocalPicksSupabaseError(hostErr, "verify host ownership");
  }
  const hostRow = hostData as { id: number; owner_user_id: string | null; is_demo: boolean } | null;
  if (!hostRow || hostRow.owner_user_id !== user.id || hostRow.is_demo) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "You can only create submissions for a non-demo host profile you own.",
      status: 403,
      expose: true,
    });
  }

  const { data, error } = await client
    .from("localpicks_host_submissions")
    .insert({
      host_id: input.hostId,
      submitted_by_user_id: user.id,
      details: {
        title: input.title,
        area: input.area,
        description: input.description,
        cost_inr: input.costInr,
        duration_min: input.durationMin,
        sensitive: input.sensitive,
        public_meeting: input.publicMeeting,
        off_peak: input.offPeak,
        capacity: input.capacity,
      },
      evidence_details: {
        evidence_summary: input.evidenceSummary,
      },
      status: "pending",
      reviewer_notes: "",
      reviewed_by_user_id: null,
      reviewed_at: null,
      is_demo: false,
    })
    .select(
      "id, host_id, submitted_by_user_id, details, evidence_details, status, reviewer_notes, reviewed_by_user_id, reviewed_at, is_demo, created_at, updated_at",
    )
    .single();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "create host submission");
  }

  return mapSubmissionRow(data as LocalPickHostSubmissionRow);
}

/**
 * Admin-only review action. Updating submission status to 'approved' or 'rejected'
 * does NOT auto-verify hosts or publish experiences; those remain separate explicit steps.
 */
export async function reviewHostSubmission(
  submissionId: number,
  input: LocalPickSubmissionReviewInput,
  deps?: LocalPicksRepositoryDeps,
): Promise<LocalPickHostSubmissionRecord> {
  const client = await resolveClient(deps);
  const user = await requireAuthenticatedUser(client, "review host submissions");
  requireAdminUser(user);

  const reviewedAt = (deps?.now?.() ?? new Date()).toISOString();

  const { data, error } = await client
    .from("localpicks_host_submissions")
    .update({
      status: input.status,
      reviewer_notes: input.reviewerNotes,
      reviewed_by_user_id: user.id,
      reviewed_at: reviewedAt,
    })
    .eq("id", submissionId)
    .select(
      "id, host_id, submitted_by_user_id, details, evidence_details, status, reviewer_notes, reviewed_by_user_id, reviewed_at, is_demo, created_at, updated_at",
    )
    .maybeSingle();

  if (error) {
    throw mapLocalPicksSupabaseError(error, "update host submission review");
  }
  if (!data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Host submission was not found.",
      status: 404,
      expose: true,
    });
  }

  return mapSubmissionRow(data as LocalPickHostSubmissionRow);
}
