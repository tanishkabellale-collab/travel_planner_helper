import type { DataProvenance, ProvenanceMetadata } from "@/types";

export type CareVerificationStatus = "simulated_verified" | "pending" | "unverified" | "expired";

export type CareMatchStatus =
  "demo_match" | "pending_review" | "unmatched" | "stale_recheck_required";

export type CareBudgetStatus = "no_cap" | "within_budget" | "over_budget" | "unknown_total";

export type CareRadiusOption = "2" | "5" | "10" | "25" | "all";

export type CareDayOffsetFilter = "any" | "0" | "1" | "2";

export type CareTimeSlotFilter = "any" | "09:00" | "10:30" | "12:00" | "16:00" | "18:00";

export type CareSpatialEngine = "postgis" | "haversine-fallback" | "client-haversine" | "none";

export interface CareSpecialtyRow {
  id: number;
  slug: string;
  name: string;
}

export interface CareFacilityRow {
  id: number;
  slug: string;
  name: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  is_synthetic: boolean;
  is_demo: boolean;
  distance_meters?: number | null;
  spatial_engine?: string | null;
}

export interface CareDoctorRow {
  id: number;
  slug: string;
  name: string;
  facility_id: number;
  specialty_id: number;
  experience_years: number;
  verification_status: string;
  is_synthetic: boolean;
  is_demo: boolean;
}

export interface CareFeeRow {
  doctor_id: number;
  consultation_inr: number | string | null;
  registration_inr: number | string | null;
  booking_inr: number | string | null;
  currency: string;
  fee_source: string;
  fee_updated_at: string;
  is_demo: boolean;
}

export interface CareAvailabilityRow {
  id: number;
  doctor_id: number;
  day_offset: number;
  time_local: string;
  timezone: string;
  demo_anchor_date: string;
  available: boolean;
  is_demo: boolean;
}

export interface CareVerificationRow {
  doctor_id: number;
  status: string;
  source: string;
  match_status: string;
  reviewer_label: string;
  last_checked_at: string;
  notes: string;
  is_synthetic: boolean;
  is_demo: boolean;
}

export interface CareReviewRow {
  id: number;
  doctor_id: number;
  rating: number;
  is_synthetic: boolean;
  is_demo: boolean;
}

export interface CareSpecialty {
  id: number;
  slug: string;
  name: string;
}

export interface CareFacility {
  id: number;
  slug: string;
  name: string;
  area: string;
  city: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  isSynthetic: boolean;
  isDemo: boolean;
  distanceKm?: number;
}

export type FeeComponentState = "included" | "zero" | "unknown";

export interface CareFeeBreakdown {
  consultationInr: number | null;
  registrationInr: number | null;
  bookingInr: number | null;
  consultationState: FeeComponentState;
  registrationState: FeeComponentState;
  bookingState: FeeComponentState;
  knownSubtotalInr: number;
  estimatedTotalInr: number | null;
  isTotalComplete: boolean;
  unknownComponents: readonly ("consultation" | "registration" | "booking")[];
  currency: "INR";
  feeSource: string;
  feeUpdatedAt: string;
  exclusionsNote: string;
  isDemo: boolean;
}

export interface CareAvailabilitySlot {
  id: number;
  dayOffset: number;
  dayLabel: string;
  demoDate: string;
  timeLocal: string;
  timezone: string;
  available: boolean;
  isDemo: boolean;
}

export interface CareVerificationEvidence {
  rawStatus: CareVerificationStatus;
  effectiveStatus: CareVerificationStatus;
  matchStatus: CareMatchStatus;
  source: string;
  reviewerLabel: string;
  lastCheckedAt: string;
  isStale: boolean;
  isVerifiedBadgeAllowed: boolean;
  badgeLabel: string;
  explanation: string;
  disclaimer: string;
  notes: string;
  isSynthetic: boolean;
  isDemo: boolean;
}

export interface CareReviewSummary {
  count: number;
  averageRating: number | null;
  bayesianScore: number;
  isSynthetic: boolean;
}

export interface CareScoreComponent {
  key: "credential" | "distance" | "affordability" | "availability" | "reviewConfidence";
  label: string;
  weightPercent: 35 | 25 | 20 | 15 | 5;
  normalizedScore: number;
  weightedContribution: number;
  detail: string;
}

export interface CareRankingResult {
  totalScore: number;
  rank: number;
  components: readonly CareScoreComponent[];
  reasons: readonly string[];
  disclaimer: string;
}

export interface CareProvider extends ProvenanceMetadata {
  id: number;
  slug: string;
  name: string;
  experienceYears: number;
  specialty: CareSpecialty;
  facility: CareFacility;
  fees: CareFeeBreakdown;
  availability: readonly CareAvailabilitySlot[];
  openSlotCount: number;
  verification: CareVerificationEvidence;
  reviews: CareReviewSummary;
  distanceKm: number;
  budgetStatus: CareBudgetStatus;
  isSynthetic: boolean;
  isDemo: boolean;
}

export interface RankedCareProvider extends CareProvider {
  ranking: CareRankingResult;
}

export interface CareSearchFilters {
  query: string;
  specialtySlug: string;
  area: string;
  originLat: number;
  originLng: number;
  radius: CareRadiusOption;
  maxBudgetInr: number | null;
  includeUnknownFees: boolean;
  dayOffset: CareDayOffsetFilter;
  timeSlot: CareTimeSlotFilter;
  verificationFilter: "all" | CareVerificationStatus;
}

export interface CareCatalogData {
  providers: readonly CareProvider[];
  specialties: readonly CareSpecialty[];
  areas: readonly string[];
  spatialEngine: CareSpatialEngine;
  demoAnchorDate: string;
  timezone: string;
}

export interface CareSearchResponse {
  results: readonly RankedCareProvider[];
  specialties: readonly CareSpecialty[];
  areas: readonly string[];
  totalCatalogCount: number;
  eligibleCount: number;
  excludedOverBudgetCount: number;
  excludedUnknownFeeCount: number;
  spatialEngine: CareSpatialEngine;
  demoAnchorDate: string;
  timezone: string;
}

/**
 * Provider data-access interface enabling clean swap to authorized registries
 * (such as ABDM HPR / HFR after onboarding) without rewriting ranking or UI.
 */
export interface VerifiedCareDataSource {
  getCatalog(origin?: {
    lat: number;
    lng: number;
    radiusMeters?: number;
  }): Promise<CareCatalogData>;
  getProviderByIdentifier(identifier: string): Promise<CareProvider | null>;
}

export function mapCareProvenance(isSynthetic: boolean, isDemo: boolean): DataProvenance {
  if (isSynthetic || isDemo) {
    return "simulated";
  }
  return "unknown";
}

export type CareFacilityStub = CareFacility & ProvenanceMetadata;
