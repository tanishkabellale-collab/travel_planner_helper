-- ============================================================================
-- Feature 8: Fair Price Guide & Tourist Scam Alerts (Additive Migration)
--
-- Scope:
--   - fair_price_benchmarks     (public read of approved records; service_role writes)
--   - transport_fare_rules      (city/mode fare schedules; service_role writes)
--   - tourist_scam_guides       (searchable scam intelligence; service_role writes)
--   - community_price_reports   (user-submitted reports; strict RLS & anti-self-approval)
--
-- Preservation Guarantees:
--   - Reuses existing public.currency_rates (via optional FK) and public.set_feature7_updated_at()
--     or creates public.set_feature8_updated_at() safely so this migration is standalone.
--   - Does NOT modify Feature 7 or Feature 9 tables, data, or policies.
--   - Do NOT execute automatically against a live Supabase project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_feature8_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. fair_price_benchmarks
CREATE TABLE IF NOT EXISTS public.fair_price_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL CHECK (char_length(trim(city)) >= 2),
  category TEXT NOT NULL CHECK (
    category IN (
      'taxi_cab', 'auto_rickshaw', 'public_transport', 'food_beverages',
      'accommodation', 'tourist_attractions', 'local_shopping', 'guided_tours', 'other'
    )
  ),
  item_name TEXT NOT NULL CHECK (char_length(trim(item_name)) >= 2),
  unit TEXT NOT NULL CHECK (char_length(trim(unit)) >= 1),
  currency TEXT NOT NULL CHECK (char_length(currency) = 3 AND currency = upper(currency)),
  min_price NUMERIC(14, 4) NOT NULL CHECK (min_price >= 0),
  typical_price NUMERIC(14, 4) NOT NULL CHECK (typical_price >= 0),
  max_price NUMERIC(14, 4) NOT NULL CHECK (max_price >= 0),
  source_type TEXT NOT NULL DEFAULT 'curated' CHECK (
    source_type IN ('official', 'provider', 'curated', 'community', 'demo', 'user_estimate')
  ),
  source_name TEXT NOT NULL CHECK (char_length(trim(source_name)) >= 2),
  source_url TEXT NULL CHECK (source_url IS NULL OR source_url ~ '^https?://'),
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high', 'medium', 'low')),
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_fp_benchmark_range CHECK (min_price <= typical_price AND typical_price <= max_price),
  CONSTRAINT uq_fp_benchmark_key UNIQUE (country, city, category, item_name, unit, currency, source_type)
);

CREATE INDEX IF NOT EXISTS idx_fp_benchmarks_lookup
  ON public.fair_price_benchmarks (country, city, category)
  WHERE is_approved = TRUE;

CREATE INDEX IF NOT EXISTS idx_fp_benchmarks_updated
  ON public.fair_price_benchmarks (last_verified_at DESC)
  WHERE is_approved = TRUE;

DROP TRIGGER IF EXISTS trg_fp_benchmarks_updated_at ON public.fair_price_benchmarks;
CREATE TRIGGER trg_fp_benchmarks_updated_at
  BEFORE UPDATE ON public.fair_price_benchmarks
  FOR EACH ROW EXECUTE FUNCTION public.set_feature8_updated_at();

