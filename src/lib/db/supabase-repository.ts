import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditLogRecord,
  AuthSessionUser,
  FactRecord,
  FactStatus,
  PlaceListResponse,
  PlaceQuery,
  PlaceSummary,
  ReportRecord,
  SourceRecord,
  SupportCaseRecord,
  TripRecord,
} from "../types";
import { matchesAllFilters } from "./demo-repository";
import {
  computeOverallStatus,
  isValidPlaceType,
  type CreateReportInput,
  type ReviewReportInput,
  type TravelerlyRepository,
} from "./interface";
import { createSupabaseServerClient } from "./supabase-server";

interface RpcPlaceRow {
  id: string;
  type: string;
  name: string;
  address: string | null;
  city: string;
  state: string;
  lat: number;
  lng: number;
  is_demo: boolean;
  distance_m: number | null;
  created_at: string;
}

interface DbFactRow {
  id: string;
  place_id: string;
  key: string;
  value: FactRecord["value"];
  unit: string | null;
  status: FactStatus;
  source_id: string | null;
  checked_at: string | null;
  sources: { name: string; url: string | null; licence: string | null } | null;
}

function mapDbFact(row: DbFactRow): FactRecord {
  return {
    id: row.id,
    place_id: row.place_id,
    key: row.key,
    value: row.value,
    unit: row.unit,
    status: row.status,
    source_id: row.source_id,
    source_name: row.sources?.name ?? null,
    source_url: row.sources?.url ?? null,
    source_licence: row.sources?.licence ?? null,
    checked_at: row.checked_at,
  };
}

export class SupabaseRepository implements TravelerlyRepository {
  readonly mode = "supabase" as const;

  private async getClient(): Promise<SupabaseClient> {
    const client = await createSupabaseServerClient();
    if (!client) {
      throw new Error("Supabase is not configured.");
    }
    return client;
  }

  async listPlaces(query: PlaceQuery): Promise<PlaceListResponse> {
    const supabase = await this.getClient();
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const { data: placeRows, error } = await supabase.rpc("search_places", {
      p_type: query.type ?? null,
      p_q: query.q ?? null,
      p_lat: query.lat ?? null,
      p_lng: query.lng ?? null,
      p_radius_m: query.radius ?? 50_000,
      p_limit: 100,
    });

    if (error) {
      throw new Error(`DATABASE_ERROR:${error.message}`);
    }

    const rows = (placeRows ?? []) as RpcPlaceRow[];
    const city = query.city?.trim().toLowerCase() ?? "";
    const filteredRows =
      city && city !== "all"
        ? rows.filter((r) => r.city.toLowerCase() === city)
        : rows;

    const ids = filteredRows.map((r) => r.id);
    const factsByPlace = new Map<string, FactRecord[]>();

    if (ids.length > 0) {
      const { data: factRows, error: factErr } = await supabase
        .from("facts")
        .select(
          "id, place_id, key, value, unit, status, source_id, checked_at, sources(name, url, licence)"
        )
        .in("place_id", ids);

      if (factErr) {
        throw new Error(`DATABASE_ERROR:${factErr.message}`);
      }

      for (const raw of (factRows ?? []) as unknown as DbFactRow[]) {
        const mapped = mapDbFact(raw);
        const list = factsByPlace.get(mapped.place_id) ?? [];
        list.push(mapped);
        factsByPlace.set(mapped.place_id, list);
      }
    }

    let items: PlaceSummary[] = filteredRows.map((row) => {
      const facts = (factsByPlace.get(row.id) ?? []).sort((a, b) =>
        a.key.localeCompare(b.key)
      );
      return {
        id: row.id,
        type: isValidPlaceType(row.type) ? row.type : "access",
        name: row.name,
        address: row.address,
        city: row.city,
        state: row.state,
        lat: row.lat,
        lng: row.lng,
        is_demo: row.is_demo,
        distance_m: row.distance_m !== null ? Math.round(row.distance_m) : null,
        overall_status: computeOverallStatus(facts),
        facts,
        created_at: row.created_at,
      };
    });

    if (query.filters && query.filters.length > 0) {
      items = items.filter((p) => matchesAllFilters(p, query.filters!));
    }

    const sortRank = { verified: 0, needs_verification: 1, unknown: 2 };
    if (query.sort === "verified_first") {
      items.sort(
        (a, b) =>
          sortRank[a.overall_status] - sortRank[b.overall_status] ||
          a.name.localeCompare(b.name)
      );
    } else if (query.sort === "distance") {
      items.sort(
        (a, b) =>
          (a.distance_m ?? Number.MAX_SAFE_INTEGER) -
            (b.distance_m ?? Number.MAX_SAFE_INTEGER) ||
          a.name.localeCompare(b.name)
      );
    } else if (query.sort === "name") {
      items.sort((a, b) => a.name.localeCompare(b.name));
    }

    const total = items.length;
    const start = (page - 1) * limit;
    const pageItems = items.slice(start, start + limit);
    const next_page = start + limit < total ? page + 1 : null;

    return { items: pageItems, total, next_page, mode: "supabase" };
  }

