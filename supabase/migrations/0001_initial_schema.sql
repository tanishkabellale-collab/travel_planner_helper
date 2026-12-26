-- Travelerly Phase 1 Initial Schema
-- Requires Postgres with PostGIS enabled (available in Supabase by default).

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- Fact trust status enum
do $$
begin
  if not exists (select 1 from pg_type where typname = 'fact_status') then
    create type fact_status as enum ('verified', 'needs_verification', 'unknown');
  end if;
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('user', 'host', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type report_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

-- 1. User profiles (role is server-managed; users cannot change their own role)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role user_role not null default 'user',
  created_at timestamptz not null default now()
);

-- 2. Data sources (provenance for every fact)
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  url text,
  licence text,
  fetched_at timestamptz not null default now()
);

-- 3. Places
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('doctor', 'wifi', 'charging', 'access', 'hospital', 'cafe', 'stay', 'transit')),
  name text not null,
  address text,
  city text not null,
  state text not null,
  location geography(point, 4326) not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists places_location_gix on public.places using gist (location);
create index if not exists places_city_type_idx on public.places (city, type);

-- 4. Facts attached to places (unique key per place)
create table if not exists public.facts (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  key text not null,
  value jsonb,
  unit text,
  status fact_status not null default 'unknown',
  source_id uuid references public.sources (id) on delete set null,
  checked_at timestamptz,
  unique (place_id, key)
);

create index if not exists facts_place_idx on public.facts (place_id);
create index if not exists facts_status_idx on public.facts (status);

-- 5. User-submitted reports (never overwrite verified facts until approved)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  fact_id uuid references public.facts (id) on delete set null,
  fact_key text not null,
  user_id uuid references public.profiles (id) on delete set null,
  value jsonb not null,
  note text,
  status report_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists reports_status_created_idx on public.reports (status, created_at desc);
create index if not exists reports_user_idx on public.reports (user_id);

-- 6. Admin verification decisions
create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.reports (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  decision text not null check (decision in ('approved', 'rejected')),
  reason text,
  created_at timestamptz not null default now()
);

-- 7. Saved places per user
create table if not exists public.saved_places (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

-- 8. Audit log (admin changes only)
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid not null,
  at timestamptz not null default now()
);

create index if not exists audit_log_at_idx on public.audit_log (at desc);

-- Helper: check whether current authenticated user is admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Trigger: auto-create profile row on auth.users signup (always role = 'user')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger: strictly prevent non-admins (including users editing themselves) from changing role
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Users cannot change their own role.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_self_change();

