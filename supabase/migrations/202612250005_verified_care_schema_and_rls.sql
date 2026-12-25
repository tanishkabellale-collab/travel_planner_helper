-- ============================================================================
-- Phase 3 (Feature #4 — VerifiedCareFinder) Migration 005:
-- care_-prefixed Tables, Constraints, Indexes, RLS, Read-Only Grants,
-- and Conditional PostGIS Nearby Facility Support
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table: public.care_specialties
-- ----------------------------------------------------------------------------
create table if not exists public.care_specialties (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null unique check (char_length(trim(name)) > 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_care_specialties_published_name
  on public.care_specialties (is_published, name);

drop trigger if exists trg_care_specialties_updated_at on public.care_specialties;
create trigger trg_care_specialties_updated_at
  before update on public.care_specialties
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_facilities
-- ----------------------------------------------------------------------------
create table if not exists public.care_facilities (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  area text not null check (char_length(trim(area)) > 0),
  city text not null default 'Pune' check (char_length(trim(city)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  is_synthetic boolean not null default true check (is_synthetic),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_care_facilities_published_area
  on public.care_facilities (is_published, city, area);

create index if not exists idx_care_facilities_lat_lng
  on public.care_facilities (latitude, longitude);

drop trigger if exists trg_care_facilities_updated_at on public.care_facilities;
create trigger trg_care_facilities_updated_at
  before update on public.care_facilities
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_doctors
-- ----------------------------------------------------------------------------
create table if not exists public.care_doctors (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  facility_id integer not null references public.care_facilities(id) on delete restrict,
  specialty_id integer not null references public.care_specialties(id) on delete restrict,
  experience_years integer not null check (experience_years >= 0),
  verification_status text not null check (
    verification_status in ('simulated_verified', 'pending', 'unverified', 'expired')
  ),
  is_synthetic boolean not null default true check (is_synthetic),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_care_doctors_published_specialty
  on public.care_doctors (is_published, specialty_id);

create index if not exists idx_care_doctors_facility
  on public.care_doctors (facility_id);

create index if not exists idx_care_doctors_verification
  on public.care_doctors (verification_status);

drop trigger if exists trg_care_doctors_updated_at on public.care_doctors;
create trigger trg_care_doctors_updated_at
  before update on public.care_doctors
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_fees
-- (All fee components allow NULL so missing amounts stay unknown, never zero.)
-- ----------------------------------------------------------------------------
create table if not exists public.care_fees (
  doctor_id integer primary key references public.care_doctors(id) on delete cascade,
  consultation_inr numeric(10, 2) check (consultation_inr is null or consultation_inr >= 0),
  registration_inr numeric(10, 2) check (registration_inr is null or registration_inr >= 0),
  booking_inr numeric(10, 2) check (booking_inr is null or booking_inr >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  fee_source text not null default 'synthetic_demo' check (char_length(trim(fee_source)) > 0),
  fee_updated_at timestamptz not null default '2026-12-25T10:00:00+05:30',
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_care_fees_updated_at on public.care_fees;
create trigger trg_care_fees_updated_at
  before update on public.care_fees
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_availability
-- (Day offsets are relative to explicit demo_anchor_date in timezone.)
-- ----------------------------------------------------------------------------
create table if not exists public.care_availability (
  id integer primary key check (id > 0),
  doctor_id integer not null references public.care_doctors(id) on delete cascade,
  day_offset integer not null check (day_offset >= 0),
  time_local time not null,
  timezone text not null default 'Asia/Kolkata' check (char_length(trim(timezone)) > 0),
  demo_anchor_date date not null default '2026-12-25',
  available boolean not null,
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_care_availability_doctor_day
  on public.care_availability (doctor_id, day_offset, time_local);

drop trigger if exists trg_care_availability_updated_at on public.care_availability;
create trigger trg_care_availability_updated_at
  before update on public.care_availability
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_verifications
-- ----------------------------------------------------------------------------
create table if not exists public.care_verifications (
  doctor_id integer primary key references public.care_doctors(id) on delete cascade,
  status text not null check (
    status in ('simulated_verified', 'pending', 'unverified', 'expired')
  ),
  source text not null check (char_length(trim(source)) > 0),
  match_status text not null default 'demo_match' check (
    match_status in ('demo_match', 'pending_review', 'unmatched', 'stale_recheck_required')
  ),
  reviewer_label text not null default 'Demo Compliance Reviewer',
  last_checked_at timestamptz not null default '2026-12-25T10:00:00+05:30',
  notes text not null default '',
  is_synthetic boolean not null default true check (is_synthetic),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_care_verifications_updated_at on public.care_verifications;
create trigger trg_care_verifications_updated_at
  before update on public.care_verifications
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.care_reviews
-- ----------------------------------------------------------------------------
create table if not exists public.care_reviews (
  id integer primary key check (id > 0),
  doctor_id integer not null references public.care_doctors(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  is_synthetic boolean not null default true check (is_synthetic),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_care_reviews_doctor
  on public.care_reviews (doctor_id);

drop trigger if exists trg_care_reviews_updated_at on public.care_reviews;
create trigger trg_care_reviews_updated_at
  before update on public.care_reviews
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) & Read-Only Public Grants
-- ----------------------------------------------------------------------------
alter table public.care_specialties enable row level security;
alter table public.care_facilities enable row level security;
alter table public.care_doctors enable row level security;
alter table public.care_fees enable row level security;
alter table public.care_availability enable row level security;
alter table public.care_verifications enable row level security;
alter table public.care_reviews enable row level security;

grant usage on schema public to anon, authenticated;

revoke all on public.care_specialties from anon, authenticated;
revoke all on public.care_facilities from anon, authenticated;
revoke all on public.care_doctors from anon, authenticated;
revoke all on public.care_fees from anon, authenticated;
revoke all on public.care_availability from anon, authenticated;
revoke all on public.care_verifications from anon, authenticated;
revoke all on public.care_reviews from anon, authenticated;

grant select on public.care_specialties to anon, authenticated;
grant select on public.care_facilities to anon, authenticated;
grant select on public.care_doctors to anon, authenticated;
grant select on public.care_fees to anon, authenticated;
grant select on public.care_availability to anon, authenticated;
grant select on public.care_verifications to anon, authenticated;
grant select on public.care_reviews to anon, authenticated;

-- Public read policies (published rows only)
drop policy if exists "Public can read published care specialties" on public.care_specialties;
create policy "Public can read published care specialties"
  on public.care_specialties for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care facilities" on public.care_facilities;
create policy "Public can read published care facilities"
  on public.care_facilities for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care doctors" on public.care_doctors;
create policy "Public can read published care doctors"
  on public.care_doctors for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care fees" on public.care_fees;
create policy "Public can read published care fees"
  on public.care_fees for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care availability" on public.care_availability;
create policy "Public can read published care availability"
  on public.care_availability for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care verifications" on public.care_verifications;
create policy "Public can read published care verifications"
  on public.care_verifications for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published care reviews" on public.care_reviews;
create policy "Public can read published care reviews"
  on public.care_reviews for select to anon, authenticated
  using (is_published = true);

-- Admin-only write policies
drop policy if exists "Admins can manage care specialties" on public.care_specialties;
create policy "Admins can manage care specialties"
  on public.care_specialties for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care facilities" on public.care_facilities;
create policy "Admins can manage care facilities"
  on public.care_facilities for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care doctors" on public.care_doctors;
create policy "Admins can manage care doctors"
  on public.care_doctors for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care fees" on public.care_fees;
create policy "Admins can manage care fees"
  on public.care_fees for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care availability" on public.care_availability;
create policy "Admins can manage care availability"
  on public.care_availability for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care verifications" on public.care_verifications;
create policy "Admins can manage care verifications"
  on public.care_verifications for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage care reviews" on public.care_reviews;
create policy "Admins can manage care reviews"
  on public.care_reviews for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- Conditional PostGIS & Nearby Care Facility RPC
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
            raise notice 'PostGIS extension could not be enabled (%). Using Haversine fallback for VerifiedCare.', sqlerrm;
        end;
    end;
  else
    raise notice 'PostGIS is unavailable. Using Haversine fallback for VerifiedCare.';
  end if;

  select n.nspname
    into postgis_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'postgis';

  if postgis_schema is not null then
    begin
      execute format(
        'alter table public.care_facilities
           add column if not exists location_geog %I.geography(Point, 4326)',
        postgis_schema
      );

      execute format(
        $fn$
        create or replace function public.sync_care_facility_geog()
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

      execute 'drop trigger if exists trg_care_facilities_sync_geog on public.care_facilities';
      execute
        'create trigger trg_care_facilities_sync_geog
           before insert or update of latitude, longitude on public.care_facilities
           for each row
           execute function public.sync_care_facility_geog()';

      execute format(
        'update public.care_facilities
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
        'create index if not exists idx_care_facilities_geog
           on public.care_facilities using gist (location_geog)';

      execute format(
        $fn$
        create or replace function public.get_nearby_care_facilities(
          p_lat double precision,
          p_lng double precision,
          p_radius_meters integer default 25000,
          p_limit integer default 30
        )
        returns table (
          id integer,
          slug text,
          name text,
          area text,
          city text,
          latitude double precision,
          longitude double precision,
          is_synthetic boolean,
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
            f.id,
            f.slug,
            f.name,
            f.area,
            f.city,
            f.latitude,
            f.longitude,
            f.is_synthetic,
            f.is_demo,
            %1$I.ST_Distance(f.location_geog, o.pt) as distance_meters,
            'postgis'::text as spatial_engine
          from public.care_facilities f
          cross join origin o
          where f.is_published = true
            and f.location_geog is not null
            and %1$I.ST_DWithin(f.location_geog, o.pt, greatest(p_radius_meters, 100))
          order by distance_meters asc, f.id asc
          limit least(greatest(p_limit, 1), 100);
        $body$;
        $fn$,
        postgis_schema
      );

      postgis_ready := true;
    exception
      when others then
        postgis_ready := false;
        raise notice 'PostGIS setup for VerifiedCare failed (%). Falling back to Haversine RPC.', sqlerrm;
    end;
  end if;

  if not postgis_ready then
    execute $fn$
    create or replace function public.get_nearby_care_facilities(
      p_lat double precision,
      p_lng double precision,
      p_radius_meters integer default 25000,
      p_limit integer default 30
    )
    returns table (
      id integer,
      slug text,
      name text,
      area text,
      city text,
      latitude double precision,
      longitude double precision,
      is_synthetic boolean,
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
          f.*,
          (
            6371000 * 2 * asin(
              least(
                1.0::double precision,
                sqrt(
                  power(sin(radians((f.latitude - p_lat) / 2)), 2) +
                  cos(radians(p_lat)) * cos(radians(f.latitude)) *
                  power(sin(radians((f.longitude - p_lng) / 2)), 2)
                )
              )
            )
          ) as distance_meters
        from public.care_facilities f
        where f.is_published = true
      )
      select
        s.id,
        s.slug,
        s.name,
        s.area,
        s.city,
        s.latitude,
        s.longitude,
        s.is_synthetic,
        s.is_demo,
        s.distance_meters,
        'haversine_fallback'::text as spatial_engine
      from scored s
      where s.distance_meters <= greatest(p_radius_meters, 100)
      order by s.distance_meters asc, s.id asc
      limit least(greatest(p_limit, 1), 100);
    $body$;
    $fn$;
  end if;
end;
$$;

grant execute on function public.get_nearby_care_facilities(
  double precision,
  double precision,
  integer,
  integer
) to anon, authenticated;
