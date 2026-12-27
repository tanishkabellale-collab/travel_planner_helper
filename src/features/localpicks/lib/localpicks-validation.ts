import {
  DEFAULT_LOCALPICKS_ORIGIN,
  LOCALPICKS_AREA_PRESETS,
  LOCALPICKS_DEMO_CLOCK_ISO,
  LOCALPICKS_VALID_STATE_IDS,
  VALID_LOCALPICKS_CROWD_LEVELS,
} from "@/features/localpicks/lib/localpicks-constants";
import type {
  LocalPickCrowdInput,
  LocalPickCrowdLevel,
  LocalPickDatasetFilter,
  LocalPickHostSubmissionInput,
  LocalPickPreferencesInput,
  LocalPickReviewerType,
  LocalPickReviewInput,
  LocalPickSearchFilters,
  LocalPickStateFilter,
} from "@/features/localpicks/types";
import { AppError } from "@/lib/errors";

const IDENTIFIER_REGEX = /^[a-z0-9-]+$/i;
const VALID_REVIEWER_TYPES = new Set<LocalPickReviewerType>(["local", "visitor"]);

function badRequest(message: string): never {
  throw new AppError({
    code: "BAD_REQUEST",
    message,
    status: 400,
    expose: true,
  });
}

export function getLocalPickAreaPreset(areaOrId: string | null | undefined) {
  const normalized = (areaOrId ?? "").trim().toLowerCase();
  if (!normalized || normalized === "all") {
    return DEFAULT_LOCALPICKS_ORIGIN;
  }
  return (
    LOCALPICKS_AREA_PRESETS.find(
      (preset) => preset.id === normalized || preset.area.toLowerCase() === normalized,
    ) ?? DEFAULT_LOCALPICKS_ORIGIN
  );
}

export function validateLocalPickIdentifier(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed || !IDENTIFIER_REGEX.test(trimmed)) {
    badRequest("Invalid experience identifier.");
  }
  return trimmed;
}

export function validateCoordinates(lat: number, lng: number): void {
  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180
  ) {
    badRequest("Coordinates must be finite latitude (-90..90) and longitude (-180..180) values.");
  }
}

export interface ParseLocalPickSearchOptions {
  /**
   * Evaluation timestamp used when `asOf` is omitted from query parameters.
   * Defaults to the fixed demo clock for synthetic dataset reproducibility;
   * Phase 3+ production endpoints can supply `new Date().toISOString()`.
   */
  defaultAsOf?: string;
}

