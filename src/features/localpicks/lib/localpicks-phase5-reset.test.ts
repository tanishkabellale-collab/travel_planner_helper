import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  createLocalPickUrlController,
  SequentialRequestTracker,
} from "@/features/localpicks/lib/localpicks-explorer-state";
import {
  queryRankedLocalPicks,
  type SupabaseClientLike,
  type SupabaseFilterBuilderLike,
  type SupabaseQueryBuilderLike,
  type SupabaseQueryResult,
} from "@/features/localpicks/lib/localpicks-repository";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";
import type { LocalPickListingStatus } from "@/features/localpicks/types";

const SEED_SQL = readFileSync(resolve(process.cwd(), "supabase/seed_localpicks.sql"), "utf8");

function splitSqlValues(tupleLine: string): string[] {
  const inner = tupleLine.replace(/^\(/, "").replace(/\),?$/, "");
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === "'") {
      if (inQuotes && inner[i + 1] === "'") {
        current += "'";
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  fields.push(current.trim());
  return fields;
}

function parseTableSection(tableName: string): string[][] {
  const marker = `insert into public.${tableName}`;
  const start = SEED_SQL.indexOf(marker);
  assert.ok(start >= 0, `Missing insert block for ${tableName}`);
  const valuesStart = SEED_SQL.indexOf("values", start);
  const conflictStart = SEED_SQL.indexOf("on conflict", valuesStart);
  const block = SEED_SQL.slice(valuesStart + "values".length, conflictStart);
  return block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("("))
    .map(splitSqlValues);
}

function asNumOrNull(raw: string | undefined): number | null {
  return !raw || raw === "null" ? null : Number(raw);
}

function asBool(raw: string | undefined): boolean {
  return raw === "true";
}

function createSeededCatalogMockClient(): SupabaseClientLike {
  const db: Record<string, Record<string, unknown>[]> = {
    localpicks_hosts: parseTableSection("localpicks_hosts").map((f) => ({
      id: Number(f[0]),
      slug: f[1],
      display_name: f[2],
      bio: f[3],
      home_area: f[4],
      is_synthetic: asBool(f[5]),
      is_demo: asBool(f[6]),
      is_published: asBool(f[7]),
    })),
    localpicks_host_verifications: parseTableSection("localpicks_host_verifications").map((f) => ({
      host_id: Number(f[0]),
      evidence_type: f[1],
      status: f[2],
      verified_at: f[3],
      expires_at: f[4],
      reviewer_label: f[5],
      is_synthetic: asBool(f[6]),
      is_demo: asBool(f[7]),
      is_published: asBool(f[8]),
    })),
    localpicks_categories: parseTableSection("localpicks_categories").map((f) => ({
      id: Number(f[0]),
      slug: f[1],
      name: f[2],
      is_published: asBool(f[3]),
    })),
    localpicks_tags: parseTableSection("localpicks_tags").map((f) => ({
      id: Number(f[0]),
      slug: f[1],
      name: f[2],
      is_cultural: asBool(f[3]),
      is_published: asBool(f[4]),
    })),
    localpicks_experiences: parseTableSection("localpicks_experiences").map((f) => ({
      id: Number(f[0]),
      slug: f[1],
      title: f[2],
      description: f[3],
      host_id: Number(f[4]),
      category_id: Number(f[5]),
      area: f[6],
      city: f[7],
      sensitive: asBool(f[8]),
      public_latitude: asNumOrNull(f[9]),
      public_longitude: asNumOrNull(f[10]),
      area_centroid_latitude: Number(f[11]),
      area_centroid_longitude: Number(f[12]),
      cost_inr: Number(f[13]),
      cost_includes: f[14],
      duration_min: Number(f[15]),
      status: f[16] as LocalPickListingStatus,
      capacity: asNumOrNull(f[17]),
      off_peak: f[18],
      public_meeting: f[19],
      is_synthetic: asBool(f[20]),
      is_demo: asBool(f[21]),
      is_published: asBool(f[22]),
    })),
    localpicks_experience_tags: parseTableSection("localpicks_experience_tags").map((f) => ({
      experience_id: Number(f[0]),
      tag_id: Number(f[1]),
      is_published: asBool(f[2]),
    })),
    localpicks_reviews: [],
    localpicks_crowd_observations: [],
  };

  function makeBuilder(table: string): SupabaseQueryBuilderLike {
    let filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let orderCol: string | null = null;
    let orderAsc = true;

    const builder: SupabaseFilterBuilderLike = {
      select() {
        return builder;
      },
      eq(col, val) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      order(col, opts) {
        orderCol = col;
        orderAsc = opts?.ascending ?? true;
        return builder;
      },
      async single(): Promise<SupabaseQueryResult> {
        return { data: null, error: null };
      },
      async maybeSingle(): Promise<SupabaseQueryResult> {
        return { data: null, error: null };
      },
      // biome-ignore lint/suspicious/noThenProperty: Implements PostgREST PromiseLike test double.
      then<TResult1 = SupabaseQueryResult, TResult2 = never>(
        onfulfilled?: ((value: SupabaseQueryResult) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ): Promise<TResult1 | TResult2> {
        const rows = (db[table] ?? []).filter((row) => filters.every((fn) => fn(row)));
        if (orderCol) {
          const col = orderCol;
          rows.sort((a, b) => {
            const av = a[col] as number | string;
            const bv = b[col] as number | string;
            if (av === bv) return 0;
            return orderAsc ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
          });
        }
        return Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected);
      },
    };

    return {
      select() {
        filters = [];
        return builder;
      },
      insert: () => builder,
      update: () => builder,
      upsert: () => builder,
      delete: () => builder,
    };
  }

  return {
    auth: {
      async getUser() {
        return { data: { user: null }, error: null };
      },
    },
    from: (table) => makeBuilder(table),
    async rpc() {
      return { data: [], error: null };
    },
  };
}

