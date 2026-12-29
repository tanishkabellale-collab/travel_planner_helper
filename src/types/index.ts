/**
 * Provenance classification for any travel data surfaced by the platform.
 * Must always be attached so simulated or unverified data is never presented as verified.
 */
export type DataProvenance = "verified" | "community-reported" | "simulated" | "unknown";

export interface ProvenanceMetadata {
  provenance: DataProvenance;
  source?: string;
  verifiedAt?: string;
  notes?: string;
}

/**
 * Canonical application error codes shared across API routes, services, and UI boundaries.
 */
export type AppErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "CONFIGURATION_ERROR"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";

export interface AppErrorPayload {
  code: AppErrorCode;
  message: string;
  status: number;
  details?: Record<string, unknown>;
  requestId?: string;
}

export interface ApiMeta {
  timestamp: string;
  provenance?: DataProvenance;
  requestId?: string;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiFailure {
  ok: false;
  error: AppErrorPayload;
  meta: ApiMeta;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type FeatureSlug =
  | "connectivity"
  | "women-safety"
  | "powermap"
  | "verified-care"
  | "menulens"
  | "localpicks"
  | "true-cost"
  | "fair-price"
  | "language-helper"
  | "trip-planner"
  | "verified-reviews"
  | "currency-helper"
  | "crowd-guide"
  | "visa-checker"
  | "flight-assist"
  | "accessibility"
  | "travel-insurance"
  | "solo-companions"
  | "local-transport"
  | "help-now";

export type FeatureStatus = "planned" | "in-progress" | "active";

export interface FeatureDefinition {
  slug: FeatureSlug;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20;
  name: string;
  shortLabel: string;
  description: string;
  plannedRoute: "/connectivity" | `/features/${FeatureSlug}`;
  status: FeatureStatus;
  capabilities: readonly string[];
}
