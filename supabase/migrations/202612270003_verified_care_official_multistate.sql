-- ============================================================================
-- Migration 010: Verified Care Official Multi-State Healthcare Facilities
-- ============================================================================
-- Purpose:
--   Allow real, officially sourced government hospitals and medical colleges
--   across all six Safar Go states (maharashtra, assam, uttar-pradesh,
--   rajasthan, himachal-pradesh, kerala) to coexist safely alongside existing
--   synthetic demo doctors/clinics without fabricating doctor names, fees,
--   phone numbers, or appointment slots.
--
-- Safety:
--   - 100% additive and idempotent.
--   - Does NOT modify migrations 001–009 or delete synthetic demo records.
--   - Drops ONLY the blocking `check (is_synthetic)` constraint on
--     `public.care_facilities` (leaves care_doctors & care_verifications intact
--     so fake doctors are never mixed in as real).
--   - Does NOT default new records to 'maharashtra'.
--   - Preserves all existing RLS policies and read-only grants.
--
-- Rollback Strategy (manual, only if reverting Migration 010):
--   -- delete from public.care_facilities where data_status = 'verified' and is_demo = false;
--   -- drop index if exists public.idx_care_facilities_state_status;
--   -- alter table public.care_facilities
--   --   drop column if exists state,
--   --   drop column if exists district,
--   --   drop column if exists address,
--   --   drop column if exists facility_type,
--   --   drop column if exists ownership_type,
--   --   drop column if exists contact_phone,
--   --   drop column if exists emergency_available,
--   --   drop column if exists official_website,
--   --   drop column if exists source_name,
--   --   drop column if exists source_url,
--   --   drop column if exists source_type,
--   --   drop column if exists verified_at,
--   --   drop column if exists data_status;
-- ============================================================================

-- 1. Drop the synthetic-only CHECK constraint on care_facilities (idempotent)
do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.care_facilities'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%(is_synthetic)%'
  loop
    execute format('alter table public.care_facilities drop constraint if exists %I', r.conname);
  end loop;
end $$;

-- 2. Add explicit multi-state and official provenance columns (no Maharashtra default)
alter table public.care_facilities
  add column if not exists state text,
  add column if not exists district text,
  add column if not exists address text,
  add column if not exists facility_type text,
  add column if not exists ownership_type text,
  add column if not exists contact_phone text,
  add column if not exists emergency_available boolean,
  add column if not exists official_website text,
  add column if not exists source_name text,
  add column if not exists source_url text,
  add column if not exists source_type text,
  add column if not exists verified_at timestamptz,
  add column if not exists data_status text not null default 'demo';

-- 3. Add check constraints idempotently
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_care_facilities_state'
      and conrelid = 'public.care_facilities'::regclass
  ) then
    alter table public.care_facilities
      add constraint chk_care_facilities_state
      check (
        state is null
        or state in (
          'maharashtra',
          'assam',
          'uttar-pradesh',
          'rajasthan',
          'himachal-pradesh',
          'kerala'
        )
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_care_facilities_source_type'
      and conrelid = 'public.care_facilities'::regclass
  ) then
    alter table public.care_facilities
      add constraint chk_care_facilities_source_type
      check (
        source_type is null
        or source_type in ('government', 'official-provider', 'partner', 'demo')
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_care_facilities_data_status'
      and conrelid = 'public.care_facilities'::regclass
  ) then
    alter table public.care_facilities
      add constraint chk_care_facilities_data_status
      check (data_status in ('verified', 'unverified', 'demo'));
  end if;
end $$;

-- 4. Backfill existing synthetic demo Pune/PCMC rows safely
update public.care_facilities
set
  state = 'maharashtra',
  source_type = coalesce(source_type, 'demo'),
  ownership_type = coalesce(ownership_type, 'demo'),
  data_status = 'demo'
where is_synthetic = true
  and is_demo = true
  and state is null;

-- 5. Composite index for state + official/demo filtering
create index if not exists idx_care_facilities_state_status
  on public.care_facilities (state, data_status, is_published);
