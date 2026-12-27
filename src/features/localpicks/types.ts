import type { SupportedStateId } from "@/lib/state-theme";
import type { DataProvenance, ProvenanceMetadata } from "@/types";

/**
 * Legacy Phase 0 boundary type preserved for compatibility.
 */
export interface LocalPickStub extends ProvenanceMetadata {
  id: string;
}

export type LocalPickCrowdLevel = "low" | "moderate" | "high";
export type LocalPickEffectiveCrowd = LocalPickCrowdLevel | "unknown";
export type LocalPickListingStatus = "pending" | "approved" | "rejected" | "paused";
export type LocalPickVerificationRecordStatus = "approved" | "pending" | "rejected";
export type LocalPickVerificationState = "verified" | "outdated" | "unverified";
export type LocalPickReviewerType = "local" | "visitor";
export type LocalPickSubmissionStatus = "pending" | "approved" | "rejected";
export type LocalPickSourceType = "government" | "official-provider" | "partner" | "demo";
export type LocalPickDataStatus = "verified" | "unverified" | "demo";
export type LocalPickDatasetFilter = "official" | "demo" | "all";
export type LocalPickStateFilter = SupportedStateId | "all";

export interface LocalPickHost {
  id: number;
  slug: string;
  displayName: string;
  bio: string;
  homeArea: string;
  isSynthetic: boolean;
  isDemo: boolean;
  isPublished: boolean;
}

export interface LocalPickHostVerification {
  hostId: number;
  evidenceType: string;
  status: LocalPickVerificationRecordStatus;
  verifiedAt: string;
  expiresAt: string;
  reviewerLabel: string;
  isSynthetic: boolean;
  isDemo: boolean;
  isPublished: boolean;
}

export interface LocalPickCategory {
  id: number;
  slug: string;
  name: string;
}

export interface LocalPickTag {
  id: number;
  slug: string;
  name: string;
  isCultural: boolean;
}

export interface LocalPickReview {
  id: number;
  experienceId: number;
  reviewerType: LocalPickReviewerType;
  reviewerTypeVerified: boolean;
  rating: number;
  comment: string;
  isSynthetic: boolean;
  isDemo: boolean;
  isPublished: boolean;
  createdAt?: string;
}

export interface LocalPickCrowdObservation {
  id: number;
  experienceId: number;
  level: LocalPickCrowdLevel;
  observedAt: string;
  expiresAt: string;
  isSynthetic: boolean;
  isDemo: boolean;
  isPublished: boolean;
}

export interface LocalPickExperienceInput {
  id: number;
  slug: string;
  title: string;
  description: string;
  host: LocalPickHost;
  verification: LocalPickHostVerification | null;
  category: LocalPickCategory;
  tags: readonly LocalPickTag[];
  area: string;
  city: string;
  state?: SupportedStateId | null;
  district?: string | null;
  address?: string | null;
  sensitive: boolean;
  publicLatitude: number | null;
  publicLongitude: number | null;
  areaCentroidLatitude: number;
  areaCentroidLongitude: number;
  costInr: number | null;
  costIncludes: string;
  durationMin: number | null;
  status: LocalPickListingStatus;
  capacity: number | null;
  offPeak: string;
  publicMeeting: string;
  officialWebsite?: string | null;
  openingHours?: string | null;
  imageUrl?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  sourceType?: LocalPickSourceType | null;
  verifiedAt?: string | null;
  dataStatus?: LocalPickDataStatus;
  reviews: readonly LocalPickReview[];
  crowdObservations: readonly LocalPickCrowdObservation[];
  /**
   * Optional precomputed straight-line distance in metres (e.g., from PostGIS).
   * Ignored for public output whenever `sensitive === true`.
   */
  precomputedDistanceMeters?: number | null;
  isSynthetic: boolean;
  isDemo: boolean;
  isPublished: boolean;
}

export interface LocalPickSearchFilters {
  query: string;
  area: string;
  categorySlug: string;
  selectedTagIds: number[];
  maxBudgetInr: number | null;
  maxDurationMin: number | null;
  crowdPreference: LocalPickCrowdLevel;
  verifiedOnly: boolean;
  originLat: number;
  originLng: number;
  radiusMeters: number | null;
  asOf: string;
  dataset?: LocalPickDatasetFilter;
  state?: LocalPickStateFilter;
}

