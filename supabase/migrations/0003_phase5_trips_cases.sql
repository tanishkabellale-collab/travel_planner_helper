-- Travelerly Phase 5: Trips, Trip Items, and Support Cases (strict owner-only RLS)

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  start_date date,
  end_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  place_id uuid references public.places (id) on delete set null,
  day integer not null default 1 check (day >= 1),
  position integer not null default 0,
  note text
);

create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.trips enable row level security;
alter table public.trip_items enable row level security;
alter table public.cases enable row level security;

-- Owner-only access for trips
drop policy if exists "trips_owner_all" on public.trips;
create policy "trips_owner_all" on public.trips
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner-only access for trip_items via parent trip
drop policy if exists "trip_items_owner_all" on public.trip_items;
create policy "trip_items_owner_all" on public.trip_items
  for all using (
    exists (
      select 1 from public.trips t
      where t.id = trip_items.trip_id and t.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = trip_items.trip_id and t.user_id = auth.uid()
    )
  );

-- Owner reads/creates own cases; admin can read/update status
drop policy if exists "cases_owner_select" on public.cases;
create policy "cases_owner_select" on public.cases
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "cases_owner_insert" on public.cases;
create policy "cases_owner_insert" on public.cases
  for insert with check (user_id = auth.uid());

drop policy if exists "cases_admin_update" on public.cases;
create policy "cases_admin_update" on public.cases
  for update using (public.is_admin()) with check (public.is_admin());
