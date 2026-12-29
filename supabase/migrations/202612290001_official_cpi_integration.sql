-- ============================================================================
-- Feature 7: Official MoSPI e-Sankhyiki CPI Integration (Additive Migration)
--
-- Scope:
--   - Adds public.official_cpi_indices for official retail inflation/index context
--   - Adds public.official_data_sync_runs for sync audit history & status
--
-- Preservation Guarantees:
--   - Does NOT modify public.currency_rates or any existing Feature 7 tables
--   - Does NOT modify any Feature 9 (Smart Travel Phrasebook) tables
--   - Does NOT insert mock/synthetic "official" records
--   - Safe to review before execution; do not apply without explicit approval
-- ============================================================================

-- 1. Official Data Sync Audit Log
CREATE TABLE IF NOT EXISTS public.official_data_sync_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key TEXT NOT NULL CHECK (char_length(trim(source_key)) >= 3),
  status TEXT NOT NULL CHECK (status IN ('running', 'succeeded', 'partial', 'failed')),
  records_fetched INTEGER NOT NULL DEFAULT 0 CHECK (records_fetched >= 0),
  records_upserted INTEGER NOT NULL DEFAULT 0 CHECK (records_upserted >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ NULL,
  error_message TEXT NULL,
  source_url TEXT NOT NULL CHECK (char_length(trim(source_url)) >= 8),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_official_sync_finished_after_start
    CHECK (finished_at IS NULL OR finished_at >= started_at)
);

CREATE INDEX IF NOT EXISTS idx_official_data_sync_runs_source_started
  ON public.official_data_sync_runs (source_key, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_official_data_sync_runs_status
  ON public.official_data_sync_runs (status, started_at DESC);

-- 2. Official MoSPI Consumer Price Index (CPI) Reference Table
CREATE TABLE IF NOT EXISTS public.official_cpi_indices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series TEXT NOT NULL CHECK (char_length(trim(series)) >= 2),
  base_year TEXT NOT NULL CHECK (base_year ~ '^[0-9]{4}(=100)?$'),
  year SMALLINT NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  month SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
  state_code TEXT NOT NULL DEFAULT 'ALL',
  state_name TEXT NOT NULL CHECK (char_length(trim(state_name)) >= 2),
  sector TEXT NOT NULL CHECK (char_length(trim(sector)) >= 2),
  group_code TEXT NOT NULL DEFAULT 'GENERAL',
  subgroup_code TEXT NOT NULL DEFAULT '',
  index_value NUMERIC(12, 4) NOT NULL CHECK (index_value > 0),
  inflation_pct NUMERIC(8, 4) NULL,
  source_status TEXT NULL,
  source_name TEXT NOT NULL DEFAULT 'MoSPI / NSO (e-Sankhyiki)',
  source_url TEXT NOT NULL DEFAULT 'https://esankhyiki.mospi.gov.in/',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_official_cpi_series_period_region_group
    UNIQUE (series, base_year, year, month, state_code, sector, group_code, subgroup_code)
);

CREATE INDEX IF NOT EXISTS idx_official_cpi_period
  ON public.official_cpi_indices (base_year, year DESC, month DESC);

CREATE INDEX IF NOT EXISTS idx_official_cpi_region_sector
  ON public.official_cpi_indices (state_name, sector, base_year);

CREATE INDEX IF NOT EXISTS idx_official_cpi_group
  ON public.official_cpi_indices (group_code, subgroup_code);

DROP TRIGGER IF EXISTS trg_official_cpi_indices_updated_at ON public.official_cpi_indices;
CREATE TRIGGER trg_official_cpi_indices_updated_at
  BEFORE UPDATE ON public.official_cpi_indices
  FOR EACH ROW EXECUTE FUNCTION public.set_feature7_updated_at();

-- 3. Row Level Security (Public Read-Only, Trusted Server-Side Writes Only)
ALTER TABLE public.official_data_sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_cpi_indices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read official data sync runs" ON public.official_data_sync_runs;
CREATE POLICY "Public read official data sync runs"
  ON public.official_data_sync_runs
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public read official CPI indices" ON public.official_cpi_indices;
CREATE POLICY "Public read official CPI indices"
  ON public.official_cpi_indices
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 4. Explicit Least-Privilege Grants
REVOKE ALL ON public.official_data_sync_runs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.official_cpi_indices FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.official_data_sync_runs TO anon, authenticated;
GRANT SELECT ON public.official_cpi_indices TO anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.official_data_sync_runs TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.official_cpi_indices TO service_role';
  END IF;
END $$;
