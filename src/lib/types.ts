export type FactStatus = "verified" | "needs_verification" | "unknown";

export type PlaceType =
  | "doctor"
  | "wifi"
  | "charging"
  | "access"
  | "hospital"
  | "cafe"
  | "stay"
  | "transit";

export type UserRole = "user" | "host" | "admin";

export type ReportStatus = "pending" | "approved" | "rejected";

export type FactValue = string | number | boolean | string[] | null;

export interface SourceRecord {
  id: string;
  name: string;
  type: string;
  url: string | null;
  licence: string | null;
  fetched_at: string;
}

export interface FactRecord {
  id: string;
  place_id: string;
  key: string;
  value: FactValue;
  unit: string | null;
  status: FactStatus;
  source_id: string | null;
  source_name: string | null;
  source_url: string | null;
  source_licence: string | null;
  checked_at: string | null;
}

export interface PlaceSummary {
  id: string;
  type: PlaceType;
  name: string;
  address: string | null;
  city: string;
  state: string;
  lat: number;
  lng: number;
  is_demo: boolean;
  external_url?: string | null;
  source_name?: string | null;
  source_licence?: string | null;
  distance_m: number | null;
  overall_status: FactStatus;
  facts: FactRecord[];
  created_at: string;
}

export interface ReportRecord {
  id: string;
  place_id: string;
  place_name: string;
  fact_id: string | null;
  fact_key: string;
  user_id: string | null;
  user_name: string;
  value: FactValue;
  previous_value: FactValue;
  previous_status: FactStatus;
  note: string | null;
  status: ReportStatus;
  created_at: string;
  decision_reason?: string | null;
  reviewed_at?: string | null;
}

export interface VerificationRecord {
  id: string;
  report_id: string;
  admin_id: string;
  decision: "approved" | "rejected";
  reason: string | null;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_id: string;
  action: string;
  table_name: string;
  record_id: string;
  at: string;
}

export interface TripRecord {
  id: string;
  user_id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface SupportCaseRecord {
  id: string;
  user_id: string;
  category: "safety" | "scam" | "data_error" | "account" | "other";
  description: string;
  status: "open" | "in_review" | "resolved";
  created_at: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isDemo: boolean;
}

export interface PlaceQuery {
  type?: PlaceType;
  q?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  filters?: string[];
  sort?: "recommended" | "verified_first" | "distance" | "name";
  page?: number;
  limit?: number;
}

export interface PlaceListResponse {
  items: PlaceSummary[];
  total: number;
  next_page: number | null;
  mode: "demo" | "supabase";
}

export type ApiErrorCode =
  | "invalid_input"
  | "sign_in_required"
  | "not_allowed"
  | "not_found"
  | "rate_limited"
  | "server_error";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}
