import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

const MIGRATION_PATH = resolve(
  process.cwd(),
  "supabase/migrations/202612250007_localpicks_schema_rls_and_postgis.sql",
);
const SEED_PATH = resolve(process.cwd(), "supabase/seed_localpicks.sql");

const migrationSql = readFileSync(MIGRATION_PATH, "utf8");
const seedSql = readFileSync(SEED_PATH, "utf8");

function extractSeedTuples(tableName: string): string[] {
  const escaped = tableName.replace(".", "\\.");
  const match = seedSql.match(
    new RegExp(`insert into ${escaped}[^;]*?values\\s*([\\s\\S]*?)\\s*on conflict`, "m"),
  );
  const tupleBlock = match?.[1];
  assert.ok(tupleBlock, `Missing INSERT block for ${tableName}`);
  return tupleBlock
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("("));
}

describe("Local Picks Phase 1 SQL: Security Audit Fixes & Dataset Integrity", () => {
  it("Finding 1: grants authenticated admin-compatible DML while keeping anon strictly read-only on public catalog tables", () => {
    const publicCatalogTables = [
      "public.localpicks_hosts",
      "public.localpicks_host_verifications",
      "public.localpicks_categories",
      "public.localpicks_tags",
      "public.localpicks_experiences",
      "public.localpicks_experience_tags",
      "public.localpicks_reviews",
      "public.localpicks_crowd_observations",
    ];
    const privateTables = [
      "public.localpicks_user_preferences",
      "public.localpicks_saved_experiences",
      "public.localpicks_host_submissions",
    ];

    for (const table of [...publicCatalogTables, ...privateTables]) {
      assert.match(
        migrationSql,
        new RegExp(`alter table ${table.replace(".", "\\.")} enable row level security;`),
      );
      assert.match(
        migrationSql,
        new RegExp(`revoke all on ${table.replace(".", "\\.")} from anon, authenticated;`),
      );
      assert.match(
        migrationSql,
        new RegExp(
          `grant select, insert, update, delete on ${table.replace(".", "\\.")} to authenticated;`,
        ),
      );
    }

    for (const table of publicCatalogTables) {
      assert.match(
        migrationSql,
        new RegExp(`grant select on ${table.replace(".", "\\.")} to anon;`),
      );
      assert.doesNotMatch(
        migrationSql,
        new RegExp(
          `grant [^;]*\\b(?:insert|update|delete)\\b[^;]* on ${table.replace(".", "\\.")} to anon`,
        ),
      );
    }

    for (const table of privateTables) {
      assert.doesNotMatch(
        migrationSql,
        new RegExp(`grant [^;]* on ${table.replace(".", "\\.")} to [^;]*\\banon\\b`),
      );
    }
  });

  it("Finding 2: hardens crowd observation INSERT policy against future/stale timestamp and visibility spoofing", () => {
    const policyMatch = migrationSql.match(
      /create policy "Authenticated users can submit crowd observations"[\s\S]*?;\s*/m,
    );
    assert.ok(policyMatch, "Crowd observation INSERT policy missing");
    const policy = policyMatch[0];
    assert.match(policy, /auth\.uid\(\)\s*=\s*observer_user_id/);
    assert.match(policy, /is_demo\s*=\s*false/);
    assert.match(policy, /is_synthetic\s*=\s*false/);
    assert.match(policy, /is_published\s*=\s*true/);
    assert.match(policy, /observed_at\s*<=\s*now\(\)\s*\+\s*interval '5 minutes'/);
    assert.match(policy, /observed_at\s*>=\s*now\(\)\s*-\s*interval '1 day'/);
    assert.match(policy, /expires_at\s*<=\s*observed_at\s*\+\s*interval '30 days'/);
  });

  it("Finding 3: closes RLS WITH CHECK omissions on host updates, review inserts, and host submissions", () => {
    const hostUpdate = migrationSql.match(
      /create policy "Owners can update own host profile"[\s\S]*?;\s*/m,
    )?.[0];
    assert.ok(hostUpdate, "Host update policy missing");
    assert.match(hostUpdate, /using\s*\([^;]*is_demo\s*=\s*false[^;]*is_synthetic\s*=\s*false/);
    assert.match(
      hostUpdate,
      /with check\s*\([^;]*is_demo\s*=\s*false[^;]*is_synthetic\s*=\s*false/,
    );

    const reviewInsert = migrationSql.match(
      /create policy "Authenticated users can insert own reviews"[\s\S]*?;\s*/m,
    )?.[0];
    assert.ok(reviewInsert, "Review insert policy missing");
    assert.match(reviewInsert, /is_published\s*=\s*true/);
    assert.match(reviewInsert, /reviewer_type_verified\s*=\s*false/);

    const submissionInsert = migrationSql.match(
      /create policy "Authenticated hosts can create pending submissions"[\s\S]*?;\s*/m,
    )?.[0];
    assert.ok(submissionInsert, "Host submission insert policy missing");
    assert.match(submissionInsert, /status\s*=\s*'pending'/);
    assert.match(submissionInsert, /reviewer_notes\s*=\s*''/);
    assert.match(submissionInsert, /reviewed_at is null/);
    assert.match(submissionInsert, /reviewed_by_user_id is null/);
  });

  it("Finding 4: enforces lat/lng bounds in both RPC branches, revokes PUBLIC execute, and hides sensitive coords", () => {
    const latBoundsCount = (migrationSql.match(/p_lat between -90 and 90/g) ?? []).length;
    const lngBoundsCount = (migrationSql.match(/p_lng between -180 and 180/g) ?? []).length;
    assert.equal(
      latBoundsCount,
      2,
      "Expected latitude bounds check in both PostGIS and Haversine branches",
    );
    assert.equal(
      lngBoundsCount,
      2,
      "Expected longitude bounds check in both PostGIS and Haversine branches",
    );

    assert.match(
      migrationSql,
      /revoke all on function public\.get_nearby_localpicks_experiences\(\s*double precision,\s*double precision,\s*integer,\s*integer\s*\) from public;\s*grant execute on function public\.get_nearby_localpicks_experiences\(\s*double precision,\s*double precision,\s*integer,\s*integer\s*\) to anon, authenticated;/m,
    );

    assert.match(migrationSql, /chk_localpicks_sensitive_public_coords/);
    assert.doesNotMatch(seedSql, /18\.562,\s*73\.784/);
    assert.doesNotMatch(migrationSql, /rank_experiences/);
    assert.doesNotMatch(migrationSql, /undefined_schema/);
  });

  it("preserves exact seed dataset counts and all six synthetic demo scenarios", () => {
    assert.equal(extractSeedTuples("public.localpicks_hosts").length, 10);
    assert.equal(extractSeedTuples("public.localpicks_host_verifications").length, 10);
    assert.equal(extractSeedTuples("public.localpicks_categories").length, 10);
    assert.equal(extractSeedTuples("public.localpicks_tags").length, 20);
    assert.equal(extractSeedTuples("public.localpicks_experiences").length, 40);
    assert.equal(extractSeedTuples("public.localpicks_experience_tags").length, 200);
    assert.equal(extractSeedTuples("public.localpicks_reviews").length, 100);
    assert.equal(extractSeedTuples("public.localpicks_crowd_observations").length, 80);
    assert.equal(extractSeedTuples("public.localpicks_saved_experiences").length, 40);
    assert.match(seedSql, /insert into public\.localpicks_host_submissions/);

    // Scenarios: Host #4 expired, Exp #5 sensitive, Exp #40 pending, Exp #3 omitted from crowd observations
    assert.match(
      seedSql,
      /\(4,\s*'demo_admin_review',\s*'approved',\s*'2026-01-01T00:00:00Z',\s*'2026-02-01T00:00:00Z'/,
    );
    assert.match(
      seedSql,
      /\(5,\s*'birding-introduction-baner-demo-05',[^\n]*,\s*true,\s*null,\s*null,\s*18\.56,\s*73\.78,/,
    );
    assert.match(seedSql, /\(40,\s*'heritage-photo-walk-baner-demo-40',[^\n]*,\s*'pending',/);
    const obsRows = extractSeedTuples("public.localpicks_crowd_observations");
    assert.equal(
      obsRows.some((row) => /^\(\d+,\s*3,/.test(row)),
      false,
    );
  });
});
