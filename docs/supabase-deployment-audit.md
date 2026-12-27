# SAFAR GO — Read-Only Supabase Deployment Readiness Audit

**Branch audited:** `integrate/official-data-and-dhruv-features` (`20a8142`)  
**Base `main`:** `f6c9798` _(untouched)_  
**Audit date:** `2026-12-27`  
**Audit mode:** Strictly **READ-ONLY** — no SQL was executed, no migrations or seeds were applied, no remote database was modified, and no credentials or `.env*` values were accessed.

> **Important Disclosure — Remote Database Access:**  
> An authorized remote Supabase connection is **not available** in this environment, and there is no local `supabase/config.toml` or CLI migration state tracking applied migrations. Remote schema findings below are therefore marked **Not inspected remotely**; read-only verification SQL is included in Section 2 for manual execution in Supabase SQL Editor prior to applying any pending migrations.

---

## 1. Migration-by-Migration Status (`001`–`013`)

| #     | Migration File                                       | Purpose                                                                                                        | Dependencies             |                     Idempotent                      | Destructive DDL | Expected Status                        |
| :---- | :--------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- | :----------------------- | :-------------------------------------------------: | :-------------: | :------------------------------------- |
| `001` | `202612250001_connectivity_schema_and_rls.sql`       | Creates `public.set_updated_at()`, `connectivity_locations`, `connectivity_plans`, RLS & policies              | None                     |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `002` | `202612250002_postgis_nearby_support.sql`            | PostGIS detection, `location_geog` + GiST index, `get_nearby_connectivity_locations` (with Haversine fallback) | `001`                    |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `003` | `202612250003_connectivity_read_permissions.sql`     | Grants `USAGE` on `public` and `SELECT` on connectivity tables to `anon, authenticated`                        | `001`                    |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `004` | `202612250004_powermap_schema_rls_and_postgis.sql`   | Creates `powermap_locations`, `powermap_reports`, `country_plug_guides`, trigger, RLS, grants, nearby RPC      | `001` (`set_updated_at`) |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `005` | `202612250005_verified_care_schema_and_rls.sql`      | Creates 7 `care_*` tables, read-only public RLS, admin writes, nearby RPC                                      | `001` (`set_updated_at`) |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `006` | `202612250006_menulens_schema_and_rls.sql`           | Creates 10 `menulens_*` tables, read-only public RLS, admin writes                                             | `001` (`set_updated_at`) |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `007` | `202612250007_localpicks_schema_rls_and_postgis.sql` | Creates 11 `localpicks_*` tables, hardened RLS, sensitive-coordinate redaction, nearby RPC                     | `001` (`set_updated_at`) |                         Yes                         |      None       | Base prerequisite _(confirm remotely)_ |
| `008` | `202612270001_localpicks_official_provenance.sql`    | Adds provenance columns to `localpicks_experiences`; relaxes `cost_inr` and `duration_min` to nullable         | `007`                    |           Yes (`IF NOT EXISTS` + `DO $$`)           |      None       | **Pending**                            |
| `009` | `202612270002_localpicks_multistate_support.sql`     | Adds nullable `state` column, 6-state `CHECK` constraint, composite index on `localpicks_experiences`          | `007`, `008`             |           Yes (`IF NOT EXISTS` + `DO $$`)           |      None       | **Pending**                            |
| `010` | `202612270003_verified_care_official_multistate.sql` | Drops `check (is_synthetic)` on `care_facilities`; adds `state`, `district`, provenance columns & index        | `005`                    | Yes (`IF NOT EXISTS` + `DROP CONSTRAINT IF EXISTS`) |      None       | **Pending**                            |
| `011` | `202612270004_powermap_official_ev_multistate.sql`   | Extends `powermap_locations`; creates RLS-enabled `powermap_official_ev_networks`                              | `004`, `001`             |                         Yes                         |      None       | **Pending**                            |
| `012` | `202612270005_connectivity_official_multistate.sql`  | Extends `connectivity_locations`; creates RLS-enabled `connectivity_official_sources`                          | `001`                    |                         Yes                         |      None       | **Pending**                            |
| `013` | `202612270006_menulens_official_multistate.sql`      | Creates RLS-enabled `menulens_official_sources` with `CHECK` constraints (`is_restaurant_menu = false`, etc.)  | `006`, `001`             |                         Yes                         |      None       | **Pending**                            |

