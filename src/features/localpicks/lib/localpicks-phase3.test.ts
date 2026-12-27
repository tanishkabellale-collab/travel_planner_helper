import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { GET as getLocalPicksRoute } from "@/app/api/localpicks/route";
import { PATCH as patchSubmissionRoute } from "@/app/api/localpicks/submissions/[id]/route";
import {
  createHostSubmission,
  deleteUserReview,
  getLocalPickDetail,
  getUserLocalPickPreferences,
  listHostSubmissions,
  listUserSavedExperiences,
  mapLocalPicksSupabaseError,
  queryRankedLocalPicks,
  removeUserSavedExperience,
  reviewHostSubmission,
  type SupabaseClientLike,
  type SupabaseFilterBuilderLike,
  type SupabaseQueryBuilderLike,
  type SupabaseQueryResult,
  saveUserExperience,
  submitCrowdObservation,
  submitExperienceReview,
  upsertUserLocalPickPreferences,
} from "@/features/localpicks/lib/localpicks-repository";
import {
  parseLocalPickSearchParams,
  validateSubmissionReviewInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { AppError } from "@/lib/errors";

function makeUser(id: string, role?: string): User {
  return {
    id,
    aud: "authenticated",
    role: "authenticated",
    email: `${id}@example.com`,
    app_metadata: role ? { role } : {},
    user_metadata: {},
    created_at: "2026-12-25T00:00:00Z",
  } as User;
}

type FilterFn = (row: Record<string, unknown>) => boolean;

function createMockQueryBuilder(
  table: string,
  db: Record<string, Record<string, unknown>[]>,
  currentUser: User | null,
  onWrite?: (op: string, table: string, payload: Record<string, unknown> | null) => void,
): SupabaseQueryBuilderLike & SupabaseFilterBuilderLike {
  const filters: FilterFn[] = [];
  let insertPayload: Record<string, unknown> | null = null;
  let updatePayload: Record<string, unknown> | null = null;
  let upsertPayload: Record<string, unknown> | null = null;
  let mode: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  let consumedByTerminal = false;

  function executeRows(): SupabaseQueryResult {
    const rows = db[table] ?? [];
    if (mode === "insert" && insertPayload) {
      if (table === "localpicks_saved_experiences") {
        const dup = rows.find(
          (r) =>
            r.user_id === insertPayload?.user_id &&
            r.experience_id === insertPayload?.experience_id,
        );
        if (dup) {
          return {
            data: [],
            error: { code: "23505", message: "duplicate key value violates unique constraint" },
          };
        }
      }
      const created = {
        id:
          table === "localpicks_saved_experiences" ? `save-${rows.length + 1}` : rows.length + 100,
        created_at: "2026-12-26T10:00:00Z",
        updated_at: "2026-12-26T10:00:00Z",
        ...insertPayload,
      };
      rows.push(created);
      return { data: [created], error: null };
    }

    if (mode === "upsert" && upsertPayload) {
      const idx = rows.findIndex((r) => r.user_id === upsertPayload?.user_id);
      const saved = {
        ...upsertPayload,
        updated_at: "2026-12-26T10:00:00Z",
      };
      if (idx >= 0) {
        rows[idx] = saved;
      } else {
        rows.push(saved);
      }
      return { data: [saved], error: null };
    }

    if (mode === "update" && updatePayload) {
      const matched = rows.filter((r) => filters.every((fn) => fn(r)));
      for (const row of matched) {
        Object.assign(row, updatePayload, { updated_at: "2026-12-26T10:00:00Z" });
      }
      return { data: matched, error: null };
    }

    if (mode === "delete") {
      const remaining: Record<string, unknown>[] = [];
      const removed: Record<string, unknown>[] = [];
      for (const row of rows) {
        if (filters.every((fn) => fn(row))) {
          removed.push(row);
        } else {
          remaining.push(row);
        }
      }
      db[table] = remaining;
      return { data: removed, error: null };
    }

    let selected = rows.filter((r) => filters.every((fn) => fn(r)));
    if (table === "localpicks_host_submissions" && currentUser?.app_metadata?.role !== "admin") {
      selected = selected.filter((r) => r.submitted_by_user_id === currentUser?.id);
    }
    return { data: selected, error: null };
  }

  const deferredPromise = new Promise<SupabaseQueryResult>((resolve) => {
    queueMicrotask(() => {
      if (!consumedByTerminal) {
        resolve(executeRows());
      }
    });
  });

  const builder = Object.assign(deferredPromise, {
    select(_cols?: string) {
      return builder;
    },
    eq(col: string, val: unknown) {
      filters.push((row) => row[col] === val);
      return builder;
    },
    order(_col: string, _opts?: { ascending?: boolean }) {
      return builder;
    },
    insert(payload: Record<string, unknown>) {
      mode = "insert";
      insertPayload = payload;
      onWrite?.("insert", table, payload);
      return builder;
    },
    update(payload: Record<string, unknown>) {
      mode = "update";
      updatePayload = payload;
      onWrite?.("update", table, payload);
      return builder;
    },
    upsert(payload: Record<string, unknown>, _opts?: { onConflict?: string }) {
      mode = "upsert";
      upsertPayload = payload;
      onWrite?.("upsert", table, payload);
      return builder;
    },
    delete() {
      mode = "delete";
      onWrite?.("delete", table, null);
      return builder;
    },
    async single() {
      consumedByTerminal = true;
      const res = executeRows();
      if (res.error) return { data: null, error: res.error };
      const rows = Array.isArray(res.data) ? res.data : [];
      return { data: rows[0] ?? null, error: null };
    },
    async maybeSingle() {
      consumedByTerminal = true;
      const res = executeRows();
      if (res.error) return { data: null, error: res.error };
      const rows = Array.isArray(res.data) ? res.data : [];
      return { data: rows[0] ?? null, error: null };
    },
  });

  return builder;
}

function createMockDb(user: User | null) {
  const writes: Array<{ op: string; table: string; payload: Record<string, unknown> | null }> = [];
  const db: Record<string, Record<string, unknown>[]> = {
    localpicks_hosts: [
      {
        id: 1,
        slug: "demo-host-01",
        owner_user_id: null,
        display_name: "Demo Host 01",
        bio: "Fictional host",
        home_area: "Pune",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
      {
        id: 11,
        slug: "community-host-11",
        owner_user_id: "host-user-1",
        display_name: "Community Host 11",
        bio: "Real host fixture",
        home_area: "Baner",
        is_synthetic: false,
        is_demo: false,
        is_published: true,
      },
    ],
    localpicks_host_verifications: [
      {
        host_id: 1,
        evidence_type: "demo_admin_review",
        status: "approved",
        verified_at: "2026-12-01T00:00:00Z",
        expires_at: "2027-06-01T00:00:00Z",
        reviewer_label: "Demo Admin Reviewer",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
    ],
    localpicks_categories: [{ id: 1, slug: "craft", name: "Craft", is_published: true }],
    localpicks_tags: [
      { id: 1, slug: "pottery", name: "pottery", is_cultural: false, is_published: true },
      { id: 11, slug: "craft", name: "craft", is_cultural: true, is_published: true },
    ],
    localpicks_experiences: [
      {
        id: 1,
        slug: "clay-wheel-pune-01",
        title: "Clay wheel session — Pune demo",
        description: "Demo pottery",
        host_id: 1,
        category_id: 1,
        area: "Pune",
        city: "Pune",
        sensitive: false,
        public_latitude: 18.522,
        public_longitude: 73.862,
        area_centroid_latitude: 18.522,
        area_centroid_longitude: 73.862,
        cost_inr: "350",
        cost_includes: "Session",
        duration_min: 60,
        status: "approved",
        capacity: 12,
        off_peak: "Weekday mornings",
        public_meeting: "Public meeting spot",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
      {
        id: 5,
        slug: "birding-baner-05",
        title: "Birding introduction — Baner demo",
        description: "Sensitive listing",
        host_id: 1,
        category_id: 1,
        area: "Baner",
        city: "Pune",
        sensitive: true,
        // Even if adversarial mock row passed coords, repository MUST redact them
        public_latitude: 18.562,
        public_longitude: 73.784,
        area_centroid_latitude: 18.56,
        area_centroid_longitude: 73.78,
        cost_inr: 750,
        cost_includes: "Session",
        duration_min: 45,
        status: "approved",
        capacity: 12,
        off_peak: "Weekday mornings",
        public_meeting: "Area only",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
      {
        id: 40,
        slug: "pending-walk-40",
        title: "Pending walk",
        description: "Hidden",
        host_id: 1,
        category_id: 1,
        area: "Baner",
        city: "Pune",
        sensitive: false,
        public_latitude: 18.56,
        public_longitude: 73.782,
        area_centroid_latitude: 18.56,
        area_centroid_longitude: 73.78,
        cost_inr: 250,
        cost_includes: "Session",
        duration_min: 45,
        status: "pending",
        capacity: 12,
        off_peak: "Weekday mornings",
        public_meeting: "Area only",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
    ],
    localpicks_experience_tags: [
      { experience_id: 1, tag_id: 1, is_published: true },
      { experience_id: 1, tag_id: 11, is_published: true },
      { experience_id: 5, tag_id: 11, is_published: true },
    ],
    localpicks_reviews: [
      {
        id: 1,
        experience_id: 1,
        user_id: null,
        reviewer_type: "local",
        reviewer_type_verified: false,
        rating: 5,
        comment: "Demo review",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
    ],
    localpicks_crowd_observations: [
      {
        id: 1,
        experience_id: 1,
        observer_user_id: null,
        level: "low",
        observed_at: "2026-12-26T10:00:00Z",
        expires_at: "2027-01-25T10:00:00Z",
        is_synthetic: true,
        is_demo: true,
        is_published: true,
      },
    ],
    localpicks_user_preferences: [],
    localpicks_saved_experiences: [
      {
        id: "demo-save-1",
        user_id: null,
        demo_traveller_id: "demo-traveller",
        experience_id: 1,
        is_demo: true,
        created_at: "2026-12-25T00:00:00Z",
      },
    ],
    localpicks_host_submissions: [
      {
        id: 1,
        host_id: 11,
        submitted_by_user_id: "host-user-1",
        details: { title: "Host Draft Walk" },
        evidence_details: { evidence_summary: "Local guild ref" },
        status: "pending",
        reviewer_notes: "",
        reviewed_by_user_id: null,
        reviewed_at: null,
        is_demo: false,
        created_at: "2026-12-25T10:00:00Z",
        updated_at: "2026-12-25T10:00:00Z",
      },
    ],
  };

  function asUser(activeUser: User | null): SupabaseClientLike {
    return {
      auth: {
        async getUser() {
          return { data: { user: activeUser }, error: null };
        },
      },
      from(table: string) {
        return createMockQueryBuilder(table, db, activeUser, (op, t, payload) =>
          writes.push({ op, table: t, payload }),
        );
      },
      async rpc(fn: string) {
        if (fn === "get_nearby_localpicks_experiences") {
          return {
            data: [
              { id: 1, distance_meters: 312, spatial_engine: "postgis" },
              // Even if RPC returned a distance for sensitive Exp #5, repository ignores it
              { id: 5, distance_meters: 9999, spatial_engine: "postgis" },
            ],
            error: null,
          };
        }
        return { data: null, error: null };
      },
    };
  }

  return { client: asUser(user), asUser, db, writes };
}

describe("Local Picks Phase 3: Repository, Auth Guards & API Contracts", () => {
  it("maps Supabase errors and unconfigured client safely", async () => {
    const uninitialized = mapLocalPicksSupabaseError({ code: "42P01" }, "load experiences");
    assert.equal(uninitialized.code, "CONFIGURATION_ERROR");
    assert.equal(uninitialized.status, 503);

    const forbidden = mapLocalPicksSupabaseError({ code: "42501" }, "update submission");
    assert.equal(forbidden.code, "FORBIDDEN");
    assert.equal(forbidden.status, 403);

    const conflict = mapLocalPicksSupabaseError({ code: "23505" }, "save experience");
    assert.equal(conflict.code, "CONFLICT");
    assert.equal(conflict.status, 409);

    const filters = parseLocalPickSearchParams(new URLSearchParams());
    await assert.rejects(
      () => queryRankedLocalPicks(filters, { client: null }),
      (err) => err instanceof AppError && err.code === "CONFIGURATION_ERROR" && err.status === 503,
    );
  });

  it("queries catalog with live server time, integrates PostGIS distances, hides pending, and redacts sensitive coords", async () => {
    const { client } = createMockDb(null);
    const liveServerNow = "2026-12-26T15:00:00.000Z";
    const filters = parseLocalPickSearchParams(new URLSearchParams("tags=1,11&dataset=demo"), {
      defaultAsOf: liveServerNow,
    });

    const result = await queryRankedLocalPicks(filters, { client });
    assert.equal(result.evaluatedAt, liveServerNow);
    assert.equal(result.spatialEngine, "postgis");
    assert.equal(result.totalCount, 2);
    assert.equal(
      result.experiences.some((e) => e.id === 40),
      false,
    );

    const sensitive = result.experiences.find((e) => e.id === 5);
    assert.ok(sensitive);
    assert.equal(sensitive.publicLatitude, null);
    assert.equal(sensitive.publicLongitude, null);
    assert.equal(sensitive.distanceKm, null);

    await assert.rejects(
      () => getLocalPickDetail("40", new URLSearchParams(), { client }),
      (err) => err instanceof AppError && err.status === 404,
    );
  });

  it("enforces authentication and ownership across preferences and saved experiences", async () => {
    const anonMock = createMockDb(null);
    await assert.rejects(
      () => getUserLocalPickPreferences({ client: anonMock.client }),
      (err) => err instanceof AppError && err.status === 401,
    );
    await assert.rejects(
      () => listUserSavedExperiences({ client: anonMock.client }),
      (err) => err instanceof AppError && err.status === 401,
    );

    const userMock = createMockDb(makeUser("traveler-1"));
    const defaults = await getUserLocalPickPreferences({ client: userMock.client });
    assert.equal(defaults.userId, "traveler-1");
    assert.equal(defaults.updatedAt, null);

    const savedPrefs = await upsertUserLocalPickPreferences(
      {
        preferredCity: "Pune",
        preferredArea: "Baner",
        preferredTagIds: [11],
        maxBudgetInr: 800,
        maxDurationMin: 90,
        crowdPreference: "low",
        verifiedOnly: true,
        radiusMeters: 10000,
      },
      { client: userMock.client },
    );
    assert.equal(savedPrefs.preferredArea, "Baner");

    // Cannot save pending Exp #40
    await assert.rejects(
      () => saveUserExperience(40, { client: userMock.client }),
      (err) => err instanceof AppError && err.status === 404,
    );

    const saved = await saveUserExperience(1, { client: userMock.client });
    assert.equal(saved.experienceId, 1);

    // Duplicate save maps to 409 CONFLICT
    await assert.rejects(
      () => saveUserExperience(1, { client: userMock.client }),
      (err) => err instanceof AppError && err.status === 409,
    );

    const list = await listUserSavedExperiences({ client: userMock.client });
    assert.equal(list.length, 1);
    assert.equal(list[0]?.experience?.id, 1);

    const removed = await removeUserSavedExperience(1, { client: userMock.client });
    assert.equal(removed.deleted, true);
  });

  it("validates crowd observation windows with live server time and forces unverified community review flags", async () => {
    const fixedNow = new Date("2026-12-26T18:00:00Z");
    const userMock = createMockDb(makeUser("traveler-1"));

    const obs = await submitCrowdObservation(
      "1",
      { level: "moderate" },
      { client: userMock.client, now: () => fixedNow },
    );
    assert.equal(obs.observedAt, "2026-12-26T18:00:00.000Z");
    assert.equal(obs.expiresAt, "2027-01-25T18:00:00.000Z");
    assert.equal(obs.isDemo, false);
    assert.equal(obs.isSynthetic, false);

    await assert.rejects(
      () =>
        submitCrowdObservation(
          "1",
          { level: "low", observedAt: "2026-12-20T00:00:00Z" },
          { client: userMock.client, now: () => fixedNow },
        ),
      (err) => err instanceof AppError && err.status === 400,
    );

    const review = await submitExperienceReview(
      "1",
      { reviewerType: "local", rating: 5, comment: "Great studio." },
      { client: userMock.client },
    );
    assert.equal(review.reviewerTypeVerified, false);
    assert.equal(review.isDemo, false);

    const deleted = await deleteUserReview("1", review.id, { client: userMock.client });
    assert.equal(deleted.deleted, true);
  });

  it("enforces host ownership on submissions and admin JWT role on review decisions", async () => {
    const nonOwnerMock = createMockDb(makeUser("traveler-2"));
    await assert.rejects(
      () =>
        createHostSubmission(
          {
            hostId: 11,
            title: "Unauthorized Walk",
            area: "Baner",
            description: "",
            costInr: 300,
            durationMin: 60,
            sensitive: false,
            publicMeeting: "Gate",
            offPeak: "Mornings",
            capacity: 10,
            evidenceSummary: "Ref",
          },
          { client: nonOwnerMock.client },
        ),
      (err) => err instanceof AppError && err.status === 403,
    );

    // Non-admin cannot approve or reject submissions
    await assert.rejects(
      () =>
        reviewHostSubmission(
          1,
          { status: "approved", reviewerNotes: "Self approve attempt" },
          { client: nonOwnerMock.client },
        ),
      (err) => err instanceof AppError && err.status === 403,
    );

    const hostMock = createMockDb(makeUser("host-user-1"));
    const created = await createHostSubmission(
      {
        hostId: 11,
        title: "Baner Handcraft Trail",
        area: "Baner",
        description: "Walk",
        costInr: 450,
        durationMin: 90,
        sensitive: false,
        publicMeeting: "Baner Plaza",
        offPeak: "Weekday mornings",
        capacity: 12,
        evidenceSummary: "Local artisan letter",
      },
      { client: hostMock.client },
    );
    assert.equal(created.status, "pending");
    assert.equal(created.reviewerNotes, "");
    assert.equal(created.reviewedAt, null);

    const ownSubmissions = await listHostSubmissions({ client: hostMock.client });
    assert.equal(ownSubmissions.length, 2);

    const adminClient = hostMock.asUser(makeUser("admin-1", "admin"));
    const approved = await reviewHostSubmission(
      created.id,
      { status: "approved", reviewerNotes: "Evidence reviewed; listing approval separate." },
      { client: adminClient, now: () => new Date("2026-12-26T19:00:00Z") },
    );
    assert.equal(approved.status, "approved");
    assert.equal(approved.reviewedByUserId, "admin-1");
    assert.equal(approved.reviewedAt, "2026-12-26T19:00:00.000Z");

    assert.throws(() => validateSubmissionReviewInput({ status: "rejected", reviewerNotes: "" }));
  });

  it("returns structured ApiFailure envelopes from Next.js route handlers on bad inputs", async () => {
    const badSearchReq = new NextRequest("http://localhost:3000/api/localpicks?lat=120&lng=73.8");
    const badSearchRes = await getLocalPicksRoute(badSearchReq);
    assert.equal(badSearchRes.status, 400);
    const badSearchJson = (await badSearchRes.json()) as { ok: boolean; error: { code: string } };
    assert.equal(badSearchJson.ok, false);
    assert.equal(badSearchJson.error.code, "BAD_REQUEST");

    const badPatchReq = new Request("http://localhost:3000/api/localpicks/submissions/abc", {
      method: "PATCH",
      body: JSON.stringify({ status: "approved", reviewerNotes: "ok" }),
    });
    const badPatchRes = await patchSubmissionRoute(badPatchReq, {
      params: Promise.resolve({ id: "abc" }),
    });
    assert.equal(badPatchRes.status, 400);
  });
});
