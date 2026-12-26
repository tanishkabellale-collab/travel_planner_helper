import { EXPLORE_FILTERS, FACT_KEY_MAP } from "../constants";
import type {
  AuditLogRecord,
  AuthSessionUser,
  FactRecord,
  PlaceListResponse,
  PlaceQuery,
  PlaceSummary,
  ReportRecord,
  SourceRecord,
  SupportCaseRecord,
  TripRecord,
  VerificationRecord,
} from "../types";
import {
  computeOverallStatus,
  haversineMeters,
  type CreateReportInput,
  type ReviewReportInput,
  type TravelerlyRepository,
} from "./interface";
import {
  DEMO_FACTS,
  DEMO_INITIAL_REPORTS,
  DEMO_PLACES,
  DEMO_SOURCES,
  type SeedPlaceRow,
} from "./seed-data";
import osmPlacesRaw from "./osm-pune-places.json";

interface ExtendedSeedPlace extends SeedPlaceRow {
  external_url?: string | null;
  source_name?: string | null;
  source_licence?: string | null;
}

const OSM_SOURCE: SourceRecord = {
  id: "10000000-0000-4000-8000-000000000004",
  name: "OpenStreetMap (Overpass API)",
  type: "osm_import",
  url: "https://www.openstreetmap.org/copyright",
  licence: "ODbL",
  fetched_at: "2026-12-26T13:10:34Z",
};

function loadOsmSeedData(): { places: ExtendedSeedPlace[]; facts: FactRecord[] } {
  const places: ExtendedSeedPlace[] = [];
  const facts: FactRecord[] = [];
  const rows = osmPlacesRaw as Array<{
    id: string;
    type: SeedPlaceRow["type"];
    name: string;
    address: string | null;
    city: string;
    state: string;
    lat: number;
    lng: number;
    external_url: string;
    source: string;
    licence: string;
    facts: Array<{ key: string; value: FactRecord["value"]; unit: string | null; status: FactRecord["status"] }>;
  }>;

  for (const row of rows) {
    places.push({
      id: row.id,
      type: row.type,
      name: row.name,
      address: row.address ?? "",
      city: row.city,
      state: row.state,
      lat: row.lat,
      lng: row.lng,
      is_demo: false,
      external_url: row.external_url,
      source_name: row.source,
      source_licence: row.licence,
      created_at: OSM_SOURCE.fetched_at,
    });
    // Zero invented facts — preserve exact OSM-derived status ('needs_verification' or 'unknown').
    for (const f of row.facts) {
      facts.push({
        id: `${row.id}:${f.key}`,
        place_id: row.id,
        key: f.key,
        value: f.value,
        unit: f.unit,
        status: f.status === "verified" ? "needs_verification" : f.status,
        source_id: f.status === "unknown" ? null : OSM_SOURCE.id,
        source_name: f.status === "unknown" ? null : row.source,
        source_url: f.status === "unknown" ? null : row.external_url,
        source_licence: f.status === "unknown" ? null : row.licence,
        checked_at: null,
      });
    }
  }
  return { places, facts };
}

interface DemoStoreState {
  sources: SourceRecord[];
  places: ExtendedSeedPlace[];
  facts: FactRecord[];
  reports: ReportRecord[];
  verifications: VerificationRecord[];
  savedByUser: Map<string, Set<string>>;
  auditLogs: AuditLogRecord[];
  trips: TripRecord[];
  cases: SupportCaseRecord[];
}

function createInitialStore(): DemoStoreState {
  const osm = loadOsmSeedData();
  return {
    sources: [...DEMO_SOURCES.map((s) => ({ ...s })), { ...OSM_SOURCE }],
    places: [...DEMO_PLACES.map((p) => ({ ...p })), ...osm.places],
    facts: [
      ...DEMO_FACTS.map((f) => ({
        ...f,
        value: Array.isArray(f.value) ? [...f.value] : f.value,
      })),
      ...osm.facts,
    ],
    reports: DEMO_INITIAL_REPORTS.map((r) => ({ ...r })),
    verifications: [],
    savedByUser: new Map<string, Set<string>>(),
    auditLogs: [],
    trips: [],
    cases: [],
  };
}