-- 2. transport_fare_rules
CREATE TABLE IF NOT EXISTS public.transport_fare_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL CHECK (char_length(trim(city)) >= 2),
  transport_type TEXT NOT NULL CHECK (
    transport_type IN ('taxi', 'auto_rickshaw', 'public_transport', 'airport_transfer', 'private_transfer')
  ),
  rule_label TEXT NOT NULL CHECK (char_length(trim(rule_label)) >= 2),
  currency TEXT NOT NULL CHECK (char_length(currency) = 3 AND currency = upper(currency)),
  base_fare NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (base_fare >= 0),
  base_distance_km NUMERIC(8, 2) NOT NULL DEFAULT 0 CHECK (base_distance_km >= 0),
  per_km_rate NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (per_km_rate >= 0),
  per_minute_rate NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (per_minute_rate >= 0),
  minimum_fare NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (minimum_fare >= 0),
  night_surcharge_pct NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (night_surcharge_pct >= 0 AND night_surcharge_pct <= 200),
  waiting_rate_per_min NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (waiting_rate_per_min >= 0),
  range_variance_pct NUMERIC(6, 2) NOT NULL DEFAULT 15 CHECK (range_variance_pct >= 0 AND range_variance_pct <= 100),
  source_type TEXT NOT NULL DEFAULT 'curated' CHECK (
    source_type IN ('official', 'provider', 'curated', 'community', 'demo', 'user_estimate')
  ),
  source_name TEXT NOT NULL CHECK (char_length(trim(source_name)) >= 2),
  source_url TEXT NULL CHECK (source_url IS NULL OR source_url ~ '^https?://'),
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  assumptions TEXT NOT NULL DEFAULT '',
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_fp_fare_rule_key UNIQUE (country, city, transport_type, rule_label)
);

CREATE INDEX IF NOT EXISTS idx_fp_fare_rules_lookup
  ON public.transport_fare_rules (country, city, transport_type)
  WHERE is_approved = TRUE;

DROP TRIGGER IF EXISTS trg_fp_fare_rules_updated_at ON public.transport_fare_rules;
CREATE TRIGGER trg_fp_fare_rules_updated_at
  BEFORE UPDATE ON public.transport_fare_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_feature8_updated_at();

-- 3. tourist_scam_guides
CREATE TABLE IF NOT EXISTS public.tourist_scam_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL DEFAULT 'All Cities',
  category TEXT NOT NULL CHECK (
    category IN (
      'taxi_overcharging', 'fake_guides', 'fake_tickets', 'restaurant_billing',
      'shopping_overpricing', 'fake_accommodation', 'currency_exchange', 'unofficial_transport', 'other'
    )
  ),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) >= 10),
  how_it_works TEXT NOT NULL CHECK (char_length(trim(how_it_works)) >= 10),
  warning_signs TEXT[] NOT NULL DEFAULT '{}'::text[],
  how_to_avoid TEXT[] NOT NULL DEFAULT '{}'::text[],
  what_to_do TEXT[] NOT NULL DEFAULT '{}'::text[],
  risk_level TEXT NOT NULL DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  verification_status TEXT NOT NULL DEFAULT 'general_awareness' CHECK (
    verification_status IN ('verified_report', 'general_awareness', 'community_unverified')
  ),
  source_name TEXT NOT NULL CHECK (char_length(trim(source_name)) >= 2),
  source_url TEXT NULL CHECK (source_url IS NULL OR source_url ~ '^https?://'),
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_fp_scam_title_loc UNIQUE (country, city, title)
);

CREATE INDEX IF NOT EXISTS idx_fp_scams_lookup
  ON public.tourist_scam_guides (country, city, category, risk_level)
  WHERE is_approved = TRUE;

DROP TRIGGER IF EXISTS trg_fp_scams_updated_at ON public.tourist_scam_guides;
CREATE TRIGGER trg_fp_scams_updated_at
  BEFORE UPDATE ON public.tourist_scam_guides
  FOR EACH ROW EXECUTE FUNCTION public.set_feature8_updated_at();

-- 4. community_price_reports (Never auto-approved; strict owner + anti-self-approval RLS)
CREATE TABLE IF NOT EXISTS public.community_price_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL CHECK (char_length(trim(city)) >= 2),
  category TEXT NOT NULL CHECK (
    category IN (
      'taxi_cab', 'auto_rickshaw', 'public_transport', 'food_beverages',
      'accommodation', 'tourist_attractions', 'local_shopping', 'guided_tours', 'other'
    )
  ),
  item_name TEXT NOT NULL CHECK (char_length(trim(item_name)) >= 2 AND char_length(trim(item_name)) <= 140),
  amount_paid NUMERIC(14, 4) NOT NULL CHECK (amount_paid > 0),
  currency TEXT NOT NULL CHECK (char_length(currency) = 3 AND currency = upper(currency)),
  observed_date DATE NOT NULL CHECK (observed_date <= CURRENT_DATE),
  location_note TEXT NOT NULL DEFAULT '' CHECK (char_length(location_note) <= 200),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  evidence_url TEXT NULL CHECK (evidence_url IS NULL OR evidence_url ~ '^https?://'),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'flagged')),
  moderation_status TEXT NOT NULL DEFAULT 'awaiting_review' CHECK (
    moderation_status IN ('awaiting_review', 'verified', 'rejected', 'needs_info', 'spam_flagged')
  ),
  moderation_note TEXT NULL,
  moderated_by UUID NULL,
  moderated_at TIMESTAMPTZ NULL,
  report_fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_fp_community_dedup UNIQUE (user_id, report_fingerprint)
);

