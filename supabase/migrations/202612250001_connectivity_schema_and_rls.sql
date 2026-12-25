-- ============================================================================
-- Phase 1.3 Migration 001: Connectivity Locations, Plans & Row Level Security
-- ============================================================================

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Table: public.connectivity_locations
-- ----------------------------------------------------------------------------
create table if not exists public.connectivity_locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) > 0),
  category text not null check (
    category in ('Café', 'Hotel', 'Library', 'Airport', 'Coworking', 'Connectivity Hub')
  ),
  description text not null default '',
  address text not null default '',
  area text not null check (char_length(trim(area)) > 0),
  city text not null default 'Pune' check (char_length(trim(city)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  internet_speed_mbps numeric(7, 2) check (internet_speed_mbps is null or internet_speed_mbps >= 0),
  upload_speed_mbps numeric(7, 2) check (upload_speed_mbps is null or upload_speed_mbps >= 0),
  reliability_score numeric(5, 2) check (
    reliability_score is null or (reliability_score >= 0 and reliability_score <= 100)
  ),
  security_level text not null default 'encrypted' check (
    security_level in ('encrypted', 'portal', 'open')
  ),
  security_summary text not null default '',
  security_recommendation text not null default '',
  charging_available boolean not null default false,
  charging_notes text not null default '',
  seating_available boolean not null default false,
  seating_notes text not null default '',
  wifi_available boolean not null default true,
  esim_available boolean not null default false,
  local_sim_available boolean not null default false,
  offline_friendly boolean not null default false,
  hours text not null default '',
  amenities text[] not null default '{}',
  tags text[] not null default '{}',
  last_tested_at timestamptz,
  verification_status text not null default 'simulated' check (
    verification_status in ('verified', 'community_reported', 'simulated', 'unknown')
  ),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connectivity_locations_published_city
  on public.connectivity_locations (is_published, city);

create index if not exists idx_connectivity_locations_category
  on public.connectivity_locations (category);

create index if not exists idx_connectivity_locations_area
  on public.connectivity_locations (area);

create index if not exists idx_connectivity_locations_reliability
  on public.connectivity_locations (reliability_score desc nulls last);

create index if not exists idx_connectivity_locations_lat_lng
  on public.connectivity_locations (latitude, longitude);

drop trigger if exists trg_connectivity_locations_updated_at on public.connectivity_locations;
create trigger trg_connectivity_locations_updated_at
  before update on public.connectivity_locations
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.connectivity_plans
-- ----------------------------------------------------------------------------
create table if not exists public.connectivity_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  provider_name text not null check (char_length(trim(provider_name)) > 0),
  plan_type text not null check (plan_type in ('esim', 'local_sim')),
  country text not null default 'India' check (char_length(trim(country)) > 0),
  data_amount text not null check (char_length(trim(data_amount)) > 0),
  validity_days integer not null check (validity_days > 0),
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'USD' check (char_length(trim(currency)) between 3 and 5),
  purchase_url text check (purchase_url is null or purchase_url ~ '^https?://'),
  description text not null default '',
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connectivity_plans_published_type
  on public.connectivity_plans (is_published, plan_type, country);

drop trigger if exists trg_connectivity_plans_updated_at on public.connectivity_plans;
create trigger trg_connectivity_plans_updated_at
  before update on public.connectivity_plans
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.connectivity_locations enable row level security;
alter table public.connectivity_plans enable row level security;

-- Public read access for published rows only
drop policy if exists "Public can read published connectivity locations"
  on public.connectivity_locations;
create policy "Public can read published connectivity locations"
  on public.connectivity_locations
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published connectivity plans"
  on public.connectivity_plans;
create policy "Public can read published connectivity plans"
  on public.connectivity_plans
  for select
  to anon, authenticated
  using (is_published = true);

-- Administrative-only write access (server-managed app_metadata.role = 'admin')
drop policy if exists "Admins can insert connectivity locations"
  on public.connectivity_locations;
create policy "Admins can insert connectivity locations"
  on public.connectivity_locations
  for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update connectivity locations"
  on public.connectivity_locations;
create policy "Admins can update connectivity locations"
  on public.connectivity_locations
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete connectivity locations"
  on public.connectivity_locations;
create policy "Admins can delete connectivity locations"
  on public.connectivity_locations
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert connectivity plans"
  on public.connectivity_plans;
create policy "Admins can insert connectivity plans"
  on public.connectivity_plans
  for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update connectivity plans"
  on public.connectivity_plans;
create policy "Admins can update connectivity plans"
  on public.connectivity_plans
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete connectivity plans"
  on public.connectivity_plans;
create policy "Admins can delete connectivity plans"
  on public.connectivity_plans
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