export function parseLocalPickSearchParams(
  searchParams: URLSearchParams,
  options: ParseLocalPickSearchOptions = {},
): LocalPickSearchFilters {
  const query = (searchParams.get("q") ?? "").trim().slice(0, 120);
  const rawArea = (searchParams.get("area") ?? "all").trim();
  const areaPresetMatch = LOCALPICKS_AREA_PRESETS.find(
    (preset) =>
      preset.id === rawArea.toLowerCase() || preset.area.toLowerCase() === rawArea.toLowerCase(),
  );
  const area =
    rawArea.toLowerCase() === "all" || !rawArea ? "all" : (areaPresetMatch?.area ?? rawArea);
  const categorySlug = (searchParams.get("category") ?? "all").trim().toLowerCase() || "all";

  const rawTags = searchParams.get("tags") ?? "";
  const selectedTagIds: number[] = [];
  if (rawTags.trim().length > 0) {
    for (const part of rawTags.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        badRequest("Tag filter must contain positive integer tag IDs.");
      }
      if (!selectedTagIds.includes(parsed)) {
        selectedTagIds.push(parsed);
      }
    }
  }

  let maxBudgetInr: number | null = null;
  const rawBudget = searchParams.get("maxBudget");
  if (rawBudget !== null && rawBudget.trim() !== "") {
    const parsedBudget = Number(rawBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      badRequest("Maximum budget must be a non-negative number.");
    }
    maxBudgetInr = parsedBudget;
  }

  let maxDurationMin: number | null = null;
  const rawDuration = searchParams.get("maxDuration");
  if (rawDuration !== null && rawDuration.trim() !== "") {
    const parsedDuration = Number(rawDuration);
    if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
      badRequest("Maximum duration must be a positive integer (minutes).");
    }
    maxDurationMin = parsedDuration;
  }

  const rawCrowd = (searchParams.get("crowd") ?? "low").trim().toLowerCase();
  if (!VALID_LOCALPICKS_CROWD_LEVELS.has(rawCrowd as LocalPickCrowdLevel)) {
    badRequest("Crowd preference must be one of: low, moderate, high.");
  }
  const crowdPreference = rawCrowd as LocalPickCrowdLevel;

  const rawVerifiedOnly = (searchParams.get("verifiedOnly") ?? "").trim().toLowerCase();
  const verifiedOnly = rawVerifiedOnly === "true" || rawVerifiedOnly === "1";

  const defaultPreset = areaPresetMatch ?? DEFAULT_LOCALPICKS_ORIGIN;
  let originLat = defaultPreset.lat;
  let originLng = defaultPreset.lng;

  const rawLat = searchParams.get("lat");
  const rawLng = searchParams.get("lng");
  if (rawLat !== null || rawLng !== null) {
    if (rawLat === null || rawLng === null) {
      badRequest("Both lat and lng must be provided together.");
    }
    const parsedLat = Number(rawLat);
    const parsedLng = Number(rawLng);
    validateCoordinates(parsedLat, parsedLng);
    originLat = parsedLat;
    originLng = parsedLng;
  }

  let radiusMeters: number | null = null;
  const rawRadius = searchParams.get("radius");
  if (rawRadius !== null && rawRadius.trim() !== "" && rawRadius.trim().toLowerCase() !== "all") {
    const parsedRadius = Number(rawRadius);
    if (!Number.isFinite(parsedRadius) || parsedRadius < 500 || parsedRadius > 100_000) {
      badRequest("Radius must be between 500 and 100000 metres, or 'all'.");
    }
    radiusMeters = Math.round(parsedRadius);
  }

  let asOf = options.defaultAsOf ?? LOCALPICKS_DEMO_CLOCK_ISO;
  const rawAsOf = searchParams.get("asOf");
  if (rawAsOf !== null && rawAsOf.trim() !== "") {
    const ms = Date.parse(rawAsOf.trim());
    if (!Number.isFinite(ms)) {
      badRequest("Invalid asOf ISO timestamp.");
    }
    asOf = new Date(ms).toISOString();
  }

  const rawDataset = (searchParams.get("dataset") ?? "official").trim().toLowerCase();
  if (rawDataset !== "official" && rawDataset !== "demo" && rawDataset !== "all") {
    badRequest("Dataset filter must be one of: official, demo, all.");
  }
  const dataset = rawDataset as LocalPickDatasetFilter;

  const rawState = (searchParams.get("state") ?? "all").trim().toLowerCase();
  if (!LOCALPICKS_VALID_STATE_IDS.has(rawState as LocalPickStateFilter)) {
    badRequest(
      "State filter must be one of: all, maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala.",
    );
  }
  const state = rawState as LocalPickStateFilter;

  return {
    query,
    area,
    categorySlug,
    selectedTagIds,
    maxBudgetInr,
    maxDurationMin,
    crowdPreference,
    verifiedOnly,
    originLat,
    originLng,
    radiusMeters,
    asOf,
    dataset,
    state,
  };
}

