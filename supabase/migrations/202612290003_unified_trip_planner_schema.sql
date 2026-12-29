-- ============================================================================
-- Feature 10: Unified Trip Planner (Additive Migration)
--
-- Strategy:
--   - REUSES existing Feature 7 tables:
--       public.travel_trips, public.trip_travellers, public.trip_budget_settings
--   - Adds ONLY an optional `interests` column on public.travel_trips
--   - Adds ONLY two new itinerary tables:
--       public.trip_itinerary_days
--       public.trip_itinerary_items
--
-- Preservation Guarantees:
--   - Does NOT modify Feature 7 calculation/budget columns or constraints
--   - Does NOT modify Feature 8 or Feature 9 tables
--   - Do NOT execute automatically against a live Supabase project
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_feature10_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Additive column on existing Feature 7 table (no duplicate trips table)
ALTER TABLE public.travel_trips
  ADD COLUMN IF NOT EXISTS interests TEXT[] NOT NULL DEFAULT '{}'::text[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_travel_trips_interests'
  ) THEN
    ALTER TABLE public.travel_trips
      ADD CONSTRAINT chk_travel_trips_interests
      CHECK (
        interests <@ ARRAY[
          'adventure', 'culture', 'food', 'shopping', 'nature', 'relaxation', 'sightseeing'
        ]::text[]
      );
  END IF;
END $$;

-- 1. trip_itinerary_days
CREATE TABLE IF NOT EXISTS public.trip_itinerary_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL CHECK (day_number >= 1 AND day_number <= 366),
  date DATE NULL,
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_trip_itinerary_day_number UNIQUE (trip_id, day_number)
);

CREATE INDEX IF NOT EXISTS idx_trip_itinerary_days_trip
  ON public.trip_itinerary_days (trip_id, day_number ASC);
CREATE INDEX IF NOT EXISTS idx_trip_itinerary_days_user
  ON public.trip_itinerary_days (user_id);

DROP TRIGGER IF EXISTS trg_trip_itinerary_days_updated_at ON public.trip_itinerary_days;
CREATE TRIGGER trg_trip_itinerary_days_updated_at
  BEFORE UPDATE ON public.trip_itinerary_days
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_updated_at();

-- 2. trip_itinerary_items
CREATE TABLE IF NOT EXISTS public.trip_itinerary_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_day_id UUID NOT NULL REFERENCES public.trip_itinerary_days (id) ON DELETE CASCADE,
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  location TEXT NOT NULL DEFAULT '' CHECK (char_length(location) <= 200),
  start_time TIME NULL,
  end_time TIME NULL,
  estimated_cost NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (estimated_cost >= 0),
  category TEXT NOT NULL DEFAULT 'sightseeing' CHECK (
    category IN ('sightseeing', 'food', 'transport', 'accommodation', 'shopping', 'adventure', 'other')
  ),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (
    status IN ('planned', 'in_progress', 'completed', 'skipped')
  ),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_itinerary_item_time_order
    CHECK (start_time IS NULL OR end_time IS NULL OR end_time >= start_time)
);

CREATE INDEX IF NOT EXISTS idx_trip_itinerary_items_day_order
  ON public.trip_itinerary_items (itinerary_day_id, sort_order ASC, start_time ASC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_trip_itinerary_items_trip
  ON public.trip_itinerary_items (trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_itinerary_items_user
  ON public.trip_itinerary_items (user_id);

DROP TRIGGER IF EXISTS trg_trip_itinerary_items_updated_at ON public.trip_itinerary_items;
CREATE TRIGGER trg_trip_itinerary_items_updated_at
  BEFORE UPDATE ON public.trip_itinerary_items
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_updated_at();

-- 3. Enforce itinerary day/item parent trip ownership consistency
CREATE OR REPLACE FUNCTION public.enforce_trip_itinerary_item_trip_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  parent_trip UUID;
  parent_user UUID;
BEGIN
  SELECT d.trip_id, d.user_id INTO parent_trip, parent_user
  FROM public.trip_itinerary_days AS d
  WHERE d.id = NEW.itinerary_day_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'itinerary_day_id does not exist';
  END IF;

  IF NEW.trip_id <> parent_trip OR NEW.user_id <> parent_user THEN
    RAISE EXCEPTION 'itinerary item trip_id/user_id must match parent itinerary day';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_trip_itinerary_items_parent_match ON public.trip_itinerary_items;
CREATE TRIGGER trg_trip_itinerary_items_parent_match
  BEFORE INSERT OR UPDATE OF itinerary_day_id, trip_id, user_id
  ON public.trip_itinerary_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_itinerary_item_trip_match();

-- 4. Row Level Security (Strict Authenticated Owner Isolation)
ALTER TABLE public.trip_itinerary_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_itinerary_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own itinerary days" ON public.trip_itinerary_days;
CREATE POLICY "Users select own itinerary days"
  ON public.trip_itinerary_days FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users insert own itinerary days" ON public.trip_itinerary_days;
CREATE POLICY "Users insert own itinerary days"
  ON public.trip_itinerary_days FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users update own itinerary days" ON public.trip_itinerary_days;
CREATE POLICY "Users update own itinerary days"
  ON public.trip_itinerary_days FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users delete own itinerary days" ON public.trip_itinerary_days;
CREATE POLICY "Users delete own itinerary days"
  ON public.trip_itinerary_days FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users select own itinerary items" ON public.trip_itinerary_items;
CREATE POLICY "Users select own itinerary items"
  ON public.trip_itinerary_items FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users insert own itinerary items" ON public.trip_itinerary_items;
CREATE POLICY "Users insert own itinerary items"
  ON public.trip_itinerary_items FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users update own itinerary items" ON public.trip_itinerary_items;
CREATE POLICY "Users update own itinerary items"
  ON public.trip_itinerary_items FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users delete own itinerary items" ON public.trip_itinerary_items;
CREATE POLICY "Users delete own itinerary items"
  ON public.trip_itinerary_items FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
  );

-- 5. Least-Privilege Grants
REVOKE ALL ON public.trip_itinerary_days FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_itinerary_items FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_itinerary_days TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_itinerary_items TO authenticated;