const globalForDemo = globalThis as typeof globalThis & {
  __travelerlyDemoStore?: DemoStoreState;
};

function getStore(): DemoStoreState {
  if (!globalForDemo.__travelerlyDemoStore) {
    globalForDemo.__travelerlyDemoStore = createInitialStore();
  }
  return globalForDemo.__travelerlyDemoStore;
}

export function resetDemoStoreForTests(): void {
  globalForDemo.__travelerlyDemoStore = createInitialStore();
}

function buildPlaceSummary(
  place: ExtendedSeedPlace,
  facts: FactRecord[],
  lat?: number,
  lng?: number
): PlaceSummary {
  const placeFacts = facts
    .filter((f) => f.place_id === place.id)
    .map((f) => ({ ...f, value: Array.isArray(f.value) ? [...f.value] : f.value }))
    .sort((a, b) => a.key.localeCompare(b.key));

  const distance_m =
    lat !== undefined && lng !== undefined
      ? Math.round(haversineMeters(lat, lng, place.lat, place.lng))
      : null;

  return {
    id: place.id,
    type: place.type,
    name: place.name,
    address: place.address,
    city: place.city,
    state: place.state,
    lat: place.lat,
    lng: place.lng,
    is_demo: place.is_demo,
    external_url: place.external_url ?? null,
    source_name: place.source_name ?? null,
    source_licence: place.source_licence ?? null,
    distance_m,
    overall_status: place.is_demo
      ? computeOverallStatus(placeFacts)
      : placeFacts.length === 0
        ? "needs_verification"
        : computeOverallStatus(placeFacts),
    facts: placeFacts,
    created_at: place.created_at,
  };
}

/**
 * Trust rule: Filters strictly match KNOWN facts only (status !== 'unknown' and value !== null).
 */
export function matchesAllFilters(
  place: PlaceSummary,
  filterIds: string[]
): boolean {
  if (filterIds.length === 0) return true;
  return filterIds.every((id) => {
    const def = EXPLORE_FILTERS.find((f) => f.id === id);
    if (!def) return true;
    const fact = place.facts.find((f) => f.key === def.factKey);
    if (!fact || fact.status === "unknown" || fact.value === null) {
      return false;
    }
    return def.match(fact.value);
  });
}

export class DemoRepository implements TravelerlyRepository {
  readonly mode = "demo" as const;