export function validatePreferencesInput(payload: unknown): LocalPickPreferencesInput {
  if (!payload || typeof payload !== "object") {
    badRequest("Preferences payload must be an object.");
  }
  const input = payload as Record<string, unknown>;
  const preferredCity =
    typeof input.preferredCity === "string" ? input.preferredCity.trim() : "Pune";
  if (!preferredCity || preferredCity.length > 80) {
    badRequest("Preferred city must be a non-empty string.");
  }

  const preferredArea =
    input.preferredArea === null || input.preferredArea === undefined
      ? null
      : typeof input.preferredArea === "string"
        ? input.preferredArea.trim().slice(0, 80) || null
        : badRequest("Preferred area must be a string or null.");

  const rawTags = Array.isArray(input.preferredTagIds) ? input.preferredTagIds : [];
  const preferredTagIds = Array.from(
    new Set(
      rawTags.map((item) => {
        if (typeof item !== "number" || !Number.isInteger(item) || item <= 0) {
          badRequest("preferredTagIds must contain positive integer IDs.");
        }
        return item;
      }),
    ),
  );

  const maxBudgetInr =
    input.maxBudgetInr === null || input.maxBudgetInr === undefined
      ? null
      : typeof input.maxBudgetInr === "number" &&
          Number.isFinite(input.maxBudgetInr) &&
          input.maxBudgetInr >= 0
        ? input.maxBudgetInr
        : badRequest("maxBudgetInr must be non-negative or null.");

  const maxDurationMin =
    input.maxDurationMin === null || input.maxDurationMin === undefined
      ? null
      : typeof input.maxDurationMin === "number" &&
          Number.isInteger(input.maxDurationMin) &&
          input.maxDurationMin > 0
        ? input.maxDurationMin
        : badRequest("maxDurationMin must be a positive integer or null.");

  const crowdPreference =
    typeof input.crowdPreference === "string" &&
    VALID_LOCALPICKS_CROWD_LEVELS.has(input.crowdPreference as LocalPickCrowdLevel)
      ? (input.crowdPreference as LocalPickCrowdLevel)
      : badRequest("crowdPreference must be low, moderate, or high.");

  const verifiedOnly = Boolean(input.verifiedOnly);
  const radiusMeters =
    input.radiusMeters === undefined
      ? 15_000
      : typeof input.radiusMeters === "number" &&
          Number.isInteger(input.radiusMeters) &&
          input.radiusMeters >= 500 &&
          input.radiusMeters <= 100_000
        ? input.radiusMeters
        : badRequest("radiusMeters must be an integer between 500 and 100000.");

  return {
    preferredCity,
    preferredArea,
    preferredTagIds,
    maxBudgetInr,
    maxDurationMin,
    crowdPreference,
    verifiedOnly,
    radiusMeters,
  };
}

export function validateCrowdObservationInput(payload: unknown): LocalPickCrowdInput {
  if (!payload || typeof payload !== "object") {
    badRequest("Crowd observation payload must be an object.");
  }
  const input = payload as Record<string, unknown>;
  if (
    typeof input.level !== "string" ||
    !VALID_LOCALPICKS_CROWD_LEVELS.has(input.level as LocalPickCrowdLevel)
  ) {
    badRequest("Crowd level must be one of: low, moderate, high.");
  }

  let observedAt: string | undefined;
  if (input.observedAt !== undefined) {
    if (typeof input.observedAt !== "string" || !Number.isFinite(Date.parse(input.observedAt))) {
      badRequest("observedAt must be a valid ISO timestamp.");
    }
    observedAt = new Date(Date.parse(input.observedAt)).toISOString();
  }

  return {
    level: input.level as LocalPickCrowdLevel,
    ...(observedAt ? { observedAt } : {}),
  };
}

