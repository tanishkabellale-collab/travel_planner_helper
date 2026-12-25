# Supabase Database Setup (Features #1, #3 & #4)

## Migrations

Apply these files in order using the Supabase Dashboard **SQL Editor** or the Supabase CLI (`supabase db push`):

1. `supabase/migrations/202612250001_connectivity_schema_and_rls.sql`
   - Creates `public.connectivity_locations` and `public.connectivity_plans` with constraints, indexes, `updated_at` triggers, and strict Row Level Security (RLS).
2. `supabase/migrations/202612250002_postgis_nearby_support.sql`
   - Inspects `pg_available_extensions` for `postgis`.
   - If PostGIS is available: enables `postgis`, adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index, and creates `public.get_nearby_connectivity_locations` (`SECURITY INVOKER`) using `ST_DWithin` and `ST_Distance`.
   - If PostGIS is unavailable: keeps `latitude`/`longitude` B-tree indexing and creates a clamped Haversine fallback version of `public.get_nearby_connectivity_locations` without failing the migration.
3. `supabase/migrations/202612250003_connectivity_read_permissions.sql`
   - Grants `USAGE` on `schema public` and `SELECT` on `public.connectivity_locations` and `public.connectivity_plans` to `anon` and `authenticated` while preserving RLS.
4. `supabase/migrations/202612250004_powermap_schema_rls_and_postgis.sql`
   - Creates `public.powermap_locations`, `public.powermap_reports`, and `public.country_plug_guides` with check constraints, indexes, `updated_at` triggers, and RLS.
   - Grants `SELECT` on published records to `anon` and `authenticated`, plus `INSERT` on `public.powermap_reports` to `authenticated` users (`auth.uid() = user_id`, `is_demo = false`, `verification_status = 'community_reported'`), with an insert trigger updating parent location status/timestamps.
   - Adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column, GiST index, and `SECURITY INVOKER` `public.get_nearby_powermap_locations` RPC (with clamped Haversine fallback).
5. `supabase/migrations/202612250005_verified_care_schema_and_rls.sql`
   - Creates `public.care_specialties`, `public.care_facilities`, `public.care_doctors`, `public.care_fees` (nullable fee fields so unknown components stay `NULL`), `public.care_availability` (explicit `demo_anchor_date` and `timezone`), `public.care_verifications`, and `public.care_reviews`.
   - Enforces read-only `SELECT` access on published records for `anon` and `authenticated` while restricting writes to admins (`app_metadata.role = 'admin'`).
   - Adds trigger-maintained `location_geog` (`geography(Point, 4326)`) + GiST index on `public.care_facilities` and the `SECURITY INVOKER` `public.get_nearby_care_facilities` RPC (with clamped Haversine fallback).

## Repeatable Seed Data

### Feature #1 — Smart Connectivity Finder

- **Option A (SQL Editor):** Run `supabase/seed.sql`. Uses `ON CONFLICT (slug) DO UPDATE`, so re-running it never creates duplicates. All seeded records have `is_demo = true`.
- **Option B (CLI script):** Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run `node scripts/seed-connectivity.mjs`.

### Feature #3 — PowerMap

- **Option A (SQL Editor):** Run `supabase/seed_powermap.sql`. Idempotently upserts 20 fictional Pune charging locations, 50 simulated community reports, and 10 country plug compatibility guides (`is_demo = true`, `verification_status = 'simulated'`).
- **Option B (CLI script):** Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run `node scripts/seed-powermap.mjs`.

### Feature #4 — VerifiedCareFinder

- **Option A (SQL Editor):** Run `supabase/seed_verified_care.sql`. Idempotently upserts 12 specialties, 30 fictional clinics, 100 fictional doctors, 100 fee schedules, 300 simulated availability slots (`demo_anchor_date = '2026-12-25'`, `Asia/Kolkata`), 100 verification records (`simulated_verified`, `pending`, `unverified`, `expired`), and 298 synthetic reviews (`is_synthetic = true`, `is_demo = true`).
- **Option B (CLI script):** Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run `node scripts/seed-verified-care.mjs`.

## Verifying PostGIS & RLS in SQL Editor

```sql
-- Check whether PostGIS is enabled and which spatial engine the RPCs report
select extname, extversion from pg_extension where extname = 'postgis';

select name, area, round(distance_meters) as dist_m, spatial_engine
from public.get_nearby_connectivity_locations(18.5362, 73.8615, 15000, 5);

select name, area, round(distance_meters) as dist_m, spatial_engine
from public.get_nearby_powermap_locations(18.5362, 73.8615, 15000, 5);

select name, area, round(distance_meters) as dist_m, spatial_engine
from public.get_nearby_care_facilities(18.5156, 73.8540, 15000, 5);
```