function createFakeTimerHarness() {
  let nextHandle = 1;
  const scheduled = new Map<number, () => void>();

  return {
    setTimer(fn: () => void) {
      const id = nextHandle++;
      scheduled.set(id, fn);
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimer(handle: ReturnType<typeof setTimeout>) {
      scheduled.delete(handle as unknown as number);
    },
    flushAll() {
      const entries = Array.from(scheduled.entries());
      scheduled.clear();
      for (const [, fn] of entries) {
        fn();
      }
    },
    pendingCount() {
      return scheduled.size;
    },
  };
}

describe("Local Picks Phase 5: Filter Reset Race & Rapid Filter Regression", () => {
  it("cancels pending search and budget debounce timers on reset and keeps URL at /features/localpicks", () => {
    const timers = createFakeTimerHarness();
    const navigatedUrls: string[] = [];

    const controller = createLocalPickUrlController({
      pathname: "/features/localpicks",
      initialSearch: "q=pottery&category=craft&radius=5000&maxBudget=1000&maxDuration=45",
      replaceUrl: (url) => navigatedUrls.push(url),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    // Simulate editing both search and budget, then immediately clicking Reset before 260ms elapses
    controller.scheduleQuery("story");
    controller.scheduleBudget("800");
    assert.equal(timers.pendingCount(), 2);
    assert.equal(controller.hasPendingTimers(), true);

    const afterReset = controller.reset();

    assert.equal(afterReset, "");
    assert.equal(controller.getLatestSearch(), "");
    assert.equal(controller.hasPendingTimers(), false);
    assert.equal(timers.pendingCount(), 0);
    assert.deepEqual(navigatedUrls, ["/features/localpicks"]);

    // Advancing timers later must never fire stale partial filter URLs
    timers.flushAll();
    assert.deepEqual(navigatedUrls, ["/features/localpicks"]);
    assert.equal(controller.getLatestSearch(), "");
  });

  it("cancels pending search and budget timers when loading saved preferences", () => {
    const timers = createFakeTimerHarness();
    const navigatedUrls: string[] = [];

    const controller = createLocalPickUrlController({
      pathname: "/features/localpicks",
      initialSearch: "q=temp",
      replaceUrl: (url) => navigatedUrls.push(url),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    controller.scheduleQuery("stale-query");
    controller.scheduleBudget("9999");
    assert.equal(timers.pendingCount(), 2);

    controller.applyPreferences({
      preferredCity: "Pune",
      preferredArea: "Baner",
      preferredTagIds: [3, 11],
      maxBudgetInr: 750,
      maxDurationMin: 90,
      crowdPreference: "moderate",
      verifiedOnly: true,
      radiusMeters: 10000,
    });

    assert.equal(timers.pendingCount(), 0);
    timers.flushAll();

    const params = new URLSearchParams(controller.getLatestSearch());
    assert.equal(params.get("q"), "temp");
    assert.equal(params.get("area"), "Baner");
    assert.equal(params.get("tags"), "3,11");
    assert.equal(params.get("maxBudget"), "750");
    assert.equal(params.get("maxDuration"), "90");
    assert.equal(params.get("crowd"), "moderate");
    assert.equal(params.get("verifiedOnly"), "true");
    assert.equal(params.get("radius"), "10000");
    assert.equal(navigatedUrls.length, 1);
  });

  it("preserves rapid changes across search, budget, and select filters without overwriting each other", () => {
    const timers = createFakeTimerHarness();
    const navigatedUrls: string[] = [];

    const controller = createLocalPickUrlController({
      pathname: "/features/localpicks",
      initialSearch: "",
      replaceUrl: (url) => navigatedUrls.push(url),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    controller.scheduleQuery("pottery");
    controller.scheduleBudget("1000");
    controller.updateImmediate((p) => p.set("category", "craft"));
    controller.updateImmediate((p) => p.set("radius", "5000"));
    controller.updateImmediate((p) => p.set("tags", "3,11"));
    controller.updateImmediate((p) => p.set("verifiedOnly", "true"));

    // Flush debounced search + budget updates after immediate updates
    timers.flushAll();

    const finalParams = new URLSearchParams(controller.getLatestSearch());
    assert.equal(finalParams.get("category"), "craft");
    assert.equal(finalParams.get("radius"), "5000");
    assert.equal(finalParams.get("tags"), "3,11");
    assert.equal(finalParams.get("verifiedOnly"), "true");
    assert.equal(finalParams.get("q"), "pottery");
    assert.equal(finalParams.get("maxBudget"), "1000");
  });

  it("keeps state synchronized on Browser Back/Forward and cleans up timers on unmount", () => {
    const timers = createFakeTimerHarness();

    const controller = createLocalPickUrlController({
      pathname: "/features/localpicks",
      initialSearch: "q=pottery",
      replaceUrl: () => {},
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    // Our own immediate update matches latestSearch when React catches up -> keeps pending query timer
    controller.scheduleQuery("clay");
    controller.updateImmediate((p) => p.set("category", "craft"));
    controller.syncExternalSearch("q=pottery&category=craft");
    assert.equal(timers.pendingCount(), 1);

    // Browser Back/Forward changes URL externally -> cancels stale timer and tracks restored URL
    controller.syncExternalSearch("area=Baner");
    assert.equal(timers.pendingCount(), 0);
    assert.equal(controller.getLatestSearch(), "area=Baner");

    // Unmount timer cleanup clears newly scheduled timers
    controller.scheduleBudget("500");
    assert.equal(timers.pendingCount(), 1);
    controller.cancelPendingTimers();
    assert.equal(timers.pendingCount(), 0);
  });

  it("ignores stale out-of-order catalog responses and avoids clearing newer loading state", async () => {
    const tracker = new SequentialRequestTracker();
    let isLoading = false;
    let activeResultLabel = "initial";

    async function runTrackedFetch(label: string, delayPromise: Promise<void>) {
      const requestId = tracker.begin();
      isLoading = true;
      try {
        await delayPromise;
        if (!tracker.isLatest(requestId)) {
          return;
        }
        activeResultLabel = label;
      } finally {
        if (tracker.isLatest(requestId)) {
          isLoading = false;
        }
      }
    }

    let resolveOlder!: () => void;
    const olderPromise = new Promise<void>((res) => {
      resolveOlder = res;
    });
    let resolveNewer!: () => void;
    const newerPromise = new Promise<void>((res) => {
      resolveNewer = res;
    });

    const olderTask = runTrackedFetch("stale-filtered-0", olderPromise);
    const newerTask = runTrackedFetch("reset-39-results", newerPromise);

    // Even if older request finishes while newer is in flight, isLoading stays true & state untouched
    resolveOlder();
    await olderTask;
    assert.equal(isLoading, true);
    assert.equal(activeResultLabel, "initial");

    // Once newer request completes, result updates and loading clears
    resolveNewer();
    await newerTask;
    assert.equal(isLoading, false);
    assert.equal(activeResultLabel, "reset-39-results");
  });

  it("restores all 39 approved seeded experiences when resetting filters to /features/localpicks", async () => {
    const timers = createFakeTimerHarness();
    const client = createSeededCatalogMockClient();
    const navigatedUrls: string[] = [];

    const controller = createLocalPickUrlController({
      pathname: "/features/localpicks",
      initialSearch: "category=craft&radius=5000&maxDuration=45",
      replaceUrl: (url) => navigatedUrls.push(url),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    // Restrictive combination yields 0 experiences
    const restrictedFilters = parseLocalPickSearchParams(
      new URLSearchParams(controller.getLatestSearch()),
    );
    const restrictedRes = await queryRankedLocalPicks(restrictedFilters, { client });
    assert.equal(restrictedRes.experiences.length, 0);

    // Schedule debounces, then reset filters -> URL returns cleanly to /features/localpicks
    controller.scheduleQuery("pottery");
    controller.scheduleBudget("100");
    controller.reset();
    timers.flushAll();

    const resetUrl = navigatedUrls.at(-1);
    assert.equal(resetUrl, "/features/localpicks");

    const resetSearch = resetUrl?.includes("?") ? resetUrl.split("?")[1] : "";
    const resetParams = new URLSearchParams(resetSearch);
    resetParams.set("dataset", "demo");
    const resetFilters = parseLocalPickSearchParams(resetParams, {
      defaultAsOf: new Date().toISOString(),
    });
    const resetRes = await queryRankedLocalPicks(resetFilters, { client });

    assert.equal(resetRes.experiences.length, 39);
    assert.equal(resetRes.totalCount, 39);
    assert.equal(
      resetRes.experiences.some((exp) => exp.id === 40),
      false,
      "Pending Experience #40 must remain excluded",
    );
  });
});
