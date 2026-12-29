-- ============================================================================
-- Feature 7: True Cost Calculator schema, RLS, and grants
-- First-applied draft. Does not alter Feature 9 tables or public.set_updated_at().
-- Does not insert user-owned trips.
-- CREATE TABLE IF NOT EXISTS will not add columns if an older draft was already applied.
-- Do not run this file until an explicit approval to execute SQL.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_feature7_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.lock_feature7_trip(p_trip_id uuid)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
BEGIN
  -- Namespace 7048 is Feature 7 trip-date serialization only.
  -- hashtext collisions only add extra serialization; they cannot store an invalid date.
  PERFORM pg_advisory_xact_lock(7048, hashtext(p_trip_id::text));
END;
$$;

CREATE OR REPLACE FUNCTION public.lock_feature7_trip_pair(p_first uuid, p_second uuid)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
BEGIN
  IF p_second IS NULL OR p_first = p_second THEN
    PERFORM public.lock_feature7_trip(p_first);
  ELSIF p_first < p_second THEN
    PERFORM public.lock_feature7_trip(p_first);
    PERFORM public.lock_feature7_trip(p_second);
  ELSE
    PERFORM public.lock_feature7_trip(p_second);
    PERFORM public.lock_feature7_trip(p_first);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_expense_date()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
  dep DATE;
  ret DATE;
BEGIN
  IF NEW.expense_date IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    PERFORM public.lock_feature7_trip_pair(OLD.trip_id, NEW.trip_id);
  ELSE
    PERFORM public.lock_feature7_trip(NEW.trip_id);
  END IF;

  SELECT t.departure_date, t.return_date
    INTO dep, ret
  FROM public.travel_trips AS t
  WHERE t.id = NEW.trip_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'expense_date cannot be checked because the trip was not found';
  END IF;

  IF NEW.expense_date < dep OR NEW.expense_date > ret THEN
    RAISE EXCEPTION 'expense_date must fall on or between the trip departure and return dates';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_stay_window()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
  dep DATE;
  ret DATE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    PERFORM public.lock_feature7_trip_pair(OLD.trip_id, NEW.trip_id);
  ELSE
    PERFORM public.lock_feature7_trip(NEW.trip_id);
  END IF;

  SELECT t.departure_date, t.return_date
    INTO dep, ret
  FROM public.travel_trips AS t
  WHERE t.id = NEW.trip_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'stay dates cannot be checked because the trip was not found';
  END IF;

  IF NEW.check_in_date < dep OR NEW.check_out_date > ret THEN
    RAISE EXCEPTION 'stay dates must fall within the trip departure and return dates';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_trip_date_window()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