---

## 2. Remote Schema Findings

**Status:** **Not inspected remotely** (no authorized remote database connection available in this session).

Before applying `008`–`013`, run the following **read-only** SQL in Supabase SQL Editor to verify existing state:

```sql
-- 1. Confirm base tables and new official tables
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'connectivity_locations',
    'connectivity_plans',
    'connectivity_official_sources',
    'powermap_locations',
    'powermap_official_ev_networks',
    'care_facilities',
    'menulens_dishes',
    'menulens_official_sources',
    'localpicks_hosts',
    'localpicks_categories',
    'localpicks_experiences'
  )
order by table_name;

-- 2. Confirm shared trigger function exists
select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name = 'set_updated_at';

-- 3. Confirm whether 008–012 columns already exist
select table_name, column_name, is_nullable
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'localpicks_experiences' and column_name in ('state', 'data_status', 'cost_inr', 'duration_min'))
    or (table_name = 'care_facilities' and column_name in ('state', 'data_status'))
    or (table_name = 'powermap_locations' and column_name in ('state', 'power_kind'))
    or (table_name = 'connectivity_locations' and column_name in ('state', 'data_status'))
  )
order by table_name, column_name;

-- 4. Confirm RLS status across existing and new official tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and (
    tablename like 'connectivity_%'
    or tablename like 'powermap_%'
    or tablename like 'care_%'
    or tablename like 'menulens_%'
    or tablename like 'localpicks_%'
  )
order by tablename;
```

---

## 3. Seed-Script Safety Findings

| Seed Script                                 | Target Table(s)                                                       |         Idempotent         |                     Demo Overwrite Risk                     | Duplicate Risk | Notes                                                                                                                           |
| :------------------------------------------ | :-------------------------------------------------------------------- | :------------------------: | :---------------------------------------------------------: | :------------: | :------------------------------------------------------------------------------------------------------------------------------ |
| `seed_localpicks_six_states_official.sql`   | `localpicks_hosts`, `localpicks_categories`, `localpicks_experiences` | Yes (`ON CONFLICT (slug)`) | **None** (`WHERE is_synthetic = false AND is_demo = false`) |    **None**    | Seeds 60 verified records (10/state), fees/durations/hours `NULL`, no `setval()`.                                               |
| `seed_localpicks_official.sql` _(optional)_ | `localpicks_hosts`, `localpicks_categories`, `localpicks_experiences` | Yes (`ON CONFLICT (slug)`) |          **Medium** _(missing demo `WHERE` guard)_          |    **None**    | Contains 3 `setval()` calls. **Do not run** in standard 6-state deployment unless extra Pune/PCMC rows are explicitly required. |
| `seed_verified_care_official.sql`           | `care_facilities`                                                     | Yes (`ON CONFLICT (slug)`) | **None** (`WHERE is_synthetic = false AND is_demo = false`) |    **None**    | IDs `1001..1060`; **47** `verified` + **13** `unverified`; zero fake doctors/fees/slots/reviews.                                |
| `seed_powermap_official.sql`                | `powermap_official_ev_networks`                                       | Yes (`ON CONFLICT (slug)`) |                **None** _(dedicated table)_                 |    **None**    | **8** `verified` + **1** `unverified`; **0** fake EV stations; `live_status_available = false`.                                 |
| `seed_connectivity_official.sql`            | `connectivity_official_sources`                                       | Yes (`ON CONFLICT (slug)`) |                **None** _(dedicated table)_                 |    **None**    | **6** `verified` + **2** `unverified`; **0** fake hotspots/tariffs; `live_coverage_available = false`.                          |
| `seed_menulens_official.sql`                | `menulens_official_sources`                                           | Yes (`ON CONFLICT (slug)`) |                **None** _(dedicated table)_                 |    **None**    | **9** `verified` portals (`4`/state); `CHECK` constraints enforce `false` for restaurant menu/price/allergen/nutrition flags.   |