  async listPlaces(query: PlaceQuery): Promise<PlaceListResponse> {
    const store = getStore();
    const q = query.q?.trim().toLowerCase() ?? "";
    const city = query.city?.trim().toLowerCase() ?? "";
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    let items = store.places.map((p) =>
      buildPlaceSummary(p, store.facts, query.lat, query.lng)
    );

    if (query.type) {
      items = items.filter((p) => p.type === query.type);
    }
    if (city && city !== "all") {
      items = items.filter((p) => p.city.toLowerCase() === city);
    }
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.address ?? "").toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.state.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.facts.some(
            (f) =>
              f.status !== "unknown" &&
              String(f.value ?? "").toLowerCase().includes(q)
          )
      );
    }
    if (query.lat !== undefined && query.lng !== undefined && query.radius) {
      items = items.filter(
        (p) => p.distance_m !== null && p.distance_m <= query.radius!
      );
    }
    if (query.filters && query.filters.length > 0) {
      items = items.filter((p) => matchesAllFilters(p, query.filters!));
    }

    const sortRank = { verified: 0, needs_verification: 1, unknown: 2 };
    switch (query.sort) {
      case "verified_first":
        items.sort(
          (a, b) =>
            sortRank[a.overall_status] - sortRank[b.overall_status] ||
            a.name.localeCompare(b.name)
        );
        break;
      case "distance":
        items.sort(
          (a, b) =>
            (a.distance_m ?? Number.MAX_SAFE_INTEGER) -
              (b.distance_m ?? Number.MAX_SAFE_INTEGER) ||
            a.name.localeCompare(b.name)
        );
        break;
      case "name":
        items.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        items.sort(
          (a, b) =>
            sortRank[a.overall_status] - sortRank[b.overall_status] ||
            (a.distance_m ?? 0) - (b.distance_m ?? 0) ||
            a.name.localeCompare(b.name)
        );
    }

    const total = items.length;
    const start = (page - 1) * limit;
    const pageItems = items.slice(start, start + limit);
    const next_page = start + limit < total ? page + 1 : null;

    return { items: pageItems, total, next_page, mode: "demo" };
  }

  async getPlaceById(id: string): Promise<PlaceSummary | null> {
    const store = getStore();
    const place = store.places.find((p) => p.id === id);
    if (!place) return null;
    return buildPlaceSummary(place, store.facts);
  }

  async createReport(input: CreateReportInput): Promise<ReportRecord> {
    const store = getStore();
    const place = store.places.find((p) => p.id === input.place_id);
    if (!place) {
      throw new Error("NOT_FOUND:Place not found.");
    }

    const existingFact = store.facts.find(
      (f) =>
        f.place_id === input.place_id &&
        (input.fact_id ? f.id === input.fact_id : f.key === input.fact_key)
    );

    const report: ReportRecord = {
      id: crypto.randomUUID(),
      place_id: place.id,
      place_name: place.name,
      fact_id: existingFact?.id ?? null,
      fact_key: input.fact_key,
      user_id: input.user.id,
      user_name: input.user.name,
      value: Array.isArray(input.value) ? [...input.value] : input.value,
      previous_value: existingFact?.value ?? null,
      previous_status: existingFact?.status ?? "unknown",
      note: input.note?.trim() || null,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    // Trust rule: A user report NEVER overwrites a verified fact before admin approval.
    store.reports.unshift(report);
    return { ...report };
  }

  async listReportsByUser(userId: string): Promise<ReportRecord[]> {
    const store = getStore();
    return store.reports
      .filter((r) => r.user_id === userId)
      .map((r) => ({ ...r }));
  }

  async listAdminReports(
    status: "pending" | "approved" | "rejected" | "all" = "pending"
  ): Promise<ReportRecord[]> {
    const store = getStore();
    const rows =
      status === "all"
        ? store.reports
        : store.reports.filter((r) => r.status === status);
    return rows.map((r) => ({ ...r }));
  }

  async reviewReport(input: ReviewReportInput): Promise<ReportRecord> {
    const store = getStore();
    const report = store.reports.find((r) => r.id === input.report_id);
    if (!report) {
      throw new Error("NOT_FOUND:Report not found.");
    }
    if (report.status !== "pending") {
      throw new Error("INVALID_INPUT:This report has already been reviewed.");
    }

    const now = new Date().toISOString();
    report.status = input.decision;
    report.decision_reason = input.reason?.trim() || null;
    report.reviewed_at = now;

    store.verifications.push({
      id: crypto.randomUUID(),
      report_id: report.id,
      admin_id: input.admin.id,
      decision: input.decision,
      reason: report.decision_reason,
      created_at: now,
    });

    if (input.decision === "approved") {
      const verifiedSource =
        store.sources.find((s) => s.type === "community_verified") ??
        store.sources[0]!;

      let targetFact = store.facts.find(
        (f) => f.place_id === report.place_id && f.key === report.fact_key
      );

      if (targetFact) {
        targetFact.value = Array.isArray(report.value)
          ? [...report.value]
          : report.value;
        targetFact.status = "verified";
        targetFact.source_id = verifiedSource.id;
        targetFact.source_name = verifiedSource.name;
        targetFact.source_url = verifiedSource.url;
        targetFact.source_licence = verifiedSource.licence;
        targetFact.checked_at = now;
      } else {
        const meta = FACT_KEY_MAP.get(report.fact_key);
        targetFact = {
          id: crypto.randomUUID(),
          place_id: report.place_id,
          key: report.fact_key,
          value: Array.isArray(report.value) ? [...report.value] : report.value,
          unit: meta?.unit ?? null,
          status: "verified",
          source_id: verifiedSource.id,
          source_name: verifiedSource.name,
          source_url: verifiedSource.url,
          source_licence: verifiedSource.licence,
          checked_at: now,
        };
        store.facts.push(targetFact);
      }

      store.auditLogs.unshift({
        id: crypto.randomUUID(),
        actor_id: input.admin.id,
        action: "approve_report",
        table_name: "facts",
        record_id: targetFact.id,
        at: now,
      });
    } else {
      store.auditLogs.unshift({
        id: crypto.randomUUID(),
        actor_id: input.admin.id,
        action: "reject_report",
        table_name: "reports",
        record_id: report.id,
        at: now,
      });
    }

    return { ...report };
  }

  async listSavedPlaceIds(userId: string): Promise<string[]> {
    const store = getStore();
    return Array.from(store.savedByUser.get(userId) ?? []);
  }

  async savePlace(userId: string, placeId: string): Promise<void> {
    const store = getStore();
    if (!store.places.some((p) => p.id === placeId)) {
      throw new Error("NOT_FOUND:Place not found.");
    }
    const existing = store.savedByUser.get(userId) ?? new Set<string>();
    existing.add(placeId);
    store.savedByUser.set(userId, existing);
  }

  async unsavePlace(userId: string, placeId: string): Promise<void> {
    const store = getStore();
    store.savedByUser.get(userId)?.delete(placeId);
  }

  async listAuditLogs(): Promise<AuditLogRecord[]> {
    const store = getStore();
    return store.auditLogs.map((a) => ({ ...a }));
  }

  async listSources(): Promise<SourceRecord[]> {
    const store = getStore();
    return store.sources.map((s) => ({ ...s }));
  }

  async listTripsByUser(userId: string): Promise<TripRecord[]> {
    const store = getStore();
    return (store.trips ?? [])
      .filter((t) => t.user_id === userId)
      .map((t) => ({ ...t }));
  }

  async createTrip(input: {
    user_id: string;
    title: string;
    start_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
  }): Promise<TripRecord> {
    const store = getStore();
    if (!store.trips) store.trips = [];
    const trip: TripRecord = {
      id: crypto.randomUUID(),
      user_id: input.user_id,
      title: input.title,
      start_date: input.start_date ?? null,
      end_date: input.end_date ?? null,
      notes: input.notes ?? null,
      created_at: new Date().toISOString(),
    };
    store.trips.unshift(trip);
    return { ...trip };
  }

  async listCasesForUser(user: AuthSessionUser): Promise<SupportCaseRecord[]> {
    const store = getStore();
    const all = store.cases ?? [];
    const rows =
      user.role === "admin"
        ? all
        : all.filter((c) => c.user_id === user.id);
    return rows.map((c) => ({ ...c }));
  }

  async createCase(input: {
    user_id: string;
    category: SupportCaseRecord["category"];
    description: string;
  }): Promise<SupportCaseRecord> {
    const store = getStore();
    if (!store.cases) store.cases = [];
    const record: SupportCaseRecord = {
      id: crypto.randomUUID(),
      user_id: input.user_id,
      category: input.category,
      description: input.description,
      status: "open",
      created_at: new Date().toISOString(),
    };
    store.cases.unshift(record);
    return { ...record };
  }

  async updatePlace(input: {
    id: string;
    name?: string;
    address?: string | null;
    type?: SeedPlaceRow["type"];
    admin_id: string;
  }): Promise<PlaceSummary> {
    const store = getStore();
    const place = store.places.find((p) => p.id === input.id);
    if (!place) throw new Error("NOT_FOUND:Place not found.");
    if (input.name !== undefined) place.name = input.name.trim();
    if (input.address !== undefined) place.address = input.address?.trim() ?? "";
    if (input.type !== undefined) place.type = input.type;

    store.auditLogs.unshift({
      id: crypto.randomUUID(),
      actor_id: input.admin_id,
      action: "edit_place",
      table_name: "places",
      record_id: place.id,
      at: new Date().toISOString(),
    });
    return buildPlaceSummary(place, store.facts);
  }
}
