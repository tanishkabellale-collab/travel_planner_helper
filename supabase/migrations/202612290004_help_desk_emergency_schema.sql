-- ============================================================================
-- Feature 20: Travel Help Desk & Emergency Assistance (Additive Migration)
--
-- Scope:
--   - public.emergency_contacts   (verified/published official contacts directory)
--   - public.travel_incidents     (private user-owned incident logs & status)
--   - public.travel_documents     (private document metadata; files in Storage)
--   - Private Supabase Storage bucket `travel-documents` & strict RLS policies
--
-- Preservation & Safety Guarantees:
--   - Does NOT invent or seed fabricated emergency phone numbers.
--   - Does NOT modify Feature 7, 8, 9, or 10 tables or migrations.
--   - Reuses public.travel_trips (optional ON DELETE SET NULL FK).
--   - Do NOT execute automatically against a live Supabase project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_feature20_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. emergency_contacts (read-only public for published & verified entries only)
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL DEFAULT 'National',
  category TEXT NOT NULL CHECK (
    category IN (
      'police', 'ambulance', 'fire', 'tourist_police',
      'embassy_consular', 'womens_safety', 'government_assistance'
    )
  ),
  contact_name TEXT NOT NULL CHECK (char_length(trim(contact_name)) >= 2),
  phone_number TEXT NULL,
  source_classification TEXT NOT NULL DEFAULT 'unverified' CHECK (
    source_classification IN ('official_verified', 'government_portal', 'unverified', 'demo')
  ),
  source_name TEXT NOT NULL CHECK (char_length(trim(source_name)) >= 2),
  source_url TEXT NULL CHECK (source_url IS NULL OR source_url ~ '^https?://'),
  notes TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  last_verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_ec_verified_requires_source
    CHECK (is_verified = FALSE OR (source_url IS NOT NULL AND last_verified_at IS NOT NULL)),
  CONSTRAINT uq_ec_country_cat_name UNIQUE (country, city, category, contact_name)
);

CREATE INDEX IF NOT EXISTS idx_ec_country_category
  ON public.emergency_contacts (country, category)
  WHERE is_published = TRUE;

DROP TRIGGER IF EXISTS trg_ec_updated_at ON public.emergency_contacts;
CREATE TRIGGER trg_ec_updated_at
  BEFORE UPDATE ON public.emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_feature20_updated_at();

-- 2. travel_incidents (strictly private, owner-scoped)
CREATE TABLE IF NOT EXISTS public.travel_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  trip_id UUID NULL REFERENCES public.travel_trips (id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'lost_passport', 'theft_robbery', 'medical_emergency', 'accident',
      'tourist_scam', 'accommodation_issue', 'transport_issue',
      'harassment_safety', 'lost_belongings', 'other'
    )
  ),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 4000),
  country TEXT NOT NULL CHECK (char_length(trim(country)) >= 2),
  city TEXT NOT NULL DEFAULT '',
  incident_date DATE NOT NULL CHECK (incident_date <= CURRENT_DATE),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  preferred_contact_method TEXT NOT NULL DEFAULT 'email' CHECK (
    preferred_contact_method IN ('email', 'phone', 'in_app_note')
  ),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'under_review', 'awaiting_information', 'escalated', 'resolved', 'closed')
  ),
  additional_updates TEXT NOT NULL DEFAULT '' CHECK (char_length(additional_updates) <= 4000),
  attachment_document_id UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_travel_incidents_user_created
  ON public.travel_incidents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_travel_incidents_trip
  ON public.travel_incidents (trip_id)
  WHERE trip_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_travel_incidents_updated_at ON public.travel_incidents;
CREATE TRIGGER trg_travel_incidents_updated_at
  BEFORE UPDATE ON public.travel_incidents
  FOR EACH ROW EXECUTE FUNCTION public.set_feature20_updated_at();

