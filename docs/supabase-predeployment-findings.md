# SAFAR GO — Supabase Pre-Deployment Findings (Remote Pre-Flight)

**Branch:** `integrate/official-data-and-dhruv-features` (`20a8142`)  
**Date:** `2026-12-27`  
**Mode:** Strictly **READ-ONLY** — no SQL executed, no remote DB modifications, no migrations/seeds applied, no code changed, no push or merge.

---

## 1. Executive Summary

- **Base schema (`001`–`007`):** Present and healthy. All required base tables exist, `public.set_updated_at()` exists, and RLS is enabled on every returned feature table.
- **Official multi-state migrations (`008`–`013`):** **None are applied yet.** There is **no schema drift and no evidence of partially applied migrations**.
- **Deployment safety verdict:** **SAFE TO PROCEED** with controlled manual execution of Migrations `008`–`013` and the five official seed scripts in order (after taking/confirming a Supabase backup).

---

## 2. Exact Mapping of Missing Remote Objects to Migrations

| Missing Remote Table / Column                                                                                                                                                                                               | Target Migration    | File                                                 |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------ | :--------------------------------------------------- |
| `localpicks_experiences.data_status`, `district`, `address`, `official_website`, `opening_hours`, `image_url`, `source_name`, `source_url`, `source_type`, `verified_at` + relaxing `cost_inr` & `duration_min` to nullable | **Migration `008`** | `202612270001_localpicks_official_provenance.sql`    |
| `localpicks_experiences.state` + 6-state `CHECK` constraint + composite index                                                                                                                                               | **Migration `009`** | `202612270002_localpicks_multistate_support.sql`     |
| `care_facilities.state`, `data_status`, `district`, provenance columns + dropping `check (is_synthetic)`                                                                                                                    | **Migration `010`** | `202612270003_verified_care_official_multistate.sql` |
| `powermap_locations.state`, `power_kind`, provenance columns + new table `public.powermap_official_ev_networks`                                                                                                             | **Migration `011`** | `202612270004_powermap_official_ev_multistate.sql`   |
| `connectivity_locations.state`, `data_status`, provenance columns + new table `public.connectivity_official_sources`                                                                                                        | **Migration `012`** | `202612270005_connectivity_official_multistate.sql`  |
| New table `public.menulens_official_sources`                                                                                                                                                                                | **Migration `013`** | `202612270006_menulens_official_multistate.sql`      |

---

## 3. Why `cost_inr` and `duration_min` Remain `NOT NULL`

Both columns are `NOT NULL` by design in **Migration `007`** (`202612250007_localpicks_schema_rls_and_postgis.sql`). They have **not** drifted or reverted — they are still `NOT NULL` simply because **Migration `008`** (`202612270001_localpicks_official_provenance.sql`, lines 80–84) has not been executed yet.

### How Migration `008` Handles Existing Rows Safely

- Adds all new provenance columns as nullable or with safe `default 'demo'` (`data_status`).
- Adds `CHECK` constraints inside `DO $$ ... IF NOT EXISTS ... $$` blocks so re-running never fails.
- Runs `alter column cost_inr drop not null` and `alter column duration_min drop not null` — relaxing constraints **never** fails on existing rows and preserves all existing demo values untouched.
- Sets `data_status = 'demo'` and `source_type = 'demo'` only on existing synthetic demo rows (lines 94+).
- **Zero existing rows are deleted, truncated, or given fabricated `₹0` fees.**

---

## 4. Applied Migration History Note

This repository has no `supabase/config.toml`, and migrations were prepared for manual execution in **Supabase SQL Editor** (not `supabase db push`). Table/column checks alone cannot prove migration-history entries exist. If you want to confirm whether Supabase's internal history table tracks anything, run this optional read-only query:

```sql
select version, name
from supabase_migrations.schema_migrations
order by version;
```

_(If `supabase_migrations.schema_migrations` does not exist or is empty, migrations were applied manually via SQL Editor, which is consistent with this repo's setup.)_

---

## 5. Schema Drift & Partial-Migration Assessment

- **Schema drift detected:** **None.** Every missing object matches `008`–`013` exactly, and every existing object matches `001`–`007`.
- **Partially applied migrations:** **None.** Neither `data_status` nor `state` nor `power_kind` nor any of the three new official tables exist remotely.
- **Note on `care_facilities` constraint:** Migration `010` dynamically locates and drops only the `check (is_synthetic)` constraint on `public.care_facilities` (lines 45–53) before inserting official hospitals (`is_synthetic = false`), leaving all other constraints intact.

---

## 6. Recommended Exact Execution Sequence

Run one file at a time in **Supabase SQL Editor** (after confirming a database backup / PITR snapshot):

1. `supabase/migrations/202612270001_localpicks_official_provenance.sql` _(008)_
2. `supabase/migrations/202612270002_localpicks_multistate_support.sql` _(009)_
3. `supabase/seed_localpicks_six_states_official.sql` _(60 records: 10/state — requires `localpicks_categories` from `seed_localpicks.sql`)_
4. `supabase/migrations/202612270003_verified_care_official_multistate.sql` _(010)_
5. `supabase/seed_verified_care_official.sql` _(47 verified + 13 unverified hospitals)_
6. `supabase/migrations/202612270004_powermap_official_ev_multistate.sql` _(011)_
7. `supabase/seed_powermap_official.sql` _(8 verified + 1 unverified EV networks)_
8. `supabase/migrations/202612270005_connectivity_official_multistate.sql` _(012)_
9. `supabase/seed_connectivity_official.sql` _(6 verified + 2 unverified telecom/regulator portals)_
10. `supabase/migrations/202612270006_menulens_official_multistate.sql` _(013)_
11. `supabase/seed_menulens_official.sql` _(9 verified cuisine & FSSAI portals)_

**Do NOT run:** `supabase/seed_localpicks_official.sql` (optional Pune/PCMC script lacking the `WHERE is_synthetic = false AND is_demo = false` overwrite guard).

---

## 7. Official Seed Safety Verdict

All **5** standard official seed scripts are **safe to run** immediately after their paired migration:

- **Zero duplicates:** All use idempotent `ON CONFLICT (slug) DO UPDATE`.
- **Zero demo overwrites:** `LocalPicks` and `Verified Care` guard updates with `WHERE is_synthetic = false AND is_demo = false`; `PowerMap`, `Connectivity`, and `Menu Lens` write exclusively to brand-new dedicated official tables.
- **Zero fabricated data:** Unknown fees/durations/hours stay `NULL`; unverified portals stay `data_status = 'unverified'` (excluded from API responses).

---

## 8. Remaining Blockers

- **Technical / schema blockers:** **None.**
- **Operational prerequisites before running Step 1:**
  1. Confirm a Supabase backup / PITR snapshot is available.
  2. Confirm `localpicks_categories` contains the seeded category slugs (already satisfied if `seed_localpicks.sql` was run previously).
- **Post-deployment check:** Run the Phase C count query from `docs/supabase-deployment-audit.md` and confirm **`60 / 47 / 13 / 8 / 6 / 9`**.