BEGIN
  IF NEW.departure_date IS NOT DISTINCT FROM OLD.departure_date
     AND NEW.return_date IS NOT DISTINCT FROM OLD.return_date THEN
    RETURN NEW;
  END IF;

  -- Trip advisory lock is taken before the child read. The following SELECT
  -- is a new Read Committed snapshot, so it sees child rows committed by any
  -- session that released this lock. Child triggers take the same lock before
  -- they read these dates. This trigger does not lock child rows.
  PERFORM public.lock_feature7_trip(NEW.id);

  IF EXISTS (
    SELECT 1
    FROM public.trip_expenses AS e
    WHERE e.trip_id = NEW.id
      AND e.expense_date IS NOT NULL
      AND (e.expense_date < NEW.departure_date OR e.expense_date > NEW.return_date)
  ) THEN
    RAISE EXCEPTION 'new trip dates would leave an expense_date outside the trip';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.trip_accommodations AS a
    WHERE a.trip_id = NEW.id
      AND (a.check_in_date < NEW.departure_date OR a.check_out_date > NEW.return_date)
  ) THEN
    RAISE EXCEPTION 'new trip dates would leave a stay outside the trip';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.feature7_demo_price_signal(
  quoted_amount NUMERIC,
  quoted_currency TEXT,
  reference_unit NUMERIC,
  reference_currency TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  quote_rate NUMERIC(18, 8);
  reference_rate NUMERIC(18, 8);
  ratio NUMERIC;
BEGIN
  IF quoted_amount IS NULL OR quoted_amount < 0
     OR reference_unit IS NULL OR reference_unit <= 0
     OR quoted_currency IS NULL OR reference_currency IS NULL THEN
    RETURN 'insufficient_comparison_data';
  END IF;

  SELECT c.rate_to_usd INTO quote_rate
  FROM public.currency_rates AS c
  WHERE c.code = quoted_currency;

  SELECT c.rate_to_usd INTO reference_rate
  FROM public.currency_rates AS c
  WHERE c.code = reference_currency;

  IF quote_rate IS NULL OR reference_rate IS NULL
     OR quote_rate <= 0 OR reference_rate <= 0 THEN
    RETURN 'insufficient_comparison_data';
  END IF;

  ratio := (quoted_amount * quote_rate) / (reference_unit * reference_rate);

  IF ratio <= 1.15 THEN
    RETURN 'normal_reference';
  ELSIF ratio <= 1.75 THEN
    RETURN 'potentially_expensive';
  ELSE
    RETURN 'unusually_expensive';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_demo_price_signal()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
  ref_currency TEXT;
  ref_unit NUMERIC(14, 4);
  expected TEXT;
BEGIN
  IF NEW.price_signal IS NULL OR NEW.price_signal = 'insufficient_comparison_data' THEN
    RETURN NEW;
  END IF;

  SELECT c.currency, c.unit_amount
    INTO ref_currency, ref_unit
  FROM public.cost_demo_scenarios AS c
  WHERE c.scenario_number = NEW.reference_line_number;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'priced demo scenario % has no reference line', NEW.scenario_key;
  END IF;

  expected := public.feature7_demo_price_signal(
    NEW.quoted_amount, NEW.quoted_currency, ref_unit, ref_currency
  );

  IF expected = 'insufficient_comparison_data' THEN
    RAISE EXCEPTION
      'scenario % cannot be priced without a positive reference unit and currency rates',
      NEW.scenario_key;
  END IF;

  IF NEW.price_signal <> expected THEN
    RAISE EXCEPTION 'price_signal % does not match converted ratio; expected %',
      NEW.price_signal, expected;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.lock_feature7_demo_price_catalog()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(7047, 1);
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_reference_price_consistency()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec RECORD;
  expected TEXT;
BEGIN
  IF NEW.unit_amount IS NOT DISTINCT FROM OLD.unit_amount
     AND NEW.currency IS NOT DISTINCT FROM OLD.currency THEN
    RETURN NEW;
  END IF;

  IF NEW.unit_amount <= 0 AND EXISTS (
    SELECT 1
    FROM public.demo_travel_scenarios AS s
    WHERE s.reference_line_number = NEW.scenario_number
      AND s.price_signal IS NOT NULL
      AND s.price_signal <> 'insufficient_comparison_data'
  ) THEN
    RAISE EXCEPTION
      'cannot set reference unit_amount to % while priced scenarios reference line %',
      NEW.unit_amount, NEW.scenario_number;
  END IF;

  FOR rec IN
    SELECT s.scenario_key, s.quoted_amount, s.quoted_currency, s.price_signal
    FROM public.demo_travel_scenarios AS s
    WHERE s.reference_line_number = NEW.scenario_number
      AND s.price_signal IS NOT NULL
      AND s.price_signal <> 'insufficient_comparison_data'
    ORDER BY s.scenario_key
  LOOP
    expected := public.feature7_demo_price_signal(
      rec.quoted_amount, rec.quoted_currency, NEW.unit_amount, NEW.currency
    );

    IF expected = 'insufficient_comparison_data' THEN
      RAISE EXCEPTION
        'cannot revalidate scenario % because currency rates or amounts are insufficient',
        rec.scenario_key;
    END IF;

    IF rec.price_signal IS DISTINCT FROM expected THEN
      UPDATE public.demo_travel_scenarios
      SET price_signal = expected
      WHERE scenario_key = rec.scenario_key;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_feature7_rate_consistency()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec RECORD;
  expected TEXT;
BEGIN
  IF NEW.rate_to_usd IS NOT DISTINCT FROM OLD.rate_to_usd THEN
    RETURN NEW;
  END IF;

  FOR rec IN
    SELECT
      s.scenario_key,
      s.quoted_amount,
      s.quoted_currency,
      s.price_signal,
      c.unit_amount,
      c.currency AS reference_currency
    FROM public.demo_travel_scenarios AS s
    JOIN public.cost_demo_scenarios AS c
      ON c.scenario_number = s.reference_line_number
    WHERE s.price_signal IS NOT NULL
      AND s.price_signal <> 'insufficient_comparison_data'
      AND (s.quoted_currency = NEW.code OR c.currency = NEW.code)
    ORDER BY s.scenario_key
  LOOP
    expected := public.feature7_demo_price_signal(
      rec.quoted_amount,
      rec.quoted_currency,
      rec.unit_amount,
      rec.reference_currency
    );

    IF expected = 'insufficient_comparison_data' THEN
      RAISE EXCEPTION
        'cannot revalidate scenario % after a rate change for %',
        rec.scenario_key, NEW.code;
    END IF;

    IF rec.price_signal IS DISTINCT FROM expected THEN
      UPDATE public.demo_travel_scenarios
      SET price_signal = expected
      WHERE scenario_key = rec.scenario_key;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

-- 1. currency_rates
CREATE TABLE IF NOT EXISTS public.currency_rates (
  code TEXT PRIMARY KEY CHECK (char_length(code) = 3 AND code = upper(code)),
  name TEXT NOT NULL UNIQUE,
  symbol TEXT NOT NULL,
  decimal_places SMALLINT NOT NULL DEFAULT 2 CHECK (decimal_places IN (0, 2)),
  rate_to_usd NUMERIC(18, 8) NOT NULL CHECK (rate_to_usd > 0),
  default_spread_pct NUMERIC(5, 2) NOT NULL DEFAULT 2.00
    CHECK (default_spread_pct >= 0 AND default_spread_pct <= 25),
  rate_source TEXT NOT NULL DEFAULT 'seeded_demo'
    CHECK (rate_source IN ('seeded_demo', 'admin_maintained')),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_currency_rates_updated_at ON public.currency_rates;
CREATE TRIGGER trg_currency_rates_updated_at
  BEFORE UPDATE ON public.currency_rates
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

DROP TRIGGER IF EXISTS trg_currency_rates_lock_catalog ON public.currency_rates;
CREATE TRIGGER trg_currency_rates_lock_catalog
  BEFORE UPDATE OF rate_to_usd ON public.currency_rates
  FOR EACH STATEMENT EXECUTE FUNCTION public.lock_feature7_demo_price_catalog();

DROP TRIGGER IF EXISTS trg_currency_rates_consistency ON public.currency_rates;
CREATE TRIGGER trg_currency_rates_consistency
  AFTER UPDATE OF rate_to_usd ON public.currency_rates
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_rate_consistency();

-- 2. cost_demo_scenarios
CREATE TABLE IF NOT EXISTS public.cost_demo_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_number SMALLINT NOT NULL UNIQUE CHECK (scenario_number BETWEEN 1 AND 30),
  name TEXT NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 3),
  category TEXT NOT NULL CHECK (
    category IN (
      'transportation', 'accommodation', 'food', 'local_transportation',
      'activities', 'shopping', 'taxes', 'hidden_fees', 'contingency'
    )
  ),
  destination TEXT NOT NULL CHECK (char_length(trim(destination)) >= 2),
  currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  unit_amount NUMERIC(14, 4) NOT NULL CHECK (unit_amount >= 0),
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total_amount NUMERIC(14, 4) NOT NULL CHECK (total_amount >= 0),
  explanation TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_demo = TRUE),
  demo_label TEXT NOT NULL DEFAULT 'DEMO DATA' CHECK (demo_label = 'DEMO DATA'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (round(total_amount, 4) = round(unit_amount * quantity, 4))
);