**Feature #9 note:** `Language & Phrase Helper` currently runs entirely offline/client-side with its ported starter seed (`src/features/language-helper/data/phrasebook-seed.ts`). **No Supabase migration or seed is required or included** for Feature #9 (and the schema file from `origin/completed-features` was intentionally excluded to avoid colliding with `202612250001`).

**Demo seed compatibility:** Existing demo scripts (`seed.sql`, `seed_powermap.sql`, `seed_verified_care.sql`, `seed_menulens.sql`, `seed_localpicks.sql`) remain completely separated from official records by explicit flags (`is_demo`, `is_synthetic`, `data_status`) and dedicated official tables (`011`–`013`).

**Six-state support:** All five official-data features support the exact same six state identifiers (`maharashtra`, `assam`, `uttar-pradesh`, `rajasthan`, `himachal-pradesh`, `kerala`) with no implicit Maharashtra default on new official records.

**RLS safety:** Every new table (`powermap_official_ev_networks`, `connectivity_official_sources`, `menulens_official_sources`) enables RLS, grants public `SELECT` only where `is_published = true`, and denies public writes. `menulens_official_sources` also defines explicit admin-only write policies (`app_metadata.role = 'admin'`).

**Breaking-change check:** None of Migrations `008`–`013` remove tables, remove columns, tighten existing `NOT NULL` constraints, or break existing Features `#1`–`#6`.

---

## 4. Missing Prerequisites

1. **Confirm base migrations `001`–`007`** and `public.set_updated_at()` are applied in Supabase using Section 2 queries.
2. **Confirm `supabase/seed_localpicks.sql`** has been executed so core category slugs exist before running `seed_localpicks_six_states_official.sql`.
3. **Confirm Supabase backup / point-in-time recovery (PITR)** is enabled before executing DDL on the remote project.

---

## 5. Exact Recommended SQL Execution Order

Execute in Supabase **SQL Editor** one file at a time (stopping immediately if any error occurs):

### Phase A — Base Prerequisites (skip any confirmed already applied)

1. `supabase/migrations/202612250001_connectivity_schema_and_rls.sql` _(001)_
2. `supabase/migrations/202612250002_postgis_nearby_support.sql` _(002)_
3. `supabase/migrations/202612250003_connectivity_read_permissions.sql` _(003)_
4. `supabase/migrations/202612250004_powermap_schema_rls_and_postgis.sql` _(004)_
5. `supabase/migrations/202612250005_verified_care_schema_and_rls.sql` _(005)_
6. `supabase/migrations/202612250006_menulens_schema_and_rls.sql` _(006)_
7. `supabase/migrations/202612250007_localpicks_schema_rls_and_postgis.sql` _(007)_
8. Demo seeds (if fresh DB): `seed.sql`, `seed_powermap.sql`, `seed_verified_care.sql`, `seed_menulens.sql`, `seed_localpicks.sql`

### Phase B — Pending Official Multi-State Migrations & Seeds

9. `supabase/migrations/202612270001_localpicks_official_provenance.sql` _(008)_
10. `supabase/migrations/202612270002_localpicks_multistate_support.sql` _(009)_
11. `supabase/seed_localpicks_six_states_official.sql` _(60 records: 10/state)_
12. `supabase/migrations/202612270003_verified_care_official_multistate.sql` _(010)_
13. `supabase/seed_verified_care_official.sql` _(47 verified + 13 unverified)_
14. `supabase/migrations/202612270004_powermap_official_ev_multistate.sql` _(011)_
15. `supabase/seed_powermap_official.sql` _(8 verified + 1 unverified)_
16. `supabase/migrations/202612270005_connectivity_official_multistate.sql` _(012)_
17. `supabase/seed_connectivity_official.sql` _(6 verified + 2 unverified)_
18. `supabase/migrations/202612270006_menulens_official_multistate.sql` _(013)_
19. `supabase/seed_menulens_official.sql` _(9 verified portals)_