  async getPlaceById(id: string): Promise<PlaceSummary | null> {
    const all = await this.listPlaces({ limit: 50, page: 1 });
    return all.items.find((item) => item.id === id) ?? null;
  }

  async createReport(input: CreateReportInput): Promise<ReportRecord> {
    const supabase = await this.getClient();

    const { data: placeRow, error: placeErr } = await supabase
      .from("places")
      .select("id, name")
      .eq("id", input.place_id)
      .maybeSingle();

    if (placeErr) throw new Error(`DATABASE_ERROR:${placeErr.message}`);
    if (!placeRow) throw new Error("NOT_FOUND:Place not found.");

    const { data: factRow } = await supabase
      .from("facts")
      .select("id, value, status")
      .eq("place_id", input.place_id)
      .eq("key", input.fact_key)
      .maybeSingle();

    const { data, error } = await supabase
      .from("reports")
      .insert({
        place_id: input.place_id,
        fact_id: input.fact_id ?? factRow?.id ?? null,
        fact_key: input.fact_key,
        user_id: input.user.id,
        value: input.value,
        note: input.note?.trim() || null,
        status: "pending",
      })
      .select("id, place_id, fact_id, fact_key, user_id, value, note, status, created_at")
      .single();

    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);

    return {
      id: data.id,
      place_id: data.place_id,
      place_name: placeRow.name,
      fact_id: data.fact_id,
      fact_key: data.fact_key,
      user_id: data.user_id,
      user_name: input.user.name,
      value: data.value,
      previous_value: factRow?.value ?? null,
      previous_status: (factRow?.status as FactStatus | undefined) ?? "unknown",
      note: data.note,
      status: data.status,
      created_at: data.created_at,
    };
  }

  async listReportsByUser(userId: string): Promise<ReportRecord[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("reports")
      .select(
        "id, place_id, fact_id, fact_key, user_id, value, note, status, created_at, places(name), facts(value, status), profiles(name)"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return this.mapReportRows((data ?? []) as Record<string, unknown>[]);
  }

  async listAdminReports(
    status: "pending" | "approved" | "rejected" | "all" = "pending"
  ): Promise<ReportRecord[]> {
    const supabase = await this.getClient();
    let req = supabase
      .from("reports")
      .select(
        "id, place_id, fact_id, fact_key, user_id, value, note, status, created_at, places(name), facts(value, status), profiles(name), verifications(reason, created_at)"
      )
      .order("created_at", { ascending: false });

    if (status !== "all") {
      req = req.eq("status", status);
    }

    const { data, error } = await req;
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return this.mapReportRows((data ?? []) as Record<string, unknown>[]);
  }

  private mapReportRows(rows: Record<string, unknown>[]): ReportRecord[] {
    return rows.map((row) => {
      const places = row.places as { name?: string } | null;
      const facts = row.facts as { value?: FactRecord["value"]; status?: FactStatus } | null;
      const profiles = row.profiles as { name?: string } | null;
      const verifications = Array.isArray(row.verifications)
        ? (row.verifications[0] as { reason?: string | null; created_at?: string | null } | undefined)
        : (row.verifications as { reason?: string | null; created_at?: string | null } | null | undefined);

      return {
        id: String(row.id),
        place_id: String(row.place_id),
        place_name: places?.name ?? "Unknown place",
        fact_id: row.fact_id ? String(row.fact_id) : null,
        fact_key: String(row.fact_key),
        user_id: row.user_id ? String(row.user_id) : null,
        user_name: profiles?.name || "Traveller",
        value: (row.value ?? null) as FactRecord["value"],
        previous_value: facts?.value ?? null,
        previous_status: facts?.status ?? "unknown",
        note: row.note ? String(row.note) : null,
        status: row.status as ReportRecord["status"],
        created_at: String(row.created_at),
        decision_reason: verifications?.reason ?? null,
        reviewed_at: verifications?.created_at ?? null,
      };
    });
  }

  async reviewReport(input: ReviewReportInput): Promise<ReportRecord> {
    const supabase = await this.getClient();
    const { error } = await supabase.rpc("review_report", {
      p_report_id: input.report_id,
      p_decision: input.decision,
      p_reason: input.reason ?? null,
    });

    if (error) {
      if (error.code === "42501") throw new Error("NOT_ALLOWED:Admin access required.");
      if (error.code === "P0002") throw new Error("NOT_FOUND:Report not found.");
      throw new Error(`INVALID_INPUT:${error.message}`);
    }

    const updated = await this.listAdminReports("all");
    const found = updated.find((r) => r.id === input.report_id);
    if (!found) throw new Error("NOT_FOUND:Report not found after review.");
    return found;
  }

  async listSavedPlaceIds(userId: string): Promise<string[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("saved_places")
      .select("place_id")
      .eq("user_id", userId);

    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return (data ?? []).map((row) => String(row.place_id));
  }

  async savePlace(userId: string, placeId: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from("saved_places")
      .upsert({ user_id: userId, place_id: placeId }, { onConflict: "user_id,place_id" });
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
  }

  async unsavePlace(userId: string, placeId: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from("saved_places")
      .delete()
      .eq("user_id", userId)
      .eq("place_id", placeId);
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
  }

  async listAuditLogs(): Promise<AuditLogRecord[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("audit_log")
      .select("id, actor_id, action, table_name, record_id, at")
      .order("at", { ascending: false })
      .limit(50);
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return (data ?? []) as AuditLogRecord[];
  }

  async listSources(): Promise<SourceRecord[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("sources")
      .select("id, name, type, url, licence, fetched_at")
      .order("fetched_at", { ascending: false });
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return (data ?? []) as SourceRecord[];
  }

  async listTripsByUser(userId: string): Promise<TripRecord[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("trips")
      .select("id, user_id, title, start_date, end_date, notes, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return (data ?? []) as TripRecord[];
  }

  async createTrip(input: {
    user_id: string;
    title: string;
    start_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
  }): Promise<TripRecord> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("trips")
      .insert({
        user_id: input.user_id,
        title: input.title,
        start_date: input.start_date ?? null,
        end_date: input.end_date ?? null,
        notes: input.notes ?? null,
      })
      .select("id, user_id, title, start_date, end_date, notes, created_at")
      .single();
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return data as TripRecord;
  }

  async listCasesForUser(user: AuthSessionUser): Promise<SupportCaseRecord[]> {
    const supabase = await this.getClient();
    let req = supabase
      .from("cases")
      .select("id, user_id, category, description, status, created_at")
      .order("created_at", { ascending: false });
    if (user.role !== "admin") {
      req = req.eq("user_id", user.id);
    }
    const { data, error } = await req;
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return (data ?? []) as SupportCaseRecord[];
  }

  async createCase(input: {
    user_id: string;
    category: SupportCaseRecord["category"];
    description: string;
  }): Promise<SupportCaseRecord> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("cases")
      .insert({
        user_id: input.user_id,
        category: input.category,
        description: input.description,
        status: "open",
      })
      .select("id, user_id, category, description, status, created_at")
      .single();
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);
    return data as SupportCaseRecord;
  }

  async updatePlace(input: {
    id: string;
    name?: string;
    address?: string | null;
    type?: PlaceSummary["type"];
    admin_id: string;
  }): Promise<PlaceSummary> {
    const supabase = await this.getClient();
    const patch: Record<string, string | null> = {};
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.address !== undefined) patch.address = input.address?.trim() ?? null;
    if (input.type !== undefined) patch.type = input.type;

    const { error } = await supabase.from("places").update(patch).eq("id", input.id);
    if (error) throw new Error(`DATABASE_ERROR:${error.message}`);

    await supabase.from("audit_log").insert({
      actor_id: input.admin_id,
      action: "edit_place",
      table_name: "places",
      record_id: input.id,
    });

    const updated = await this.getPlaceById(input.id);
    if (!updated) throw new Error("NOT_FOUND:Place not found after update.");
    return updated;
  }
}