CREATE INDEX IF NOT EXISTS idx_cost_demo_scenarios_category ON public.cost_demo_scenarios (category);
CREATE INDEX IF NOT EXISTS idx_cost_demo_scenarios_currency ON public.cost_demo_scenarios (currency);

DROP TRIGGER IF EXISTS trg_cost_demo_scenarios_updated_at ON public.cost_demo_scenarios;
CREATE TRIGGER trg_cost_demo_scenarios_updated_at
  BEFORE UPDATE ON public.cost_demo_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

DROP TRIGGER IF EXISTS trg_cost_demo_scenarios_lock_catalog ON public.cost_demo_scenarios;
CREATE TRIGGER trg_cost_demo_scenarios_lock_catalog
  BEFORE UPDATE OF unit_amount, currency ON public.cost_demo_scenarios
  FOR EACH STATEMENT EXECUTE FUNCTION public.lock_feature7_demo_price_catalog();

DROP TRIGGER IF EXISTS trg_cost_demo_scenarios_reference_consistency ON public.cost_demo_scenarios;
CREATE TRIGGER trg_cost_demo_scenarios_reference_consistency
  AFTER UPDATE OF unit_amount, currency ON public.cost_demo_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_reference_price_consistency();

-- 3. demo_travel_scenarios
CREATE TABLE IF NOT EXISTS public.demo_travel_scenarios (
  scenario_key TEXT PRIMARY KEY
    CHECK (scenario_key = lower(scenario_key) AND char_length(scenario_key) BETWEEN 3 AND 60),
  scenario_number SMALLINT NOT NULL UNIQUE CHECK (scenario_number BETWEEN 1 AND 20),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  origin_city TEXT NOT NULL DEFAULT '',
  destination_country TEXT NOT NULL CHECK (char_length(trim(destination_country)) >= 2),
  destination_city TEXT NOT NULL DEFAULT '',
  duration_nights INTEGER NOT NULL CHECK (duration_nights >= 0 AND duration_nights <= 366),
  adults_count INTEGER NOT NULL CHECK (adults_count >= 0 AND adults_count <= 100),
  children_count INTEGER NOT NULL CHECK (children_count >= 0 AND children_count <= 100),
  travellers_total INTEGER NOT NULL CHECK (travellers_total >= 1 AND travellers_total <= 100),
  travel_style TEXT NOT NULL CHECK (travel_style IN ('budget', 'standard', 'premium', 'luxury')),
  primary_currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  target_budget NUMERIC(14, 4) NOT NULL CHECK (target_budget >= 0),
  traveller_profile TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  edge_case_note TEXT NOT NULL DEFAULT '',
  feature_tags TEXT[] NOT NULL DEFAULT '{}',
  phrasebook_language_code TEXT
    CHECK (phrasebook_language_code IS NULL OR char_length(phrasebook_language_code) BETWEEN 2 AND 10),
  phrasebook_hint TEXT NOT NULL DEFAULT '',
  help_topic TEXT
    CHECK (help_topic IS NULL OR help_topic IN (
      'lost_passport', 'medical', 'lost_belongings', 'travel_disruption'
    )),
  help_guidance TEXT NOT NULL DEFAULT '',
  price_signal TEXT
    CHECK (price_signal IS NULL OR price_signal IN (
      'normal_reference', 'potentially_expensive', 'unusually_expensive',
      'insufficient_comparison_data'
    )),
  quoted_amount NUMERIC(14, 4) CHECK (quoted_amount IS NULL OR quoted_amount >= 0),
  quoted_currency TEXT REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  reference_line_number SMALLINT
    REFERENCES public.cost_demo_scenarios (scenario_number) ON DELETE RESTRICT,
  comparison_note TEXT NOT NULL DEFAULT '',
  data_reliability TEXT NOT NULL DEFAULT 'illustrative_demo'
    CHECK (data_reliability = 'illustrative_demo'),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_demo = TRUE),
  demo_label TEXT NOT NULL DEFAULT 'DEMO DATA' CHECK (demo_label = 'DEMO DATA'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (adults_count + children_count = travellers_total),
  CHECK ((quoted_amount IS NULL) = (quoted_currency IS NULL)),
  CHECK (
    price_signal IS NULL
    OR (
      price_signal = 'insufficient_comparison_data'
      AND quoted_amount IS NOT NULL
      AND reference_line_number IS NULL
    )
    OR (
      price_signal IN ('normal_reference', 'potentially_expensive', 'unusually_expensive')
      AND quoted_amount IS NOT NULL
      AND reference_line_number IS NOT NULL
    )
  ),
  CHECK (
    feature_tags <@ ARRAY[
      'cost', 'fair_price', 'help_desk', 'trip_planner', 'phrasebook'
    ]::TEXT[]
  )
);