### Phase C — Post-Deployment Read-Only Verification

```sql
select 'localpicks_official' as dataset, count(*) from public.localpicks_experiences where data_status = 'verified' and is_demo = false
union all
select 'care_verified', count(*) from public.care_facilities where data_status = 'verified' and is_demo = false
union all
select 'care_unverified', count(*) from public.care_facilities where data_status = 'unverified'
union all
select 'powermap_verified', count(*) from public.powermap_official_ev_networks where data_status = 'verified'
union all
select 'connectivity_verified', count(*) from public.connectivity_official_sources where data_status = 'verified'
union all
select 'menulens_verified', count(*) from public.menulens_official_sources where data_status = 'verified';
```
Expected counts: **`60`, `47`, `13`, `8`, `6`, `9`**.

---

## 6. Backup & Rollback Recommendations

- **Before deploying:** Trigger a manual database backup or confirm PITR snapshot in Supabase Dashboard → **Database → Backups**.
- **Rollback strategy (if needed):**
  - Migrations `011`, `012`, `013` created standalone tables — rollback is safely dropping those 3 new tables (`powermap_official_ev_networks`, `connectivity_official_sources`, `menulens_official_sources`).
  - Migrations `008`, `009`, `010` include commented rollback SQL in their file headers (delete official rows where `data_status = 'verified' and is_demo = false`, then drop newly added columns/indexes).
  - Never delete rows without filtering `is_demo = false` and `is_synthetic = false`.

---

## 7. Risks & Unresolved Questions

1. **Remote DB state unverified here:** Must confirm `001`–`007` are live via Section 2 before running `008`–`013`.
2. **Optional seed caution:** `seed_localpicks_official.sql` lacks the `WHERE is_synthetic = false AND is_demo = false` conflict guard and still contains `setval()` calls — skip it unless needed.
3. **Unverified external URLs intentionally excluded:**
   - Verified Care: `13` hospitals (`AS:3, RJ:8, KL:2`)
   - PowerMap: `evyatra.beeindia.gov.in/` (`HTTP 000`)
   - Connectivity: `dot.gov.in` (HTML mismatch) and `myvi.in/prepaid/esim-connection` (`HTTP 000`)
4. **Reference coordinates:** `LocalPicks` and `Verified Care` coordinates are web-lookup reference points, not certified government GIS survey coordinates.
5. **Interactive browser test pending for Feature #9:** Chrome remote debugging (`DevToolsActivePort`) was unavailable during the smoke check; automated `lint`, `typecheck`, `116/116` tests, `next build`, and HTTP `200` SSR checks all pass.
6. **Live-database RLS simulation checks:** Non-admin vs. admin JWT write denial checks for LocalPicks Migration `007` remain listed as manual verification items in `supabase/README.md`.

---

## 8. Final Deployment Readiness Assessment

**Verdict: READY FOR CONTROLLED MANUAL SUPABASE DEPLOYMENT** (subject to running the Section 2 read-only pre-flight check first).

- **Local repository & code:** Ready (`288` files linted clean, `tsc --noEmit` 0 errors, `116/116` tests passing, `next build` green, `.env.example` variable parity verified).
- **SQL scripts `008`–`013` & 5 official seeds:** Additive, idempotent, non-destructive, zero conflicts, RLS-enabled, and zero demo overwrite risk (with `seed_localpicks_six_states_official.sql` used instead of optional `seed_localpicks_official.sql`).
- **Exact remaining actions:**
  1. Take/confirm a Supabase backup.
  2. Run the Section 2 read-only inspection SQL in Supabase SQL Editor.
  3. Apply Phase B (`008`–`013` + 5 official seeds) in order.
  4. Run the Phase C verification query and confirm counts **`60 / 47 / 13 / 8 / 6 / 9`**.
  5. After smoke testing against live Supabase, merge `integrate/official-data-and-dhruv-features` into `main` and push.
