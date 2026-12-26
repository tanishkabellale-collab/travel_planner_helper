-- Travelerly Part A schema alignment: add optional notes column to trips
alter table public.trips
  add column if not exists notes text;
