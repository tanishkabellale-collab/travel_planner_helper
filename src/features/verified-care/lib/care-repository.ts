import { mapFeeRowToBreakdown } from "@/features/verified-care/lib/care-pricing";
import {
  computeBayesianReviewConfidence,
  computeHaversineKm,
} from "@/features/verified-care/lib/care-ranking";
import {
  DEFAULT_CARE_ORIGIN,
  DEMO_ANCHOR_DATE,
  DEMO_TIMEZONE,
  formatSlotDate,
  validateCareIdentifier,
} from "@/features/verified-care/lib/care-validation";
import { mapVerificationRowToEvidence } from "@/features/verified-care/lib/care-verification";
import {
  type CareAvailabilityRow,
  type CareAvailabilitySlot,
  type CareCatalogData,
  type CareDoctorRow,
  type CareFacility,
  type CareFacilityRow,
  type CareFeeRow,
  type CareProvider,
  type CareReviewRow,
  type CareSpatialEngine,
  type CareSpecialty,
  type CareSpecialtyRow,
  type CareVerificationRow,
  mapCareProvenance,
  type VerifiedCareDataSource,
} from "@/features/verified-care/types";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
        "Verified Care database tables are not initialized yet. Apply Migration 005 and seed_verified_care.sql in Supabase.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  if (code === "42501" || message.includes("permission denied")) {
    return new AppError({
      code: "FORBIDDEN",
      message: "Access to Verified Care records is restricted by database security policy.",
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
        "Verified Care database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
      expose: true,
    });
  }
  return supabase;
}

function mapFacilityRow(row: CareFacilityRow, originLat: number, originLng: number): CareFacility {
  const distanceKm =
    typeof row.distance_meters === "number"
      ? Math.round((row.distance_meters / 1000) * 100) / 100
      : computeHaversineKm(originLat, originLng, row.latitude, row.longitude);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    area: row.area,
    city: row.city,
    coordinates: {
      lat: row.latitude,
      lng: row.longitude,
    },
    isSynthetic: row.is_synthetic,
    isDemo: row.is_demo,
    distanceKm,
  };
}

function mapAvailabilityRows(rows: readonly CareAvailabilityRow[]): CareAvailabilitySlot[] {
  return [...rows]
    .sort((a, b) => a.day_offset - b.day_offset || a.time_local.localeCompare(b.time_local))
    .map((row) => {
      const formatted = formatSlotDate(row.demo_anchor_date || DEMO_ANCHOR_DATE, row.day_offset);
      const timeLocal = row.time_local.slice(0, 5);
      return {
        id: row.id,
        dayOffset: row.day_offset,
        dayLabel: formatted.dayLabel,
        demoDate: formatted.demoDate,
        timeLocal,
        timezone: row.timezone || DEMO_TIMEZONE,
        available: row.available,
        isDemo: row.is_demo,
      };
    });
}

