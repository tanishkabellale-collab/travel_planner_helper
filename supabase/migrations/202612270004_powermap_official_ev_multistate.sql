-- ============================================================================
-- Migration 011: PowerMap Official EV Multi-State & Provenance Support
-- ============================================================================
-- Purpose:
--   Extend PowerMap safely to support real, verified EV charging infrastructure
--   and official government / CPO directories across all six Safar Go states
--   WITHOUT overwriting existing Pune phone/laptop outlet demo records or
--   fabricating individual stations, connectors, tariffs, or live availability.
--
-- Safety:
--   - 100% additive and idempotent.
--   - Preserves migrations 001–010, all demo rows, and RLS policies.
--   - Does NOT default new records to 'maharashtra'.
-- ============================================================================

-- 1. Extend public.powermap_locations for future verified individual EV chargers
alter table public.powermap_locations
  add column if not exists state text,
  add column if not exists district text,
  add column if not exists power_kind text not null default 'device_outlet',
  add column if not exists operator_name text,
  add column if not exists connector_types text[] not null default '{}',
  add column if not exists charging_capacity_kw numeric(8, 2),
  add column if not exists tariff_info text,
  add column if not exists source_name text,
  add column if not exists source_url text,
  add column if not exists source_type text,
  add column if not exists verified_at timestamptz,
  add column if not exists data_status text not null default 'demo';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_powermap_locations_state'
      and conrelid = 'public.powermap_locations'::regclass
  ) then
    alter table public.powermap_locations
      add constraint chk_powermap_locations_state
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
    where conname = 'chk_powermap_locations_power_kind'
      and conrelid = 'public.powermap_locations'::regclass
  ) then
    alter table public.powermap_locations
      add constraint chk_powermap_locations_power_kind
      check (power_kind in ('device_outlet', 'ev_charger'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_powermap_locations_source_type'
      and conrelid = 'public.powermap_locations'::regclass
  ) then
    alter table public.powermap_locations
      add constraint chk_powermap_locations_source_type
      check (
        source_type is null
        or source_type in ('government', 'official-provider', 'partner', 'demo')
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_powermap_locations_data_status'
      and conrelid = 'public.powermap_locations'::regclass
  ) then
    alter table public.powermap_locations
      add constraint chk_powermap_locations_data_status
      check (data_status in ('verified', 'unverified', 'demo'));
  end if;
end $$;

-- Safely backfill existing demo Pune phone/laptop outlet rows
update public.powermap_locations
set
  state = 'maharashtra',
  power_kind = 'device_outlet',
  source_type = coalesce(source_type, 'demo'),
  data_status = 'demo'
where is_demo = true
  and state is null;

create index if not exists idx_powermap_locations_state_status
  on public.powermap_locations (state, power_kind, data_status, is_published);

-- 2. Dedicated table for verified official EV portals & CPO network directories
create table if not exists public.powermap_official_ev_networks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  network_kind text not null check (network_kind in ('government_portal', 'state_nodal_agency', 'cpo_operator')),
  states_covered text[] not null default '{}',
  source_url text not null check (char_length(trim(source_url)) > 0),
  source_type text not null check (source_type in ('government', 'official-provider')),
  coverage_notes text not null default '',
  live_status_available boolean not null default false,
  verified_at timestamptz,
  data_status text not null default 'unverified' check (data_status in ('verified', 'unverified')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_powermap_official_ev_networks_status
  on public.powermap_official_ev_networks (data_status, is_published);

drop trigger if exists trg_powermap_official_ev_networks_updated_at
  on public.powermap_official_ev_networks;
create trigger trg_powermap_official_ev_networks_updated_at
  before update on public.powermap_official_ev_networks
  for each row
  execute function public.set_updated_at();

-- Read-only public RLS (matches Migrations 003–007 conventions)
alter table public.powermap_official_ev_networks enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.powermap_official_ev_networks to anon, authenticated;

drop policy if exists "Public can read published official EV networks"
  on public.powermap_official_ev_networks;
create policy "Public can read published official EV networks"
  on public.powermap_official_ev_networks
  for select
  to anon, authenticated
  using (is_published = true);