CREATE INDEX IF NOT EXISTS idx_demo_travel_scenarios_number
  ON public.demo_travel_scenarios (scenario_number);

DROP TRIGGER IF EXISTS trg_demo_travel_scenarios_updated_at ON public.demo_travel_scenarios;
CREATE TRIGGER trg_demo_travel_scenarios_updated_at
  BEFORE UPDATE ON public.demo_travel_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

DROP TRIGGER IF EXISTS trg_demo_scenarios_lock_catalog_ins ON public.demo_travel_scenarios;
CREATE TRIGGER trg_demo_scenarios_lock_catalog_ins
  BEFORE INSERT ON public.demo_travel_scenarios
  FOR EACH STATEMENT EXECUTE FUNCTION public.lock_feature7_demo_price_catalog();

DROP TRIGGER IF EXISTS trg_demo_scenarios_lock_catalog_upd ON public.demo_travel_scenarios;
CREATE TRIGGER trg_demo_scenarios_lock_catalog_upd
  BEFORE UPDATE OF price_signal, quoted_amount, quoted_currency, reference_line_number
  ON public.demo_travel_scenarios
  FOR EACH STATEMENT EXECUTE FUNCTION public.lock_feature7_demo_price_catalog();

DROP TRIGGER IF EXISTS trg_demo_travel_scenarios_price_signal ON public.demo_travel_scenarios;
CREATE TRIGGER trg_demo_travel_scenarios_price_signal
  BEFORE INSERT OR UPDATE OF price_signal, quoted_amount, quoted_currency, reference_line_number
  ON public.demo_travel_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_demo_price_signal();

