-- Additive migration for Dhruv's features (#2 trusted contacts backup + source staleness tracking)
-- Strict least-privilege RLS: users access only their own trusted contacts; anon has zero write access.

CREATE TABLE IF NOT EXISTS public.user_trusted_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  phone text NOT NULL CHECK (char_length(trim(phone)) BETWEEN 3 AND 24),
  relationship text DEFAULT '' CHECK (char_length(relationship) <= 40),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_trusted_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own trusted contacts" ON public.user_trusted_contacts;
CREATE POLICY "Users select own trusted contacts"
  ON public.user_trusted_contacts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own trusted contacts" ON public.user_trusted_contacts;
CREATE POLICY "Users insert own trusted contacts"
  ON public.user_trusted_contacts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own trusted contacts" ON public.user_trusted_contacts;
CREATE POLICY "Users update own trusted contacts"
  ON public.user_trusted_contacts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own trusted contacts" ON public.user_trusted_contacts;
CREATE POLICY "Users delete own trusted contacts"
  ON public.user_trusted_contacts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON public.user_trusted_contacts FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_trusted_contacts TO authenticated;

CREATE TABLE IF NOT EXISTS public.official_source_checks (
  source_id text PRIMARY KEY,
  feature_number smallint NOT NULL CHECK (feature_number BETWEEN 1 AND 20),
  url text NOT NULL CHECK (url ~ '^https://'),
  http_status integer,
  content_sha256 text,
  last_checked_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL CHECK (status IN ('ok', 'changed', 'unreachable', 'needs_review')),
  note text DEFAULT ''
);

ALTER TABLE public.official_source_checks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read official source checks" ON public.official_source_checks;
CREATE POLICY "Public read official source checks"
  ON public.official_source_checks FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE ALL ON public.official_source_checks FROM anon, authenticated;
GRANT SELECT ON public.official_source_checks TO anon, authenticated;