CREATE INDEX IF NOT EXISTS idx_fp_community_user
  ON public.community_price_reports (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_fp_community_moderation
  ON public.community_price_reports (moderation_status, created_at DESC);

DROP TRIGGER IF EXISTS trg_fp_community_updated_at ON public.community_price_reports;
CREATE TRIGGER trg_fp_community_updated_at
  BEFORE UPDATE ON public.community_price_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_feature8_updated_at();

-- Prevent authenticated users from escalating their own report's status/moderation fields
CREATE OR REPLACE FUNCTION public.enforce_fp_report_moderation_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      NEW.status := 'pending';
      NEW.moderation_status := 'awaiting_review';
      NEW.moderated_by := NULL;
      NEW.moderated_at := NULL;
      NEW.moderation_note := NULL;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      IF NEW.status IS DISTINCT FROM OLD.status
         OR NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
         OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
         OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
        RAISE EXCEPTION 'Authenticated users cannot approve, verify, or moderate price reports';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fp_community_mod_guard ON public.community_price_reports;
CREATE TRIGGER trg_fp_community_mod_guard
  BEFORE INSERT OR UPDATE ON public.community_price_reports
  FOR EACH ROW EXECUTE FUNCTION public.enforce_fp_report_moderation_guard();

-- 5. Row Level Security
ALTER TABLE public.fair_price_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_fare_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tourist_scam_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_price_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read approved fair price benchmarks" ON public.fair_price_benchmarks;
CREATE POLICY "Public read approved fair price benchmarks"
  ON public.fair_price_benchmarks FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

DROP POLICY IF EXISTS "Public read approved transport fare rules" ON public.transport_fare_rules;
CREATE POLICY "Public read approved transport fare rules"
  ON public.transport_fare_rules FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

DROP POLICY IF EXISTS "Public read approved tourist scam guides" ON public.tourist_scam_guides;
CREATE POLICY "Public read approved tourist scam guides"
  ON public.tourist_scam_guides FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

DROP POLICY IF EXISTS "Users select own community price reports" ON public.community_price_reports;
CREATE POLICY "Users select own community price reports"
  ON public.community_price_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own pending community price reports" ON public.community_price_reports;
CREATE POLICY "Users insert own pending community price reports"
  ON public.community_price_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND moderation_status = 'awaiting_review'
    AND moderated_by IS NULL
    AND moderated_at IS NULL
  );

DROP POLICY IF EXISTS "Users update own pending community price reports" ON public.community_price_reports;
CREATE POLICY "Users update own pending community price reports"
  ON public.community_price_reports FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND moderation_status = 'awaiting_review'
    AND moderated_by IS NULL
    AND moderated_at IS NULL
  );

DROP POLICY IF EXISTS "Users delete own pending community price reports" ON public.community_price_reports;
CREATE POLICY "Users delete own pending community price reports"
  ON public.community_price_reports FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending');

-- 6. Least-Privilege Grants
REVOKE ALL ON public.fair_price_benchmarks FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.transport_fare_rules FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.tourist_scam_guides FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.community_price_reports FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.fair_price_benchmarks TO anon, authenticated;
GRANT SELECT ON public.transport_fare_rules TO anon, authenticated;
GRANT SELECT ON public.tourist_scam_guides TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_price_reports TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.fair_price_benchmarks TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.transport_fare_rules TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.tourist_scam_guides TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_price_reports TO service_role';
  END IF;
END $$;