-- 4. demo_scenario_cost_links
CREATE TABLE IF NOT EXISTS public.demo_scenario_cost_links (
  scenario_key TEXT NOT NULL
    REFERENCES public.demo_travel_scenarios (scenario_key) ON DELETE CASCADE,
  line_number SMALLINT NOT NULL
    REFERENCES public.cost_demo_scenarios (scenario_number) ON DELETE CASCADE,
  link_role TEXT NOT NULL CHECK (link_role IN ('included_cost', 'price_reference', 'context')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (scenario_key, line_number)
);

CREATE INDEX IF NOT EXISTS idx_demo_scenario_cost_links_line
  ON public.demo_scenario_cost_links (line_number);

-- 5. travel_trips
CREATE TABLE IF NOT EXISTS public.travel_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  trip_name TEXT NOT NULL CHECK (char_length(trim(trip_name)) BETWEEN 2 AND 120),
  origin_city TEXT NOT NULL DEFAULT '',
  destination_country TEXT NOT NULL CHECK (char_length(trim(destination_country)) >= 2),
  destination_city TEXT NOT NULL DEFAULT '',
  departure_date DATE NOT NULL,
  return_date DATE NOT NULL,
  travellers_total INTEGER NOT NULL DEFAULT 1 CHECK (travellers_total >= 1 AND travellers_total <= 100),
  adults_count INTEGER NOT NULL DEFAULT 1 CHECK (adults_count >= 1 AND adults_count <= 100),
  children_count INTEGER NOT NULL DEFAULT 0 CHECK (children_count >= 0 AND children_count <= 100),
  primary_currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  target_budget NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (target_budget >= 0),
  travel_style TEXT NOT NULL DEFAULT 'standard'
    CHECK (travel_style IN ('budget', 'standard', 'premium', 'luxury')),
  cached_grand_total NUMERIC(14, 4)
    CHECK (cached_grand_total IS NULL OR cached_grand_total >= 0),
  totals_computed_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (return_date >= departure_date),
  CHECK (adults_count + children_count = travellers_total),
  CHECK ((cached_grand_total IS NULL) = (totals_computed_at IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_travel_trips_user_id ON public.travel_trips (user_id);
CREATE INDEX IF NOT EXISTS idx_travel_trips_destination
  ON public.travel_trips (user_id, destination_country);
CREATE INDEX IF NOT EXISTS idx_travel_trips_dates
  ON public.travel_trips (user_id, departure_date DESC);

DROP TRIGGER IF EXISTS trg_travel_trips_updated_at ON public.travel_trips;
CREATE TRIGGER trg_travel_trips_updated_at
  BEFORE UPDATE ON public.travel_trips
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

-- 6. trip_travellers
CREATE TABLE IF NOT EXISTS public.trip_travellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(trim(label)) BETWEEN 1 AND 80),
  traveller_type TEXT NOT NULL DEFAULT 'adult' CHECK (traveller_type IN ('adult', 'child')),
  age_group TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_travellers_trip_id ON public.trip_travellers (trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_travellers_user_id ON public.trip_travellers (user_id);

DROP TRIGGER IF EXISTS trg_trip_travellers_updated_at ON public.trip_travellers;
CREATE TRIGGER trg_trip_travellers_updated_at
  BEFORE UPDATE ON public.trip_travellers
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

-- 7. trip_budget_settings
CREATE TABLE IF NOT EXISTS public.trip_budget_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL UNIQUE REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  base_currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  target_currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  exchange_rate NUMERIC(18, 8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  rate_source TEXT NOT NULL DEFAULT 'seeded_demo'
    CHECK (rate_source IN ('seeded_demo', 'manual', 'admin_maintained')),
  conversion_fee_pct NUMERIC(5, 2) NOT NULL DEFAULT 1.50
    CHECK (conversion_fee_pct >= 0 AND conversion_fee_pct <= 100),
  currency_spread_pct NUMERIC(5, 2) NOT NULL DEFAULT 2.00
    CHECK (currency_spread_pct >= 0 AND currency_spread_pct <= 100),
  contingency_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.00
    CHECK (contingency_pct >= 0 AND contingency_pct <= 100),
  warn_threshold_75 BOOLEAN NOT NULL DEFAULT TRUE,
  warn_threshold_90 BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_budget_settings_user_id
  ON public.trip_budget_settings (user_id);

DROP TRIGGER IF EXISTS trg_trip_budget_settings_updated_at ON public.trip_budget_settings;
CREATE TRIGGER trg_trip_budget_settings_updated_at
  BEFORE UPDATE ON public.trip_budget_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

-- 8. trip_transport
CREATE TABLE IF NOT EXISTS public.trip_transport (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  transport_mode TEXT NOT NULL CHECK (
    transport_mode IN (
      'flight', 'train', 'bus', 'taxi', 'rental', 'public_transport', 'airport_transfer'
    )
  ),
  provider TEXT NOT NULL CHECK (char_length(trim(provider)) >= 1),
  origin TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  base_price NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (base_price >= 0),
  taxes NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (taxes >= 0),
  additional_charges NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (additional_charges >= 0),
  passengers INTEGER NOT NULL DEFAULT 1 CHECK (passengers >= 1 AND passengers <= 100),
  pricing_scope TEXT NOT NULL DEFAULT 'per_person' CHECK (pricing_scope IN ('per_person', 'group')),
  actual_amount NUMERIC(14, 4) CHECK (actual_amount IS NULL OR actual_amount >= 0),
  currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  is_estimate BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_transport_trip_id ON public.trip_transport (trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_transport_user_id ON public.trip_transport (user_id);

DROP TRIGGER IF EXISTS trg_trip_transport_updated_at ON public.trip_transport;
CREATE TRIGGER trg_trip_transport_updated_at
  BEFORE UPDATE ON public.trip_transport
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

-- 9. trip_accommodations
CREATE TABLE IF NOT EXISTS public.trip_accommodations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  property_name TEXT NOT NULL CHECK (char_length(trim(property_name)) >= 1),
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  rooms INTEGER NOT NULL DEFAULT 1 CHECK (rooms >= 1 AND rooms <= 50),
  price_per_night NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (price_per_night >= 0),
  cleaning_fee NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (cleaning_fee >= 0),
  taxes NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (taxes >= 0),
  service_charges NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (service_charges >= 0),
  actual_amount NUMERIC(14, 4) CHECK (actual_amount IS NULL OR actual_amount >= 0),
  currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  is_estimate BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (check_out_date > check_in_date)
);

CREATE INDEX IF NOT EXISTS idx_trip_accommodations_trip_id ON public.trip_accommodations (trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_accommodations_user_id ON public.trip_accommodations (user_id);

DROP TRIGGER IF EXISTS trg_trip_accommodations_updated_at ON public.trip_accommodations;
CREATE TRIGGER trg_trip_accommodations_updated_at
  BEFORE UPDATE ON public.trip_accommodations
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

DROP TRIGGER IF EXISTS trg_trip_accommodations_stay_window ON public.trip_accommodations;
CREATE TRIGGER trg_trip_accommodations_stay_window
  BEFORE INSERT OR UPDATE OF check_in_date, check_out_date, trip_id
  ON public.trip_accommodations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_stay_window();

-- 10. trip_expenses
CREATE TABLE IF NOT EXISTS public.trip_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (
    section IN ('food', 'activities', 'hidden', 'insurance', 'contingency', 'other')
  ),
  category TEXT NOT NULL CHECK (char_length(trim(category)) >= 2),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
  expense_date DATE,
  unit_amount NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (unit_amount >= 0),
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  charge_type TEXT NOT NULL DEFAULT 'fixed' CHECK (charge_type IN ('fixed', 'percentage')),
  billing_cycle TEXT NOT NULL DEFAULT 'one_time' CHECK (billing_cycle IN ('one_time', 'per_day')),
  pricing_scope TEXT NOT NULL DEFAULT 'group' CHECK (pricing_scope IN ('per_person', 'group')),
  taxes NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (taxes >= 0),
  fees NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (fees >= 0),
  actual_amount NUMERIC(14, 4) CHECK (actual_amount IS NULL OR actual_amount >= 0),
  currency TEXT NOT NULL REFERENCES public.currency_rates (code) ON DELETE RESTRICT,
  is_estimate BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    charge_type <> 'percentage'
    OR (unit_amount >= 0 AND unit_amount <= 100)
  )
);

CREATE INDEX IF NOT EXISTS idx_trip_expenses_trip_id ON public.trip_expenses (trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_expenses_user_id ON public.trip_expenses (user_id);
CREATE INDEX IF NOT EXISTS idx_trip_expenses_section ON public.trip_expenses (trip_id, section);
CREATE INDEX IF NOT EXISTS idx_trip_expenses_date ON public.trip_expenses (trip_id, expense_date);

DROP TRIGGER IF EXISTS trg_trip_expenses_updated_at ON public.trip_expenses;
CREATE TRIGGER trg_trip_expenses_updated_at
  BEFORE UPDATE ON public.trip_expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

DROP TRIGGER IF EXISTS trg_trip_expenses_date_in_trip ON public.trip_expenses;
CREATE TRIGGER trg_trip_expenses_date_in_trip
  BEFORE INSERT OR UPDATE OF expense_date, trip_id ON public.trip_expenses
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_expense_date();

DROP TRIGGER IF EXISTS trg_travel_trips_date_window ON public.travel_trips;
CREATE TRIGGER trg_travel_trips_date_window
  BEFORE UPDATE OF departure_date, return_date ON public.travel_trips
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature7_trip_date_window();

ALTER TABLE public.currency_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_demo_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_travel_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_scenario_cost_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_travellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_budget_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_transport ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_accommodations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read currency rates" ON public.currency_rates;
CREATE POLICY "Public read currency rates"
  ON public.currency_rates FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Public read cost demo scenarios" ON public.cost_demo_scenarios;
CREATE POLICY "Public read cost demo scenarios"
  ON public.cost_demo_scenarios FOR SELECT TO anon, authenticated USING (is_demo = TRUE);

DROP POLICY IF EXISTS "Public read demo travel scenarios" ON public.demo_travel_scenarios;
CREATE POLICY "Public read demo travel scenarios"
  ON public.demo_travel_scenarios FOR SELECT TO anon, authenticated USING (is_demo = TRUE);

DROP POLICY IF EXISTS "Public read demo scenario cost links" ON public.demo_scenario_cost_links;
CREATE POLICY "Public read demo scenario cost links"
  ON public.demo_scenario_cost_links FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.demo_travel_scenarios AS s
      WHERE s.scenario_key = demo_scenario_cost_links.scenario_key
        AND s.is_demo = TRUE
    )
  );

DROP POLICY IF EXISTS "Users select own travel trips" ON public.travel_trips;
CREATE POLICY "Users select own travel trips"
  ON public.travel_trips FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own travel trips" ON public.travel_trips;
CREATE POLICY "Users insert own travel trips"
  ON public.travel_trips FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users update own travel trips" ON public.travel_trips;
CREATE POLICY "Users update own travel trips"
  ON public.travel_trips FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users delete own travel trips" ON public.travel_trips;
CREATE POLICY "Users delete own travel trips"
  ON public.travel_trips FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users select own trip travellers" ON public.trip_travellers;
CREATE POLICY "Users select own trip travellers"
  ON public.trip_travellers FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users insert own trip travellers" ON public.trip_travellers;
CREATE POLICY "Users insert own trip travellers"
  ON public.trip_travellers FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users update own trip travellers" ON public.trip_travellers;
CREATE POLICY "Users update own trip travellers"
  ON public.trip_travellers FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()))
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own trip travellers" ON public.trip_travellers;
CREATE POLICY "Users delete own trip travellers"
  ON public.trip_travellers FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users select own trip budget settings" ON public.trip_budget_settings;
CREATE POLICY "Users select own trip budget settings"
  ON public.trip_budget_settings FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users insert own trip budget settings" ON public.trip_budget_settings;
CREATE POLICY "Users insert own trip budget settings"
  ON public.trip_budget_settings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users update own trip budget settings" ON public.trip_budget_settings;
CREATE POLICY "Users update own trip budget settings"
  ON public.trip_budget_settings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()))
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own trip budget settings" ON public.trip_budget_settings;
CREATE POLICY "Users delete own trip budget settings"
  ON public.trip_budget_settings FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users select own trip transport" ON public.trip_transport;