export interface LocalPickScoreBreakdown {
  authenticity: number;
  interestMatch: number;
  crowdScore: number | null;
  hostCredibility: number;
  budgetMatch: number;
  distanceScore: number;
  weightDenominator: 0.85 | 1;
  crowdRenormalized: boolean;
  totalScore: number;
  disclaimer: string;
}

export interface LocalPickReviewSummary {
  totalCount: number;
  localCount: number;
  visitorCount: number;
  averageRating: number | null;
  lowVolumeNote: string | null;
  selfReportedDisclaimer: string;
}

export interface LocalPickPublicExperience {
  id: number;
  slug: string;
  title: string;
  description: string;
  area: string;
  city: string;
  state: SupportedStateId | null;
  district: string | null;
  address: string | null;
  sensitive: boolean;
  publicLatitude: number | null;
  publicLongitude: number | null;
  areaCentroidLatitude: number;
  areaCentroidLongitude: number;
  coordinateDisclosure: "public_meeting_point" | "generalized_area_only";
  distanceKm: number | null;
  costInr: number | null;
  costIncludes: string;
  durationMin: number | null;
  capacity: number | null;
  offPeak: string;
  publicMeeting: string;
  officialWebsite: string | null;
  openingHours: string | null;
  imageUrl: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  sourceType: LocalPickSourceType;
  verifiedAt: string | null;
  dataStatus: LocalPickDataStatus;
  category: LocalPickCategory;
  tags: LocalPickTag[];
  host: Pick<LocalPickHost, "id" | "slug" | "displayName" | "bio" | "homeArea">;
  verificationState: LocalPickVerificationState;
  verificationLabel: string;
  verificationEvidenceType: string | null;
  verificationVerifiedAt: string | null;
  verificationExpiresAt: string | null;
  crowdLevel: LocalPickEffectiveCrowd;
  crowdObservedAt: string | null;
  crowdExpiresAt: string | null;
  reviewSummary: LocalPickReviewSummary;
  score: LocalPickScoreBreakdown;
  reason: string;
  isSynthetic: boolean;
  isDemo: boolean;
  provenance: DataProvenance;
  provenanceMeta: ProvenanceMetadata;
}

export interface LocalPickPreferencesInput {
  preferredCity: string;
  preferredArea: string | null;
  preferredTagIds: number[];
  maxBudgetInr: number | null;
  maxDurationMin: number | null;
  crowdPreference: LocalPickCrowdLevel;
  verifiedOnly: boolean;
  radiusMeters: number;
}

export interface LocalPickCrowdInput {
  level: LocalPickCrowdLevel;
  observedAt?: string;
}

export interface LocalPickReviewInput {
  reviewerType: LocalPickReviewerType;
  rating: number;
  comment: string;
}

export interface LocalPickHostSubmissionInput {
  hostId: number;
  title: string;
  area: string;
  description: string;
  costInr: number;
  durationMin: number;
  sensitive: boolean;
  publicMeeting: string;
  offPeak: string;
  capacity: number | null;
  evidenceSummary: string;
}

export interface LocalPickSubmissionReviewInput {
  status: "approved" | "rejected";
  reviewerNotes: string;
}

export type LocalPickSpatialEngine = "postgis" | "haversine_fallback" | "client_haversine";

export interface LocalPickHostRow {
  id: number;
  slug: string;
  owner_user_id?: string | null;
  display_name: string;
  bio: string;
  home_area: string;
  is_synthetic: boolean;
  is_demo: boolean;
  is_published: boolean;
}

export interface LocalPickHostVerificationRow {
  host_id: number;
  evidence_type: string;
  status: LocalPickVerificationRecordStatus;
  verified_at: string;
  expires_at: string;
  reviewer_label: string;
  is_synthetic: boolean;
  is_demo: boolean;
  is_published: boolean;
}

export interface LocalPickCategoryRow {
  id: number;
  slug: string;
  name: string;
}

