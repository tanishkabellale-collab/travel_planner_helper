-- ============================================================================
-- Feature 20: Help Now / Emergency SOS Upgrade (Additive Migration)
--
-- Depends on: 202612290004_help_desk_emergency_schema.sql
--
-- Scope:
--   1. Adds idempotency key `client_request_id` + unique index to
--      `public.travel_incidents` to prevent duplicate case submissions during
--      offline-queue retries.
--   2. Adds `public.travel_incident_activity` (append-only case history audit
--      log with strict owner-scoped RLS).
--   3. Adds `public.user_emergency_contacts` (strictly private user-owned
--      personal emergency contacts with ownership trigger & RLS).
--   4. Seeds the 5 verified official Indian emergency numbers (112, 181, 1930,
--      1363, 139) idempotently into `public.emergency_contacts`.
--
-- Reversible rollback notes (run manually only if needed):
--   DROP TABLE IF EXISTS public.travel_incident_activity;
--   DROP TABLE IF EXISTS public.user_emergency_contacts;
--   DROP INDEX IF EXISTS idx_travel_incidents_user_client_req;
--   ALTER TABLE public.travel_incidents DROP COLUMN IF EXISTS client_request_id;
--
-- Note: Do NOT execute automatically against a live Supabase project.
-- ============================================================================

-- 1. Idempotency key on travel_incidents
ALTER TABLE public.travel_incidents
  ADD COLUMN IF NOT EXISTS client_request_id TEXT NULL
  CHECK (client_request_id IS NULL OR char_length(trim(client_request_id)) BETWEEN 8 AND 128);

CREATE UNIQUE INDEX IF NOT EXISTS idx_travel_incidents_user_client_req
  ON public.travel_incidents (user_id, client_request_id)
  WHERE client_request_id IS NOT NULL;

-- 2. Append-only case activity / history table
CREATE TABLE IF NOT EXISTS public.travel_incident_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.travel_incidents (id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created', 'note_added', 'status_changed', 'attachment_linked')),
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) BETWEEN 2 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_activity_incident_created
  ON public.travel_incident_activity (incident_id, created_at DESC);

ALTER TABLE public.travel_incident_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own incident activity" ON public.travel_incident_activity;
CREATE POLICY "Users select own incident activity"
  ON public.travel_incident_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.travel_incidents i
      WHERE i.id = incident_id AND i.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users append own incident activity" ON public.travel_incident_activity;
CREATE POLICY "Users append own incident activity"
  ON public.travel_incident_activity FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.travel_incidents i
      WHERE i.id = incident_id AND i.user_id = auth.uid()
    )
  );

-- 3. Private personal emergency contacts table
CREATE TABLE IF NOT EXISTS public.user_emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  relationship TEXT NOT NULL DEFAULT '' CHECK (char_length(relationship) <= 60),
  phone_number TEXT NOT NULL CHECK (char_length(trim(phone_number)) BETWEEN 3 AND 24),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 300),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_emergency_contacts_user
  ON public.user_emergency_contacts (user_id, is_primary DESC, name ASC);

DROP TRIGGER IF EXISTS trg_user_emergency_contacts_updated_at ON public.user_emergency_contacts;
CREATE TRIGGER trg_user_emergency_contacts_updated_at
  BEFORE UPDATE ON public.user_emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_feature20_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_user_emergency_contact_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.user_id := auth.uid();
    ELSIF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Cannot transfer emergency contact ownership' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_emergency_contacts_owner ON public.user_emergency_contacts;
CREATE TRIGGER trg_user_emergency_contacts_owner
  BEFORE INSERT OR UPDATE ON public.user_emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_emergency_contact_owner();

ALTER TABLE public.user_emergency_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own emergency contacts" ON public.user_emergency_contacts;
CREATE POLICY "Users select own emergency contacts"
  ON public.user_emergency_contacts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own emergency contacts" ON public.user_emergency_contacts;
CREATE POLICY "Users insert own emergency contacts"
  ON public.user_emergency_contacts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own emergency contacts" ON public.user_emergency_contacts;
CREATE POLICY "Users update own emergency contacts"
  ON public.user_emergency_contacts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own emergency contacts" ON public.user_emergency_contacts;
CREATE POLICY "Users delete own emergency contacts"
  ON public.user_emergency_contacts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. Least-privilege grants & function revokes
REVOKE ALL ON FUNCTION public.enforce_user_emergency_contact_owner() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.travel_incident_activity FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.travel_incident_activity TO authenticated;

REVOKE ALL ON public.user_emergency_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_emergency_contacts TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.travel_incident_activity TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_emergency_contacts TO service_role';
  END IF;
END $$;

-- 5. Idempotent seed of verified official Indian emergency numbers
--    Verified against official Government of India portals on 2027-01-02.
INSERT INTO public.emergency_contacts (
  country, city, category, contact_name, phone_number,
  source_classification, source_name, source_url, notes,
  is_verified, is_published, last_verified_at
)
VALUES
  (
    'India', 'National', 'police',
    'National Emergency Response Support System (ERSS)', '112',
    'official_verified', 'Ministry of Home Affairs (MHA) — ERSS', 'https://www.mha.gov.in/',
    'Pan-India unified emergency number integrating Police (100), Fire (101), Ambulance/Health (108), and Women & Children safety.',
    TRUE, TRUE, '2027-01-02T00:00:00Z'
  ),
  (
    'India', 'State-specific (excl. West Bengal)', 'womens_safety',
    'Women Helpline (WHL)', '181',
    'official_verified', 'Ministry of Women and Child Development (WCD)', 'https://www.wcd.gov.in/',
    '24x7 toll-free helpline operational in all States and Union Territories except West Bengal. Use 112 for immediate emergencies anywhere in India.',
    TRUE, TRUE, '2027-01-02T00:00:00Z'
  ),
  (
    'India', 'National', 'government_assistance',
    'National Cyber Crime Helpline', '1930',
    'official_verified', 'Indian Cyber Crime Coordination Centre (I4C) — cybercrime.gov.in', 'https://www.cybercrime.gov.in/',
    'National toll-free helpline for immediate reporting of online financial fraud and cybercrime.',
    TRUE, TRUE, '2027-01-02T00:00:00Z'
  ),
  (
    'India', 'National', 'tourist_police',
    'Tourist Helpline (Ministry of Tourism)', '1363',
    'official_verified', 'Ministry of Tourism, Government of India', 'https://tourism.gov.in/',
    '24x7 toll-free multi-lingual helpline (also 1800-11-1363) in 12 languages for tourist guidance and distress support.',
    TRUE, TRUE, '2027-01-02T00:00:00Z'
  ),
  (
    'India', 'National (Indian Railways)', 'government_assistance',
    'Indian Railways Helpline (RailMadad)', '139',
    'official_verified', 'Indian Railways — RailMadad', 'https://railmadad.indianrailways.gov.in/',
    '24x7 unified railway helpline (Press 1 for Security & Medical Assistance). Replaces legacy 182 helpline.',
    TRUE, TRUE, '2027-01-02T00:00:00Z'
  )
ON CONFLICT (country, city, category, contact_name) DO NOTHING;