CREATE POLICY "Users select own trip transport"
  ON public.trip_transport FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users insert own trip transport" ON public.trip_transport;
CREATE POLICY "Users insert own trip transport"
  ON public.trip_transport FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users update own trip transport" ON public.trip_transport;
CREATE POLICY "Users update own trip transport"
  ON public.trip_transport FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()))
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own trip transport" ON public.trip_transport;
CREATE POLICY "Users delete own trip transport"
  ON public.trip_transport FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users select own trip accommodations" ON public.trip_accommodations;
CREATE POLICY "Users select own trip accommodations"
  ON public.trip_accommodations FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users insert own trip accommodations" ON public.trip_accommodations;
CREATE POLICY "Users insert own trip accommodations"
  ON public.trip_accommodations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users update own trip accommodations" ON public.trip_accommodations;
CREATE POLICY "Users update own trip accommodations"
  ON public.trip_accommodations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()))
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own trip accommodations" ON public.trip_accommodations;
CREATE POLICY "Users delete own trip accommodations"
  ON public.trip_accommodations FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users select own trip expenses" ON public.trip_expenses;
CREATE POLICY "Users select own trip expenses"
  ON public.trip_expenses FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users insert own trip expenses" ON public.trip_expenses;
CREATE POLICY "Users insert own trip expenses"
  ON public.trip_expenses FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users update own trip expenses" ON public.trip_expenses;