-- Atomic admin review RPC: approve or reject a report, update fact on approval, log audit entry
create or replace function public.review_report(
  p_report_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_report public.reports%rowtype;
  v_fact_id uuid;
  v_source_id uuid;
  v_now timestamptz := now();
begin
  if v_admin_id is null or not public.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_report.status <> 'pending' then
    raise exception 'already_reviewed' using errcode = '22023';
  end if;

  update public.reports
    set status = p_decision::report_status
    where id = p_report_id;

  insert into public.verifications (report_id, admin_id, decision, reason, created_at)
  values (p_report_id, v_admin_id, p_decision, nullif(trim(coalesce(p_reason, '')), ''), v_now);

  if p_decision = 'approved' then
    select id into v_source_id
    from public.sources
    where type = 'community_verified'
    order by fetched_at desc
    limit 1;

    if v_source_id is null then
      insert into public.sources (name, type, url, licence, fetched_at)
      values ('Travelerly Admin-Verified Community Report', 'community_verified', null, 'CC-BY-4.0', v_now)
      returning id into v_source_id;
    end if;

    insert into public.facts (place_id, key, value, status, source_id, checked_at)
    values (v_report.place_id, v_report.fact_key, v_report.value, 'verified', v_source_id, v_now)
    on conflict (place_id, key) do update
      set value = excluded.value,
          status = 'verified',
          source_id = excluded.source_id,
          checked_at = excluded.checked_at
    returning id into v_fact_id;

    insert into public.audit_log (actor_id, action, table_name, record_id, at)
    values (v_admin_id, 'approve_report', 'facts', v_fact_id, v_now);
  else
    insert into public.audit_log (actor_id, action, table_name, record_id, at)
    values (v_admin_id, 'reject_report', 'reports', p_report_id, v_now);
  end if;

  return jsonb_build_object(
    'id', p_report_id,
    'status', p_decision,
    'reviewed_at', v_now
  );
end;
$$;

-- Spatial search RPC (pushes type, query, and PostGIS distance filtering down to DB)
create or replace function public.search_places(
  p_type text default null,
  p_q text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_m integer default 5000,
  p_limit integer default 50
)
returns table (
  id uuid,
  type text,
  name text,
  address text,
  city text,
  state text,
  lat double precision,
  lng double precision,
  is_demo boolean,
  distance_m double precision,
  created_at timestamptz
)
language sql
stable
security invoker
as $$
  select
    p.id,
    p.type,
    p.name,
    p.address,
    p.city,
    p.state,
    st_y(p.location::geometry) as lat,
    st_x(p.location::geometry) as lng,
    p.is_demo,
    case
      when p_lat is not null and p_lng is not null then
        st_distance(p.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography)
      else null
    end as distance_m,
    p.created_at
  from public.places p
  where (p_type is null or p_type = '' or p.type = p_type)
    and (
      p_q is null or p_q = '' or
      p.name ilike '%' || p_q || '%' or
      coalesce(p.address, '') ilike '%' || p_q || '%' or
      p.city ilike '%' || p_q || '%' or
      p.state ilike '%' || p_q || '%'
    )
    and (
      p_lat is null or p_lng is null or p_radius_m is null or
      st_dwithin(
        p.location,
        st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography,
        p_radius_m
      )
    )
  order by distance_m nulls last, p.name asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.sources enable row level security;
alter table public.places enable row level security;
alter table public.facts enable row level security;
alter table public.reports enable row level security;
alter table public.verifications enable row level security;
alter table public.saved_places enable row level security;
alter table public.audit_log enable row level security;

-- profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- sources policies (public read, admin write)
drop policy if exists "sources_public_read" on public.sources;
create policy "sources_public_read" on public.sources
  for select using (true);

drop policy if exists "sources_admin_write" on public.sources;
create policy "sources_admin_write" on public.sources
  for all using (public.is_admin()) with check (public.is_admin());

-- places policies (public read, admin write)
drop policy if exists "places_public_read" on public.places;
create policy "places_public_read" on public.places
  for select using (true);

drop policy if exists "places_admin_write" on public.places;
create policy "places_admin_write" on public.places
  for all using (public.is_admin()) with check (public.is_admin());

-- facts policies (public read, admin write)
drop policy if exists "facts_public_read" on public.facts;
create policy "facts_public_read" on public.facts
  for select using (true);

drop policy if exists "facts_admin_write" on public.facts;
create policy "facts_admin_write" on public.facts
  for all using (public.is_admin()) with check (public.is_admin());

-- reports policies (users see/create only their own; admins see/update all)
drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin" on public.reports
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert with check (auth.uid() is not null and user_id = auth.uid() and status = 'pending');

drop policy if exists "reports_update_admin_only" on public.reports;
create policy "reports_update_admin_only" on public.reports
  for update using (public.is_admin()) with check (public.is_admin());

-- verifications policies (admin write, owner of report or admin read)
drop policy if exists "verifications_select_owner_or_admin" on public.verifications;
create policy "verifications_select_owner_or_admin" on public.verifications
  for select using (
    public.is_admin() or exists (
      select 1 from public.reports r where r.id = verifications.report_id and r.user_id = auth.uid()
    )
  );

drop policy if exists "verifications_admin_write" on public.verifications;
create policy "verifications_admin_write" on public.verifications
  for all using (public.is_admin()) with check (public.is_admin());

-- saved_places policies (owner only)
drop policy if exists "saved_places_owner_select" on public.saved_places;
create policy "saved_places_owner_select" on public.saved_places
  for select using (user_id = auth.uid());

drop policy if exists "saved_places_owner_insert" on public.saved_places;
create policy "saved_places_owner_insert" on public.saved_places
  for insert with check (user_id = auth.uid());

drop policy if exists "saved_places_owner_delete" on public.saved_places;
create policy "saved_places_owner_delete" on public.saved_places
  for delete using (user_id = auth.uid());

-- audit_log policies (admin read/write only)
drop policy if exists "audit_log_admin_read" on public.audit_log;
create policy "audit_log_admin_read" on public.audit_log
  for select using (public.is_admin());

drop policy if exists "audit_log_admin_insert" on public.audit_log;
create policy "audit_log_admin_insert" on public.audit_log
  for insert with check (public.is_admin());