function hydrateProviders(input: {
  specialties: readonly CareSpecialtyRow[];
  facilities: readonly CareFacilityRow[];
  doctors: readonly CareDoctorRow[];
  fees: readonly CareFeeRow[];
  availability: readonly CareAvailabilityRow[];
  verifications: readonly CareVerificationRow[];
  reviews: readonly CareReviewRow[];
  originLat: number;
  originLng: number;
}): {
  providers: CareProvider[];
  specialties: CareSpecialty[];
  areas: string[];
} {
  const specialtyById = new Map<number, CareSpecialty>();
  for (const s of input.specialties) {
    specialtyById.set(s.id, { id: s.id, slug: s.slug, name: s.name });
  }

  const facilityById = new Map<number, CareFacility>();
  const areaSet = new Set<string>();
  for (const f of input.facilities) {
    const mapped = mapFacilityRow(f, input.originLat, input.originLng);
    facilityById.set(f.id, mapped);
    areaSet.add(f.area);
  }

  const feeByDoctorId = new Map<number, CareFeeRow>();
  for (const fee of input.fees) {
    feeByDoctorId.set(fee.doctor_id, fee);
  }

  const verificationByDoctorId = new Map<number, CareVerificationRow>();
  for (const ver of input.verifications) {
    verificationByDoctorId.set(ver.doctor_id, ver);
  }

  const availabilityByDoctorId = new Map<number, CareAvailabilityRow[]>();
  for (const slot of input.availability) {
    const list = availabilityByDoctorId.get(slot.doctor_id) ?? [];
    list.push(slot);
    availabilityByDoctorId.set(slot.doctor_id, list);
  }

  const ratingsByDoctorId = new Map<number, number[]>();
  for (const rev of input.reviews) {
    const list = ratingsByDoctorId.get(rev.doctor_id) ?? [];
    list.push(rev.rating);
    ratingsByDoctorId.set(rev.doctor_id, list);
  }

  const providers: CareProvider[] = [];

  for (const doc of input.doctors) {
    const specialty = specialtyById.get(doc.specialty_id);
    const facility = facilityById.get(doc.facility_id);
    if (!specialty || !facility) {
      continue;
    }

    const fees = mapFeeRowToBreakdown(feeByDoctorId.get(doc.id));
    const slots = mapAvailabilityRows(availabilityByDoctorId.get(doc.id) ?? []);
    const verification = mapVerificationRowToEvidence(
      doc.verification_status,
      verificationByDoctorId.get(doc.id),
    );
    const reviewSummary = computeBayesianReviewConfidence(ratingsByDoctorId.get(doc.id) ?? []);
    const distanceKm =
      facility.distanceKm ??
      computeHaversineKm(
        input.originLat,
        input.originLng,
        facility.coordinates.lat,
        facility.coordinates.lng,
      );

    providers.push({
      id: doc.id,
      slug: doc.slug,
      name: doc.name,
      experienceYears: doc.experience_years,
      specialty,
      facility,
      fees,
      availability: slots,
      openSlotCount: slots.filter((s) => s.available).length,
      verification,
      reviews: {
        ...reviewSummary,
        isSynthetic: doc.is_synthetic,
      },
      distanceKm,
      budgetStatus: fees.isTotalComplete ? "no_cap" : "unknown_total",
      isSynthetic: doc.is_synthetic,
      isDemo: doc.is_demo,
      provenance: mapCareProvenance(doc.is_synthetic, doc.is_demo),
      source: verification.source,
      verifiedAt: verification.lastCheckedAt,
      notes: "Fictional provider data for prototype discovery only.",
    });
  }

  const specialties = Array.from(specialtyById.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const areas = Array.from(areaSet).sort((a, b) => a.localeCompare(b));

  return { providers, specialties, areas };
}

class SupabaseVerifiedCareDataSource implements VerifiedCareDataSource {
  async getCatalog(origin?: {
    lat: number;
    lng: number;
    radiusMeters?: number;
  }): Promise<CareCatalogData> {
    const supabase = await requireSupabaseClient();
    const originLat = origin?.lat ?? DEFAULT_CARE_ORIGIN.lat;
    const originLng = origin?.lng ?? DEFAULT_CARE_ORIGIN.lng;

    let spatialEngine: CareSpatialEngine = "client-haversine";
    let facilityRows: CareFacilityRow[] = [];

    const [
      specialtiesRes,
      nearbyFacilitiesRes,
      allFacilitiesRes,
      doctorsRes,
      feesRes,
      availabilityRes,
      verificationsRes,
      reviewsRes,
    ] = await Promise.all([
      supabase
        .from("care_specialties")
        .select("id, slug, name")
        .eq("is_published", true)
        .order("name", { ascending: true }),
      origin?.radiusMeters
        ? supabase.rpc("get_nearby_care_facilities", {
            p_lat: originLat,
            p_lng: originLng,
            p_radius_meters: origin.radiusMeters,
            p_limit: 50,
          })
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from("care_facilities")
        .select("id, slug, name, area, city, latitude, longitude, is_synthetic, is_demo")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("care_doctors")
        .select(
          "id, slug, name, facility_id, specialty_id, experience_years, verification_status, is_synthetic, is_demo",
        )
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("care_fees")
        .select(
          "doctor_id, consultation_inr, registration_inr, booking_inr, currency, fee_source, fee_updated_at, is_demo",
        )
        .eq("is_published", true),
      supabase
        .from("care_availability")
        .select(
          "id, doctor_id, day_offset, time_local, timezone, demo_anchor_date, available, is_demo",
        )
        .eq("is_published", true),
      supabase
        .from("care_verifications")
        .select(
          "doctor_id, status, source, match_status, reviewer_label, last_checked_at, notes, is_synthetic, is_demo",
        )
        .eq("is_published", true),
      supabase
        .from("care_reviews")
        .select("id, doctor_id, rating, is_synthetic, is_demo")
        .eq("is_published", true),
    ]);

    if (specialtiesRes.error) throw mapSupabaseError(specialtiesRes.error, "care specialties");
    if (allFacilitiesRes.error) throw mapSupabaseError(allFacilitiesRes.error, "care facilities");
    if (doctorsRes.error) throw mapSupabaseError(doctorsRes.error, "care doctors");
    if (feesRes.error) throw mapSupabaseError(feesRes.error, "care fee schedules");
    if (availabilityRes.error) throw mapSupabaseError(availabilityRes.error, "care availability");
    if (verificationsRes.error) {
      throw mapSupabaseError(verificationsRes.error, "care verification evidence");
    }
    if (reviewsRes.error) throw mapSupabaseError(reviewsRes.error, "care reviews");

    if (!nearbyFacilitiesRes.error && Array.isArray(nearbyFacilitiesRes.data)) {
      const rpcRows = nearbyFacilitiesRes.data as CareFacilityRow[];
      const engineTag = rpcRows[0]?.spatial_engine;
      spatialEngine =
        engineTag === "postgis"
          ? "postgis"
          : engineTag === "haversine_fallback"
            ? "haversine-fallback"
            : "postgis";
      const distanceById = new Map<number, number | null>(
        rpcRows.map((row) => [row.id, row.distance_meters ?? null]),
      );
      facilityRows = ((allFacilitiesRes.data ?? []) as CareFacilityRow[]).map((f) => ({
        ...f,
        distance_meters: distanceById.get(f.id) ?? null,
      }));
    } else {
      facilityRows = (allFacilitiesRes.data ?? []) as CareFacilityRow[];
    }

    const hydrated = hydrateProviders({
      specialties: (specialtiesRes.data ?? []) as CareSpecialtyRow[],
      facilities: facilityRows,
      doctors: (doctorsRes.data ?? []) as CareDoctorRow[],
      fees: (feesRes.data ?? []) as CareFeeRow[],
      availability: (availabilityRes.data ?? []) as CareAvailabilityRow[],
      verifications: (verificationsRes.data ?? []) as CareVerificationRow[],
      reviews: (reviewsRes.data ?? []) as CareReviewRow[],
      originLat,
      originLng,
    });

    const firstSlot = (availabilityRes.data ?? [])[0] as CareAvailabilityRow | undefined;

    return {
      ...hydrated,
      spatialEngine,
      demoAnchorDate: firstSlot?.demo_anchor_date || DEMO_ANCHOR_DATE,
      timezone: firstSlot?.timezone || DEMO_TIMEZONE,
    };
  }

  async getProviderByIdentifier(identifier: string): Promise<CareProvider | null> {
    const cleanId = validateCareIdentifier(identifier);
    const catalog = await this.getCatalog();
    const numericId = /^\d+$/.test(cleanId) ? Number(cleanId) : null;
    return (
      catalog.providers.find(
        (doc) => doc.slug === cleanId || (numericId !== null && doc.id === numericId),
      ) ?? null
    );
  }
}

const defaultDataSource: VerifiedCareDataSource = new SupabaseVerifiedCareDataSource();

export function getVerifiedCareDataSource(): VerifiedCareDataSource {
  return defaultDataSource;
}