CREATE POLICY "Users update own trip expenses"
  ON public.trip_expenses FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()))
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own trip expenses" ON public.trip_expenses;
CREATE POLICY "Users delete own trip expenses"
  ON public.trip_expenses FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid()));

REVOKE ALL ON FUNCTION public.set_feature7_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.lock_feature7_trip(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.lock_feature7_trip_pair(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_expense_date() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_stay_window() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_trip_date_window() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.feature7_demo_price_signal(numeric, text, numeric, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_demo_price_signal() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.lock_feature7_demo_price_catalog() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_reference_price_consistency() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_feature7_rate_consistency() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.set_feature7_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.lock_feature7_trip(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lock_feature7_trip_pair(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_feature7_expense_date() TO authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_feature7_stay_window() TO authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_feature7_trip_date_window() TO authenticated;

REVOKE ALL ON public.currency_rates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.cost_demo_scenarios FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.demo_travel_scenarios FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.demo_scenario_cost_links FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.travel_trips FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_travellers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_budget_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_transport FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_accommodations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_expenses FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.currency_rates TO anon, authenticated;
GRANT SELECT ON public.cost_demo_scenarios TO anon, authenticated;
GRANT SELECT ON public.demo_travel_scenarios TO anon, authenticated;
GRANT SELECT ON public.demo_scenario_cost_links TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.travel_trips,
  public.trip_travellers,
  public.trip_budget_settings,
  public.trip_transport,
  public.trip_accommodations,
  public.trip_expenses
TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.demo_travel_scenarios FROM service_role';
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.demo_scenario_cost_links FROM service_role';
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.cost_demo_scenarios FROM service_role';
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.currency_rates FROM service_role';
    EXECUTE 'GRANT SELECT ON public.demo_travel_scenarios, public.demo_scenario_cost_links, public.cost_demo_scenarios, public.currency_rates TO service_role';
    EXECUTE 'GRANT UPDATE (unit_amount, currency) ON public.cost_demo_scenarios TO service_role';
    EXECUTE 'GRANT UPDATE (rate_to_usd) ON public.currency_rates TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.lock_feature7_demo_price_catalog() TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.enforce_feature7_reference_price_consistency() TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.enforce_feature7_rate_consistency() TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.feature7_demo_price_signal(numeric, text, numeric, text) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.enforce_feature7_demo_price_signal() TO service_role';
  END IF;
END $$;