export function validateReviewInput(payload: unknown): LocalPickReviewInput {
  if (!payload || typeof payload !== "object") {
    badRequest("Review payload must be an object.");
  }
  const input = payload as Record<string, unknown>;
  if (
    typeof input.reviewerType !== "string" ||
    !VALID_REVIEWER_TYPES.has(input.reviewerType as LocalPickReviewerType)
  ) {
    badRequest("reviewerType must be 'local' or 'visitor'.");
  }
  if (
    typeof input.rating !== "number" ||
    !Number.isInteger(input.rating) ||
    input.rating < 1 ||
    input.rating > 5
  ) {
    badRequest("rating must be an integer between 1 and 5.");
  }
  const comment = typeof input.comment === "string" ? input.comment.trim() : "";
  if (comment.length > 1000) {
    badRequest("Review comment must be 1000 characters or fewer.");
  }
  return {
    reviewerType: input.reviewerType as LocalPickReviewerType,
    rating: input.rating,
    comment,
  };
}

export function validateHostSubmissionInput(payload: unknown): LocalPickHostSubmissionInput {
  if (!payload || typeof payload !== "object") {
    badRequest("Submission payload must be an object.");
  }
  const input = payload as Record<string, unknown>;
  if (typeof input.hostId !== "number" || !Number.isInteger(input.hostId) || input.hostId <= 0) {
    badRequest("hostId must be a positive integer.");
  }
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title || title.length > 160) {
    badRequest("title is required (max 160 characters).");
  }
  const area = typeof input.area === "string" ? input.area.trim() : "";
  if (!area || area.length > 80) {
    badRequest("area is required (max 80 characters).");
  }
  const description =
    typeof input.description === "string" ? input.description.trim().slice(0, 1000) : "";
  if (typeof input.costInr !== "number" || !Number.isFinite(input.costInr) || input.costInr < 0) {
    badRequest("costInr must be a non-negative number.");
  }
  if (
    typeof input.durationMin !== "number" ||
    !Number.isInteger(input.durationMin) ||
    input.durationMin <= 0
  ) {
    badRequest("durationMin must be a positive integer.");
  }
  const sensitive = Boolean(input.sensitive);
  const publicMeeting =
    typeof input.publicMeeting === "string" ? input.publicMeeting.trim().slice(0, 300) : "";
  const offPeak = typeof input.offPeak === "string" ? input.offPeak.trim().slice(0, 200) : "";
  const capacity =
    input.capacity === null || input.capacity === undefined
      ? null
      : typeof input.capacity === "number" && Number.isInteger(input.capacity) && input.capacity > 0
        ? input.capacity
        : badRequest("capacity must be a positive integer or null.");
  const evidenceSummary =
    typeof input.evidenceSummary === "string" ? input.evidenceSummary.trim().slice(0, 500) : "";
  if (!evidenceSummary) {
    badRequest("evidenceSummary is required for host submission review.");
  }

  return {
    hostId: input.hostId,
    title,
    area,
    description,
    costInr: input.costInr,
    durationMin: input.durationMin,
    sensitive,
    publicMeeting,
    offPeak,
    capacity,
    evidenceSummary,
  };
}

export function validateSubmissionReviewInput(payload: unknown): {
  status: "approved" | "rejected";
  reviewerNotes: string;
} {
  if (!payload || typeof payload !== "object") {
    badRequest("Review decision payload must be an object.");
  }
  const input = payload as Record<string, unknown>;
  if (input.status !== "approved" && input.status !== "rejected") {
    badRequest("Submission review status must be 'approved' or 'rejected'.");
  }
  const reviewerNotes =
    typeof input.reviewerNotes === "string" ? input.reviewerNotes.trim().slice(0, 1000) : "";
  if (input.status === "rejected" && !reviewerNotes) {
    badRequest("reviewerNotes is required when rejecting a host submission.");
  }
  return {
    status: input.status,
    reviewerNotes,
  };
}

export function parsePositiveIntId(raw: unknown, fieldName = "id"): number {
  const num =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim() !== ""
        ? Number(raw.trim())
        : Number.NaN;
  if (!Number.isInteger(num) || num <= 0) {
    badRequest(`${fieldName} must be a positive integer.`);
  }
  return num;
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    badRequest("Request body must be valid JSON.");
  }
}
