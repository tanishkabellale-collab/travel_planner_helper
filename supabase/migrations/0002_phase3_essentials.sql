-- Travelerly Phase 3 Essentials Migration
-- Adds external_ids (idempotent imports), media (EXIF-stripped uploads), and import_runs.

create table if not exists public.external_ids (
  place_id uuid not null references public.places (id) on delete cascade,
  source_id uuid not null references public.sources (id) on delete cascade,
  external_id text not null,
  created_at timestamptz not null default now(),
  primary key (source_id, external_id)
);

create index if not exists external_ids_place_idx on public.external_ids (place_id);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  path text not null,
  credit text,
  licence text,
  alt_text text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.import_runs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.sources (id) on delete set null,
  started_at timestamptz not null default now(),
  added integer not null default 0,
  rejected integer not null default 0,
  duplicates integer not null default 0,
  log text
);

alter table public.external_ids enable row level security;
alter table public.media enable row level security;
alter table public.import_runs enable row level security;

drop policy if exists "external_ids_public_read" on public.external_ids;
create policy "external_ids_public_read" on public.external_ids
  for select using (true);

drop policy if exists "external_ids_admin_write" on public.external_ids;
create policy "external_ids_admin_write" on public.external_ids
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "media_public_read_approved" on public.media;
create policy "media_public_read_approved" on public.media
  for select using (status = 'approved' or public.is_admin());

drop policy if exists "media_insert_auth" on public.media;
create policy "media_insert_auth" on public.media
  for insert with check (auth.uid() is not null and uploaded_by = auth.uid());

drop policy if exists "media_admin_write" on public.media;
create policy "media_admin_write" on public.media
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "import_runs_admin_only" on public.import_runs;
create policy "import_runs_admin_only" on public.import_runs
  for all using (public.is_admin()) with check (public.is_admin());