export interface LocalPickTagRow {
  id: number;
  slug: string;
  name: string;
  is_cultural: boolean;
}

export interface LocalPickExperienceRow {
  id: number;
  slug: string;
  title: string;
  description: string;
  host_id: number;
  category_id: number;
  area: string;
  city: string;
  state?: SupportedStateId | null;
  district?: string | null;
  address?: string | null;
  sensitive: boolean;
  public_latitude: number | null;
  public_longitude: number | null;
  area_centroid_latitude: number;
  area_centroid_longitude: number;
  cost_inr: number | string | null;
  cost_includes: string;
  duration_min: number | null;
  status: LocalPickListingStatus;
  capacity: number | null;
  off_peak: string;
  public_meeting: string;
  official_website?: string | null;
  opening_hours?: string | null;
  image_url?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  source_type?: LocalPickSourceType | null;
  verified_at?: string | null;
  data_status?: LocalPickDataStatus | null;
  is_synthetic: boolean;
  is_demo: boolean;
  is_published: boolean;
}

export interface LocalPickExperienceTagRow {
  experience_id: number;
  tag_id: number;
}

export interface LocalPickReviewRow {
  id: number;
  experience_id: number;
  user_id?: string | null;
  reviewer_type: LocalPickReviewerType;
  reviewer_type_verified: boolean;
  rating: number;
  comment: string;
  is_synthetic: boolean;
  is_demo: boolean;
  is_published: boolean;
  created_at?: string;
}

export interface LocalPickCrowdObservationRow {
  id: number;
  experience_id: number;
  observer_user_id?: string | null;
  level: LocalPickCrowdLevel;
  observed_at: string;
  expires_at: string;
  is_synthetic: boolean;
  is_demo: boolean;
  is_published: boolean;
}

export interface LocalPickNearbyRpcRow {
  id: number;
  distance_meters: number | null;
  spatial_engine: "postgis" | "haversine_fallback";
}

export interface LocalPickUserPreferencesRow {
  user_id: string;
  preferred_city: string;
  preferred_area: string | null;
  preferred_tag_ids: number[];
  max_budget_inr: number | string | null;
  max_duration_min: number | null;
  crowd_preference: LocalPickCrowdLevel;
  verified_only: boolean;
  radius_meters: number;
  updated_at: string;
}

export interface LocalPickSavedExperienceRow {
  id: string;
  user_id: string | null;
  experience_id: number;
  is_demo: boolean;
  created_at: string;
}

export interface LocalPickHostSubmissionRow {
  id: number;
  host_id: number;
  submitted_by_user_id: string | null;
  details: Record<string, unknown>;
  evidence_details: Record<string, unknown>;
  status: LocalPickSubmissionStatus;
  reviewer_notes: string;
  reviewed_by_user_id: string | null;
  reviewed_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface LocalPickCatalogData {
  experiences: LocalPickExperienceInput[];
  categories: LocalPickCategory[];
  tags: LocalPickTag[];
  areas: string[];
  spatialEngine: LocalPickSpatialEngine;
}

export interface LocalPickCatalogResponse {
  experiences: LocalPickPublicExperience[];
  categories: LocalPickCategory[];
  tags: LocalPickTag[];
  areas: string[];
  totalCount: number;
  evaluatedAt: string;
  spatialEngine: LocalPickSpatialEngine;
  filters: LocalPickSearchFilters;
}

export interface LocalPickDetailResponse {
  experience: LocalPickPublicExperience;
  reviews: LocalPickReview[];
  crowdHistory: LocalPickCrowdObservation[];
  evaluatedAt: string;
}

export interface LocalPickPreferencesRecord extends LocalPickPreferencesInput {
  userId: string;
  updatedAt: string | null;
}

export interface LocalPickSavedExperienceItem {
  id: string;
  experienceId: number;
  createdAt: string;
  experience: LocalPickPublicExperience | null;
}

export interface LocalPickHostSubmissionRecord {
  id: number;
  hostId: number;
  submittedByUserId: string | null;
  details: Record<string, unknown>;
  evidenceDetails: Record<string, unknown>;
  status: LocalPickSubmissionStatus;
  reviewerNotes: string;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}