-- Prevent ordinary users from setting trusted review/escalation statuses directly
CREATE OR REPLACE FUNCTION public.enforce_incident_ownership_and_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      NEW.user_id := auth.uid();
      NEW.status := 'submitted';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Cannot change incident ownership';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status
         AND NEW.status NOT IN ('closed', 'awaiting_information') THEN
        RAISE EXCEPTION 'Authenticated users cannot manually set status to %', NEW.status;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_travel_incidents_guard ON public.travel_incidents;
CREATE TRIGGER trg_travel_incidents_guard
  BEFORE INSERT OR UPDATE ON public.travel_incidents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_incident_ownership_and_status();

-- 3. travel_documents (metadata only; binary objects live in private Storage bucket)
CREATE TABLE IF NOT EXISTS public.travel_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  trip_id UUID NULL REFERENCES public.travel_trips (id) ON DELETE SET NULL,
  document_name TEXT NOT NULL CHECK (char_length(trim(document_name)) BETWEEN 2 AND 160),
  category TEXT NOT NULL CHECK (
    category IN (
      'passport', 'visa', 'flight_tickets', 'hotel_bookings',
      'travel_insurance', 'identity_documents', 'emergency_documents', 'other'
    )
  ),
  storage_bucket TEXT NOT NULL DEFAULT 'travel-documents' CHECK (storage_bucket = 'travel-documents'),
  storage_path TEXT NOT NULL UNIQUE CHECK (char_length(trim(storage_path)) >= 5),
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_travel_documents_user_created
  ON public.travel_documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_travel_documents_trip
  ON public.travel_documents (trip_id)
  WHERE trip_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_travel_documents_updated_at ON public.travel_documents;
CREATE TRIGGER trg_travel_documents_updated_at
  BEFORE UPDATE ON public.travel_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_feature20_updated_at();

-- Add optional FK from incidents -> documents safely after both tables exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_travel_incidents_attachment_doc'
  ) THEN
    ALTER TABLE public.travel_incidents
      ADD CONSTRAINT fk_travel_incidents_attachment_doc
      FOREIGN KEY (attachment_document_id)
      REFERENCES public.travel_documents (id)
      ON DELETE SET NULL;
  END IF;
END $$;

-- 4. Row Level Security
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published emergency contacts" ON public.emergency_contacts;
CREATE POLICY "Public read published emergency contacts"
  ON public.emergency_contacts FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Users select own travel incidents" ON public.travel_incidents;
CREATE POLICY "Users select own travel incidents"
  ON public.travel_incidents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own travel incidents" ON public.travel_incidents;
CREATE POLICY "Users insert own travel incidents"
  ON public.travel_incidents FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'submitted'
    AND (
      trip_id IS NULL
      OR EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users update own travel incidents" ON public.travel_incidents;
CREATE POLICY "Users update own travel incidents"
  ON public.travel_incidents FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users select own travel documents" ON public.travel_documents;
CREATE POLICY "Users select own travel documents"
  ON public.travel_documents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own travel documents" ON public.travel_documents;
CREATE POLICY "Users insert own travel documents"
  ON public.travel_documents FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND storage_path LIKE (auth.uid()::text || '/%')
    AND (
      trip_id IS NULL
      OR EXISTS (SELECT 1 FROM public.travel_trips AS t WHERE t.id = trip_id AND t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users delete own travel documents" ON public.travel_documents;
CREATE POLICY "Users delete own travel documents"
  ON public.travel_documents FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Least-Privilege Grants
REVOKE ALL ON public.emergency_contacts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.travel_incidents FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.travel_documents FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.emergency_contacts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.travel_incidents TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.travel_documents TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_contacts TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.travel_incidents TO service_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.travel_documents TO service_role';
  END IF;
END $$;

-- 6. Private Supabase Storage Bucket: travel-documents
-- Review before executing in Supabase SQL Editor.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'travel-documents',
  'travel-documents',
  FALSE,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Users upload own travel documents object" ON storage.objects;
CREATE POLICY "Users upload own travel documents object"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'travel-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users read own travel documents object" ON storage.objects;
CREATE POLICY "Users read own travel documents object"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'travel-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own travel documents object" ON storage.objects;
CREATE POLICY "Users delete own travel documents object"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'travel-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
