import type {
  CareDayOffsetFilter,
  CareRadiusOption,
  CareSearchFilters,
  CareTimeSlotFilter,
  CareVerificationStatus,
} from "@/features/verified-care/types";
import { AppError } from "@/lib/errors";

export const DEMO_ANCHOR_DATE = "2026-12-25";
export const DEMO_TIMEZONE = "Asia/Kolkata";

export const DEFAULT_CARE_ORIGIN = {
  id: "pune-center",
  label: "Pune Central",
  area: "Pune",
  lat: 18.5156,
  lng: 73.854,
} as const;

export const CARE_LOCATION_PRESETS: readonly {
  id: string;
  label: string;
  area: string;
  lat: number;
  lng: number;
}[] = [
  DEFAULT_CARE_ORIGIN,
  { id: "baner", label: "Baner", area: "Baner", lat: 18.5567, lng: 73.786 },
  { id: "wakad", label: "Wakad", area: "Wakad", lat: 18.5991, lng: 73.7677 },
  { id: "hinjawadi", label: "Hinjawadi", area: "Hinjawadi", lat: 18.5966, lng: 73.7342 },
  { id: "pimpri", label: "Pimpri", area: "Pimpri", lat: 18.6333, lng: 73.794 },
  { id: "chinchwad", label: "Chinchwad", area: "Chinchwad", lat: 18.6264, lng: 73.7934 },
];

export const VALID_RADIUS_OPTIONS = new Set<CareRadiusOption>(["2", "5", "10", "25", "all"]);
export const VALID_DAY_OFFSETS = new Set<CareDayOffsetFilter>(["any", "0", "1", "2"]);
export const VALID_TIME_SLOTS = new Set<CareTimeSlotFilter>([
  "any",
  "09:00",
  "10:30",
  "12:00",
  "16:00",
  "18:00",
]);
export const VALID_VERIFICATION_FILTERS = new Set<"all" | CareVerificationStatus>([
  "all",
  "simulated_verified",
  "pending",
  "unverified",
  "expired",
]);

const IDENTIFIER_REGEX = /^[a-z0-9-]+$/i;

export function getAreaPreset(areaIdOrName: string | null | undefined) {
  const normalized = (areaIdOrName ?? "").trim().toLowerCase();
  return (
    CARE_LOCATION_PRESETS.find((p) => p.id === normalized || p.area.toLowerCase() === normalized) ??
    DEFAULT_CARE_ORIGIN
  );
}

export function validateCareIdentifier(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed || !IDENTIFIER_REGEX.test(trimmed)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid doctor profile identifier.",
      status: 400,
      expose: true,
    });
  }
  return trimmed;
}

export function parseCareSearchParams(searchParams: URLSearchParams): CareSearchFilters {
  const query = searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const specialtySlug = searchParams.get("specialty")?.trim().toLowerCase() || "all";
  const areaParam = searchParams.get("area")?.trim() || "pune-center";
  const preset = getAreaPreset(areaParam);

  const rawLat = searchParams.get("lat");
  const rawLng = searchParams.get("lng");
  let originLat = preset.lat;
  let originLng = preset.lng;

  if (rawLat !== null || rawLng !== null) {
    const parsedLat = Number(rawLat);
    const parsedLng = Number(rawLng);
    if (
      !Number.isFinite(parsedLat) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      !Number.isFinite(parsedLng) ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Location coordinates must be valid latitude/longitude values.",
        status: 400,
        expose: true,
      });
    }
    originLat = parsedLat;
    originLng = parsedLng;
  }

  const rawRadius = searchParams.get("radius") ?? "10";
  if (!VALID_RADIUS_OPTIONS.has(rawRadius as CareRadiusOption)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid radius option. Allowed values: 2, 5, 10, 25, all.",
      status: 400,
      expose: true,
    });
  }

  const rawBudget = searchParams.get("maxBudget");
  let maxBudgetInr: number | null = null;
  if (rawBudget !== null && rawBudget.trim() !== "") {
    const parsedBudget = Number(rawBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0 || parsedBudget > 100000) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Budget cap must be a positive INR amount.",
        status: 400,
        expose: true,
      });
    }
    maxBudgetInr = Math.round(parsedBudget);
  }

  const includeUnknownFees = searchParams.get("includeUnknownFees") === "1";

  const rawDay = searchParams.get("day") ?? "any";
  if (!VALID_DAY_OFFSETS.has(rawDay as CareDayOffsetFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid day offset filter. Allowed values: any, 0, 1, 2.",
      status: 400,
      expose: true,
    });
  }

  const rawTime = searchParams.get("time") ?? "any";
  if (!VALID_TIME_SLOTS.has(rawTime as CareTimeSlotFilter)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid time slot filter.",
      status: 400,
      expose: true,
    });
  }

  const rawVerification = searchParams.get("verification") ?? "all";
  if (!VALID_VERIFICATION_FILTERS.has(rawVerification as "all" | CareVerificationStatus)) {
    throw new AppError({
      code: "BAD_REQUEST",
      message: "Invalid verification status filter.",
      status: 400,
      expose: true,
    });
  }

  return {
    query,
    specialtySlug,
    area: preset.id,
    originLat,
    originLng,
    radius: rawRadius as CareRadiusOption,
    maxBudgetInr,
    includeUnknownFees,
    dayOffset: rawDay as CareDayOffsetFilter,
    timeSlot: rawTime as CareTimeSlotFilter,
    verificationFilter: rawVerification as "all" | CareVerificationStatus,
  };
}

export function formatSlotDate(
  demoAnchorDate: string,
  dayOffset: number,
): {
  dayLabel: string;
  demoDate: string;
} {
  const baseMs = Date.parse(`${demoAnchorDate}T00:00:00Z`);
  if (Number.isNaN(baseMs)) {
    return {
      dayLabel: `Day +${dayOffset}`,
      demoDate: demoAnchorDate,
    };
  }
  const slotDate = new Date(baseMs + dayOffset * 24 * 60 * 60 * 1000);
  const isoDate = slotDate.toISOString().slice(0, 10);
  const shortDate = slotDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  if (dayOffset === 0) return { dayLabel: `Today (${shortDate})`, demoDate: isoDate };
  if (dayOffset === 1) return { dayLabel: `Tomorrow (${shortDate})`, demoDate: isoDate };
  return { dayLabel: `Day +${dayOffset} (${shortDate})`, demoDate: isoDate };
}

export function getCareDirectionsUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(lat))}&mlon=${encodeURIComponent(String(lng))}#map=16/${encodeURIComponent(String(lat))}/${encodeURIComponent(String(lng))}`;
}
