import type {
  AuditLogRecord,
  AuthSessionUser,
  FactRecord,
  FactStatus,
  PlaceListResponse,
  PlaceQuery,
  PlaceSummary,
  PlaceType,
  ReportRecord,
  SourceRecord,
  SupportCaseRecord,
  TripRecord,
} from "../types";

export interface CreateReportInput {
  place_id: string;
  fact_id?: string | null;
  fact_key: string;
  value: FactRecord["value"];
  note?: string | null;
  user: AuthSessionUser;
}

export interface ReviewReportInput {
  report_id: string;
  decision: "approved" | "rejected";
  reason?: string | null;
  admin: AuthSessionUser;
}

export interface TravelerlyRepository {
  readonly mode: "demo" | "supabase";
  listPlaces(query: PlaceQuery): Promise<PlaceListResponse>;
  getPlaceById(id: string): Promise<PlaceSummary | null>;
  createReport(input: CreateReportInput): Promise<ReportRecord>;
  listReportsByUser(userId: string): Promise<ReportRecord[]>;
  listAdminReports(status?: "pending" | "approved" | "rejected" | "all"): Promise<ReportRecord[]>;
  reviewReport(input: ReviewReportInput): Promise<ReportRecord>;
  listSavedPlaceIds(userId: string): Promise<string[]>;
  savePlace(userId: string, placeId: string): Promise<void>;
  unsavePlace(userId: string, placeId: string): Promise<void>;
  listAuditLogs(): Promise<AuditLogRecord[]>;
  listSources(): Promise<SourceRecord[]>;
  listTripsByUser(userId: string): Promise<TripRecord[]>;
  createTrip(input: {
    user_id: string;
    title: string;
    start_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
  }): Promise<TripRecord>;
  listCasesForUser(user: AuthSessionUser): Promise<SupportCaseRecord[]>;
  createCase(input: {
    user_id: string;
    category: SupportCaseRecord["category"];
    description: string;
  }): Promise<SupportCaseRecord>;
  updatePlace(input: {
    id: string;
    name?: string;
    address?: string | null;
    type?: PlaceType;
    admin_id: string;
  }): Promise<PlaceSummary>;
}

export function computeOverallStatus(facts: FactRecord[]): FactStatus {
  if (facts.length === 0) return "unknown";
  const hasVerified = facts.some((f) => f.status === "verified");
  const hasPending = facts.some((f) => f.status === "needs_verification");
  if (hasVerified && !hasPending) return "verified";
  if (hasVerified || hasPending) return "needs_verification";
  return "unknown";
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isValidPlaceType(value: string): value is PlaceType {
  return [
    "doctor",
    "wifi",
    "charging",
    "access",
    "hospital",
    "cafe",
    "stay",
    "transit",
  ].includes(value);
}
