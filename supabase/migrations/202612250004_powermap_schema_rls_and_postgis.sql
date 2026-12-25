-- ============================================================================
-- Phase 2 (Feature #3 — PowerMap) Migration 004:
-- Tables, Constraints, Indexes, RLS, Grants, and Conditional PostGIS Support
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table: public.powermap_locations
-- ----------------------------------------------------------------------------
create table if not exists public.powermap_locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) > 0),
  category text not null check (
    category in (
      'Café',
      'Airport',
      'Transit Hub',
      'Coworking',
      'Mall',
      'Library',
      'Hotel',
      'Public Lounge'
    )
  ),
  description text not null default '',
  address text not null default '',
  area text not null check (char_length(trim(area)) > 0),
  city text not null default 'Pune' check (char_length(trim(city)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  socket_types text[] not null default '{}',
  usb_a_available boolean not null default false,
  usb_c_available boolean not null default false,
  fast_charging_available boolean not null default false,
  access_type text not null default 'free' check (access_type in ('free', 'paid')),
  access_restrictions text not null default '',
  operating_hours text not null default '',
  reported_status text not null default 'unknown' check (
    reported_status in ('working', 'occupied', 'unknown')
  ),
  last_reported_at timestamptz,
  verification_status text not null default 'simulated' check (
    verification_status in ('verified', 'community_reported', 'simulated', 'unknown')
  ),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_powermap_locations_published_city
  on public.powermap_locations (is_published, city);

create index if not exists idx_powermap_locations_category
  on public.powermap_locations (category);

create index if not exists idx_powermap_locations_access_status
  on public.powermap_locations (access_type, reported_status);

create index if not exists idx_powermap_locations_lat_lng
  on public.powermap_locations (latitude, longitude);

drop trigger if exists trg_powermap_locations_updated_at on public.powermap_locations;
create trigger trg_powermap_locations_updated_at
  before update on public.powermap_locations
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.powermap_reports
-- ----------------------------------------------------------------------------
create table if not exists public.powermap_reports (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.powermap_locations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reporter_label text not null default 'Traveler' check (char_length(trim(reporter_label)) > 0),
  status text not null check (status in ('working', 'occupied', 'unknown')),
  note text not null default '' check (char_length(note) <= 500),
  ports_working_count integer check (ports_working_count is null or ports_working_count >= 0),
  verification_status text not null default 'simulated' check (
    verification_status in ('verified', 'community_reported', 'simulated', 'unknown')
  ),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  reported_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_powermap_reports_location_reported_at
  on public.powermap_reports (location_id, reported_at desc);

create index if not exists idx_powermap_reports_published_status
  on public.powermap_reports (is_published, status);

-- Keep parent location's latest reported_status synchronized on new report insert
create or replace function public.sync_powermap_location_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_published = true then
    update public.powermap_locations
       set reported_status = new.status,
           last_reported_at = greatest(coalesce(last_reported_at, new.reported_at), new.reported_at)
     where id = new.location_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_powermap_reports_sync_status on public.powermap_reports;
create trigger trg_powermap_reports_sync_status
  after insert on public.powermap_reports
  for each row
  execute function public.sync_powermap_location_status();

-- ----------------------------------------------------------------------------
-- Table: public.country_plug_guides
-- ----------------------------------------------------------------------------
create table if not exists public.country_plug_guides (
  id uuid primary key default gen_random_uuid(),
  country_code text not null unique check (char_length(trim(country_code)) = 2),
  country_name text not null check (char_length(trim(country_name)) > 0),
  plug_types text[] not null check (cardinality(plug_types) > 0),
  voltage text not null check (char_length(trim(voltage)) > 0),
  frequency text not null check (char_length(trim(frequency)) > 0),
  adapter_needed_from_india boolean not null default true,
  adapter_notes text not null default '',
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_country_plug_guides_published_name
  on public.country_plug_guides (is_published, country_name);

drop trigger if exists trg_country_plug_guides_updated_at on public.country_plug_guides;
create trigger trg_country_plug_guides_updated_at
  before update on public.country_plug_guides
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) & Table Privileges
-- ----------------------------------------------------------------------------
alter table public.powermap_locations enable row level security;
alter table public.powermap_reports enable row level security;
alter table public.country_plug_guides enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.powermap_locations to anon, authenticated;
grant select on public.powermap_reports to anon, authenticated;
grant select on public.country_plug_guides to anon, authenticated;
grant insert on public.powermap_reports to authenticated;

drop policy if exists "Public can read published powermap locations"
  on public.powermap_locations;
create policy "Public can read published powermap locations"
  on public.powermap_locations
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can insert powermap locations"
  on public.powermap_locations;
create policy "Admins can insert powermap locations"
  on public.powermap_locations
  for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update powermap locations"
  on public.powermap_locations;
create policy "Admins can update powermap locations"
  on public.powermap_locations
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete powermap locations"
  on public.powermap_locations;
create policy "Admins can delete powermap locations"
  on public.powermap_locations
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read published powermap reports"
  on public.powermap_reports;
create policy "Public can read published powermap reports"
  on public.powermap_reports
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Authenticated users can submit non-demo powermap reports"
  on public.powermap_reports;
create policy "Authenticated users can submit non-demo powermap reports"
  on public.powermap_reports
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and user_id = auth.uid()
    and is_demo = false
    and verification_status = 'community_reported'
    and is_published = true
  );

drop policy if exists "Admins can update powermap reports"
  on public.powermap_reports;
create policy "Admins can update powermap reports"
  on public.powermap_reports
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete powermap reports"
  on public.powermap_reports;
create policy "Admins can delete powermap reports"
  on public.powermap_reports
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read published country plug guides"
  on public.country_plug_guides;
create policy "Public can read published country plug guides"
  on public.country_plug_guides
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can insert country plug guides"
  on public.country_plug_guides;
create policy "Admins can insert country plug guides"
  on public.country_plug_guides
  for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update country plug guides"
  on public.country_plug_guides;
create policy "Admins can update country plug guides"
  on public.country_plug_guides
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete country plug guides"
  on public.country_plug_guides;
create policy "Admins can delete country plug guides"
  on public.country_plug_guides
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- Conditional PostGIS & Nearby PowerMap RPC
-- ----------------------------------------------------------------------------
do $$
declare
  postgis_ready boolean := false;
  postgis_schema text;
begin
  if exists (select 1 from pg_available_extensions where name = 'postgis') then
    begin
      create extension if not exists postgis with schema extensions;
    exception
      when insufficient_privilege or invalid_schema_name then
        begin
          create extension if not exists postgis;
        exception
          when others then
            raise notice 'PostGIS extension could not be enabled (%). Using Haversine fallback for PowerMap.', sqlerrm;
        end;
    end;
  else
    raise notice 'PostGIS is unavailable. Using Haversine fallback for PowerMap.';
  end if;

  select n.nspname
    into postgis_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'postgis';

  if postgis_schema is not null then
    begin
      execute format(
        'alter table public.powermap_locations
           add column if not exists location_geog %I.geography(Point, 4326)',
        postgis_schema
      );

      execute format(
        $fn$
        create or replace function public.sync_powermap_location_geog()
        returns trigger
        language plpgsql
        set search_path = public, %1$I
        as $body$
        begin
          if new.latitude is not null and new.longitude is not null then
            new.location_geog := %1$I.ST_SetSRID(
              %1$I.ST_MakePoint(new.longitude, new.latitude),
              4326
            )::%1$I.geography;
          else
            new.location_geog := null;
          end if;
          return new;
        end;
        $body$;
        $fn$,
        postgis_schema
      );

      execute
        'drop trigger if exists trg_powermap_locations_sync_geog on public.powermap_locations';
      execute
        'create trigger trg_powermap_locations_sync_geog
           before insert or update of latitude, longitude on public.powermap_locations
           for each row
           execute function public.sync_powermap_location_geog()';

      execute format(
        'update public.powermap_locations
            set location_geog = %1$I.ST_SetSRID(
              %1$I.ST_MakePoint(longitude, latitude),
              4326
            )::%1$I.geography
          where location_geog is null
            and latitude is not null
            and longitude is not null',
        postgis_schema
      );

      execute
        'create index if not exists idx_powermap_locations_geog
           on public.powermap_locations using gist (location_geog)';

      execute format(
        $fn$
        create or replace function public.get_nearby_powermap_locations(
          p_lat double precision,
          p_lng double precision,
          p_radius_meters integer default 15000,
          p_limit integer default 50
        )
        returns table (
          id uuid,
          slug text,
          name text,
          category text,
          description text,
          address text,
          area text,
          city text,
          latitude double precision,
          longitude double precision,
          socket_types text[],
          usb_a_available boolean,
          usb_c_available boolean,
          fast_charging_available boolean,
          access_type text,
          access_restrictions text,
          operating_hours text,
          reported_status text,
          last_reported_at timestamptz,
          verification_status text,
          is_demo boolean,
          distance_meters double precision,
          spatial_engine text
        )
        language sql
        stable
        security invoker
        set search_path = public, %1$I
        as $body$
          with origin as (
            select %1$I.ST_SetSRID(%1$I.ST_MakePoint(p_lng, p_lat), 4326)::%1$I.geography as pt
          )
          select
            l.id,
            l.slug,
            l.name,
            l.category,
            l.description,
            l.address,
            l.area,
            l.city,
            l.latitude,
            l.longitude,
            l.socket_types,
            l.usb_a_available,
            l.usb_c_available,
            l.fast_charging_available,
            l.access_type,
            l.access_restrictions,
            l.operating_hours,
            l.reported_status,
            l.last_reported_at,
            l.verification_status,
            l.is_demo,
            %1$I.ST_Distance(l.location_geog, o.pt) as distance_meters,
            'postgis'::text as spatial_engine
          from public.powermap_locations l
          cross join origin o
          where l.is_published = true
            and l.location_geog is not null
            and %1$I.ST_DWithin(l.location_geog, o.pt, greatest(p_radius_meters, 100))
          order by distance_meters asc, l.last_reported_at desc nulls last
          limit least(greatest(p_limit, 1), 100);
        $body$;
        $fn$,
        postgis_schema
      );

      postgis_ready := true;
    exception
      when others then
        postgis_ready := false;
        raise notice 'PostGIS setup for PowerMap failed (%). Falling back to Haversine RPC.', sqlerrm;
    end;
  end if;

  if not postgis_ready then
    execute $fn$
    create or replace function public.get_nearby_powermap_locations(
      p_lat double precision,
      p_lng double precision,
      p_radius_meters integer default 15000,
      p_limit integer default 50
    )
    returns table (
      id uuid,
      slug text,
      name text,
      category text,
      description text,
      address text,
      area text,
      city text,
      latitude double precision,
      longitude double precision,
      socket_types text[],
      usb_a_available boolean,
      usb_c_available boolean,
      fast_charging_available boolean,
      access_type text,
      access_restrictions text,
      operating_hours text,
      reported_status text,
      last_reported_at timestamptz,
      verification_status text,
      is_demo boolean,
      distance_meters double precision,
      spatial_engine text
    )
    language sql
    stable
    security invoker
    set search_path = public
    as $body$
      with scored as (
        select
          l.*,
          (
            6371000 * 2 * asin(
              least(
                1.0::double precision,
                sqrt(
                  power(sin(radians((l.latitude - p_lat) / 2)), 2) +
                  cos(radians(p_lat)) * cos(radians(l.latitude)) *
                  power(sin(radians((l.longitude - p_lng) / 2)), 2)
                )
              )
            )
          ) as distance_meters
        from public.powermap_locations l
        where l.is_published = true
      )
      select
        s.id,
        s.slug,
        s.name,
        s.category,
        s.description,
        s.address,
        s.area,
        s.city,
        s.latitude,
        s.longitude,
        s.socket_types,
        s.usb_a_available,
        s.usb_c_available,
        s.fast_charging_available,
        s.access_type,
        s.access_restrictions,
        s.operating_hours,
        s.reported_status,
        s.last_reported_at,
        s.verification_status,
        s.is_demo,
        s.distance_meters,
        'haversine_fallback'::text as spatial_engine
      from scored s
      where s.distance_meters <= greatest(p_radius_meters, 100)
      order by s.distance_meters asc, s.last_reported_at desc nulls last
      limit least(greatest(p_limit, 1), 100);
    $body$;
    $fn$;
  end if;
end;
$$;

grant execute on function public.get_nearby_powermap_locations(
  double precision,
  double precision,
  integer,
  integer
) to anon, authenticated;
