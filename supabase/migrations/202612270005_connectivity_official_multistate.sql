-- ============================================================================
-- Migration 012: Connectivity Finder Official Multi-State & Provenance Support
-- ============================================================================
-- Purpose:
--   Add state/provenance columns to public.connectivity_locations AND create
--   public.connectivity_official_sources to store verified TRAI, PM-WANI, and
--   official telecom operator eSIM/portal directories across all six states
--   WITHOUT fabricating Wi-Fi hotspots, speeds, signal strengths, or prices.
--
-- Safety:
--   - 100% additive and idempotent.
--   - Preserves Migrations 001–011, all existing demo rows, and RLS policies.
--   - Does NOT default new records to 'maharashtra'.
-- ============================================================================

-- 1. Extend public.connectivity_locations for future verified Wi-Fi hotspots
alter table public.connectivity_locations
  add column if not exists state text,
  add column if not exists district text,
  add column if not exists source_name text,
  add column if not exists source_url text,
  add column if not exists source_type text,
  add column if not exists verified_at timestamptz,
  add column if not exists data_status text not null default 'demo';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_connectivity_locations_state'
      and conrelid = 'public.connectivity_locations'::regclass
  ) then
    alter table public.connectivity_locations
      add constraint chk_connectivity_locations_state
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
    select 1 from pg_constraint
    where conname = 'chk_connectivity_locations_source_type'
      and conrelid = 'public.connectivity_locations'::regclass
  ) then
    alter table public.connectivity_locations
      add constraint chk_connectivity_locations_source_type
      check (
        source_type is null
        or source_type in ('government', 'official-provider', 'partner', 'demo')
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_connectivity_locations_data_status'
      and conrelid = 'public.connectivity_locations'::regclass
  ) then
    alter table public.connectivity_locations
      add constraint chk_connectivity_locations_data_status
      check (data_status in ('verified', 'unverified', 'demo'));
  end if;
end $$;

update public.connectivity_locations
set
  state = 'maharashtra',
  source_type = coalesce(source_type, 'demo'),
  data_status = 'demo'
where is_demo = true
  and state is null;

create index if not exists idx_connectivity_locations_state_status
  on public.connectivity_locations (state, data_status, is_published);

-- 2. Dedicated table for verified official regulators, PM-WANI & telecom portals
create table if not exists public.connectivity_official_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  directory_kind text not null check (
    directory_kind in ('government_regulator', 'public_wifi_framework', 'telecom_operator')
  ),
  states_covered text[] not null default '{}',
  source_url text not null check (char_length(trim(source_url)) > 0),
  source_type text not null check (source_type in ('government', 'official-provider')),
  coverage_notes text not null default '',
  live_coverage_available boolean not null default false,
  pricing_available boolean not null default false,
  verified_at timestamptz,
  data_status text not null default 'unverified' check (data_status in ('verified', 'unverified')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connectivity_official_sources_status
  on public.connectivity_official_sources (data_status, is_published);

drop trigger if exists trg_connectivity_official_sources_updated_at
  on public.connectivity_official_sources;
create trigger trg_connectivity_official_sources_updated_at
  before update on public.connectivity_official_sources
  for each row
  execute function public.set_updated_at();

alter table public.connectivity_official_sources enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.connectivity_official_sources to anon, authenticated;

drop policy if exists "Public can read published official connectivity sources"
  on public.connectivity_official_sources;
create policy "Public can read published official connectivity sources"
  on public.connectivity_official_sources
  for select
  to anon, authenticated
  using (is_published = true);
