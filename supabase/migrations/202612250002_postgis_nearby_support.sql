-- ============================================================================
-- Phase 1.3 Migration 002: Conditional PostGIS & Nearby Retrieval Strategy
-- ============================================================================
-- Inspects pg_available_extensions for postgis.
-- If available: enables PostGIS, adds a trigger-maintained geography(Point, 4326)
-- column, backfills existing rows, creates a GiST index, and compiles an
-- ST_DWithin/ST_Distance RPC.
-- If unavailable or restricted: preserves lat/lng indexing and installs a
-- clamped Haversine fallback RPC without failing the migration.
-- ============================================================================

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
            raise notice 'PostGIS extension could not be enabled (%). Falling back to Haversine RPC.', sqlerrm;
        end;
    end;
  else
    raise notice 'PostGIS is not available in pg_available_extensions. Falling back to Haversine RPC.';
  end if;

  select n.nspname
    into postgis_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'postgis';

  if postgis_schema is not null then
    begin
      execute format(
        'alter table public.connectivity_locations
           add column if not exists location_geog %I.geography(Point, 4326)',
        postgis_schema
      );

      execute format(
        $fn$
        create or replace function public.sync_connectivity_location_geog()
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
        'drop trigger if exists trg_connectivity_locations_sync_geog on public.connectivity_locations';
      execute
        'create trigger trg_connectivity_locations_sync_geog
           before insert or update of latitude, longitude on public.connectivity_locations
           for each row
           execute function public.sync_connectivity_location_geog()';

      execute format(
        'update public.connectivity_locations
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
        'create index if not exists idx_connectivity_locations_geog
           on public.connectivity_locations using gist (location_geog)';

      execute format(
        $fn$
        create or replace function public.get_nearby_connectivity_locations(
          p_lat double precision,
          p_lng double precision,
          p_radius_meters integer default 15000,
          p_limit integer default 25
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
          internet_speed_mbps numeric,
          upload_speed_mbps numeric,
          reliability_score numeric,
          security_level text,
          security_summary text,
          security_recommendation text,
          charging_available boolean,
          charging_notes text,
          seating_available boolean,
          seating_notes text,
          wifi_available boolean,
          esim_available boolean,
          local_sim_available boolean,
          offline_friendly boolean,
          hours text,
          amenities text[],
          tags text[],
          last_tested_at timestamptz,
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
            l.internet_speed_mbps,
            l.upload_speed_mbps,
            l.reliability_score,
            l.security_level,
            l.security_summary,
            l.security_recommendation,
            l.charging_available,
            l.charging_notes,
            l.seating_available,
            l.seating_notes,
            l.wifi_available,
            l.esim_available,
            l.local_sim_available,
            l.offline_friendly,
            l.hours,
            l.amenities,
            l.tags,
            l.last_tested_at,
            l.verification_status,
            l.is_demo,
            %1$I.ST_Distance(l.location_geog, o.pt) as distance_meters,
            'postgis'::text as spatial_engine
          from public.connectivity_locations l
          cross join origin o
          where l.is_published = true
            and l.location_geog is not null
            and %1$I.ST_DWithin(l.location_geog, o.pt, greatest(p_radius_meters, 100))
          order by distance_meters asc, l.reliability_score desc nulls last
          limit least(greatest(p_limit, 1), 100);
        $body$;
        $fn$,
        postgis_schema
      );

      postgis_ready := true;
    exception
      when others then
        postgis_ready := false;
        raise notice 'PostGIS column/RPC setup failed (%). Falling back to Haversine RPC.', sqlerrm;
    end;
  end if;

  if not postgis_ready then
    execute $fn$
    create or replace function public.get_nearby_connectivity_locations(
      p_lat double precision,
      p_lng double precision,
      p_radius_meters integer default 15000,
      p_limit integer default 25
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
      internet_speed_mbps numeric,
      upload_speed_mbps numeric,
      reliability_score numeric,
      security_level text,
      security_summary text,
      security_recommendation text,
      charging_available boolean,
      charging_notes text,
      seating_available boolean,
      seating_notes text,
      wifi_available boolean,
      esim_available boolean,
      local_sim_available boolean,
      offline_friendly boolean,
      hours text,
      amenities text[],
      tags text[],
      last_tested_at timestamptz,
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
        from public.connectivity_locations l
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
        s.internet_speed_mbps,
        s.upload_speed_mbps,
        s.reliability_score,
        s.security_level,
        s.security_summary,
        s.security_recommendation,
        s.charging_available,
        s.charging_notes,
        s.seating_available,
        s.seating_notes,
        s.wifi_available,
        s.esim_available,
        s.local_sim_available,
        s.offline_friendly,
        s.hours,
        s.amenities,
        s.tags,
        s.last_tested_at,
        s.verification_status,
        s.is_demo,
        s.distance_meters,
        'haversine_fallback'::text as spatial_engine
      from scored s
      where s.distance_meters <= greatest(p_radius_meters, 100)
      order by s.distance_meters asc, s.reliability_score desc nulls last
      limit least(greatest(p_limit, 1), 100);
    $body$;
    $fn$;
  end if;
end;
$$;

grant execute on function public.get_nearby_connectivity_locations(
  double precision,
  double precision,
  integer,
  integer
) to anon, authenticated;
