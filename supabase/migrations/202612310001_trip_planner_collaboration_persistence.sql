-- ============================================================================
-- Feature 10: Trip Collaboration & Extended Persistence (Additive Migration)
--
-- Strategy:
--   - Reuses existing public.travel_trips, public.trip_itinerary_days,
--     public.trip_itinerary_items, public.trip_travellers, and
--     public.trip_budget_settings (no duplicate trip/budget tables).
--   - Adds ONLY genuinely missing Feature #10 persistence tables:
--       public.trip_memberships      (owner / editor / viewer access)
--       public.trip_invitations      (pending / accepted / revoked / expired)
--       public.trip_shared_notes     (timestamped collaborative notes)
--       public.trip_bookings         (reservation organiser metadata)
--       public.trip_checklist_items  (packing / document / prep readiness)
--       public.trip_contingency      (1:1 backup stay/transport/emergency reserve)
--       public.trip_activity_history (append-only audit trail of edits)
--   - Adds atomic invitation acceptance RPC: public.accept_trip_invitation(text)
--
-- Preservation & Security Guarantees:
--   - Does NOT modify Feature #7, #8, #9, or #20 tables.
--   - Enforces ownership, identity, and role membership strictly in PostgreSQL RLS.
--   - Prevents membership policy recursion via SECURITY DEFINER helper with fixed search_path.
--   - Prevents role escalation, forged invited_by/user_id, and expired/reused invite replay.
--   - Does NOT send emails directly (requires external email service / Edge Function).
--   - Do NOT execute automatically against a live Supabase project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper: updated_at trigger function (safe standalone)
CREATE OR REPLACE FUNCTION public.set_feature10_collab_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Helper: check if current user is owner or has a permitted role on a trip.
-- SECURITY DEFINER with fixed search_path = public prevents infinite RLS recursion
-- when called from policies on public.trip_memberships itself.
CREATE OR REPLACE FUNCTION public.has_trip_role(p_trip_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND (
      EXISTS (
        SELECT 1 FROM public.travel_trips t
        WHERE t.id = p_trip_id AND t.user_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM public.trip_memberships m
        WHERE m.trip_id = p_trip_id
          AND m.user_id = auth.uid()
          AND m.role = ANY(p_roles)
      )
    );
$$;

-- 1. trip_memberships
CREATE TABLE IF NOT EXISTS public.trip_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_trip_membership UNIQUE (trip_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_trip_memberships_user
  ON public.trip_memberships (user_id, trip_id);

DROP TRIGGER IF EXISTS trg_trip_memberships_updated_at ON public.trip_memberships;
CREATE TRIGGER trg_trip_memberships_updated_at
  BEFORE UPDATE ON public.trip_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- 2. trip_invitations
CREATE TABLE IF NOT EXISTS public.trip_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  invited_by UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
  token_hash TEXT NOT NULL UNIQUE CHECK (char_length(token_hash) = 64),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_by UUID NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_trip_invitations_expiry CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_trip_invitations_trip ON public.trip_invitations (trip_id, status);
CREATE INDEX IF NOT EXISTS idx_trip_invitations_email ON public.trip_invitations (lower(email), status);

DROP TRIGGER IF EXISTS trg_trip_invitations_updated_at ON public.trip_invitations;
CREATE TRIGGER trg_trip_invitations_updated_at
  BEFORE UPDATE ON public.trip_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- Guard: prevent direct status spoofing or owner role escalation on invitations
CREATE OR REPLACE FUNCTION public.enforce_trip_invitation_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      NEW.invited_by := auth.uid();
      NEW.status := 'pending';
      NEW.accepted_by := NULL;
      NEW.accepted_at := NULL;
      NEW.email := lower(trim(NEW.email));
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      IF NEW.invited_by IS DISTINCT FROM OLD.invited_by
         OR NEW.token_hash IS DISTINCT FROM OLD.token_hash
         OR NEW.trip_id IS DISTINCT FROM OLD.trip_id
         OR NEW.role IS DISTINCT FROM OLD.role
         OR NEW.accepted_by IS DISTINCT FROM OLD.accepted_by
         OR NEW.accepted_at IS DISTINCT FROM OLD.accepted_at THEN
        RAISE EXCEPTION 'Protected invitation fields cannot be modified directly';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'revoked' THEN
        RAISE EXCEPTION 'Direct invitation status change to % is not permitted; use accept_trip_invitation()', NEW.status;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_trip_invitations_guard ON public.trip_invitations;
CREATE TRIGGER trg_trip_invitations_guard
  BEFORE INSERT OR UPDATE ON public.trip_invitations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_invitation_guard();

-- 3. trip_shared_notes
CREATE TABLE IF NOT EXISTS public.trip_shared_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  author_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_shared_notes_trip ON public.trip_shared_notes (trip_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_trip_shared_notes_updated_at ON public.trip_shared_notes;
CREATE TRIGGER trg_trip_shared_notes_updated_at
  BEFORE UPDATE ON public.trip_shared_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- 4. trip_bookings (organiser metadata only — never live reservations)
CREATE TABLE IF NOT EXISTS public.trip_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('flight', 'hotel', 'train', 'bus', 'restaurant', 'activity', 'other')),
  provider TEXT NOT NULL CHECK (char_length(trim(provider)) >= 1),
  confirmation_number TEXT NOT NULL DEFAULT '',
  booking_date DATE NULL,
  travel_date DATE NULL,
  amount NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency TEXT NOT NULL CHECK (char_length(currency) = 3 AND currency = upper(currency)),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('planned', 'pending', 'paid', 'refunded')),
  booking_status TEXT NOT NULL DEFAULT 'planned' CHECK (booking_status IN ('planned', 'pending', 'confirmed', 'cancelled', 'completed')),
  cancellation_deadline DATE NULL,
  booking_url TEXT NULL CHECK (booking_url IS NULL OR booking_url ~ '^https?://'),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_bookings_trip ON public.trip_bookings (trip_id, travel_date ASC NULLS LAST);

DROP TRIGGER IF EXISTS trg_trip_bookings_updated_at ON public.trip_bookings;
CREATE TRIGGER trg_trip_bookings_updated_at
  BEFORE UPDATE ON public.trip_bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- 5. trip_checklist_items
CREATE TABLE IF NOT EXISTS public.trip_checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
  category TEXT NOT NULL CHECK (category IN ('packing', 'document', 'booking', 'preparation')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  due_date DATE NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_checklist_trip ON public.trip_checklist_items (trip_id, completed);

DROP TRIGGER IF EXISTS trg_trip_checklist_updated_at ON public.trip_checklist_items;
CREATE TRIGGER trg_trip_checklist_updated_at
  BEFORE UPDATE ON public.trip_checklist_items
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- 6. trip_contingency (1:1 per trip)
CREATE TABLE IF NOT EXISTS public.trip_contingency (
  trip_id UUID PRIMARY KEY REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  backup_accommodation TEXT NOT NULL DEFAULT '',
  alternative_transport TEXT NOT NULL DEFAULT '',
  emergency_budget NUMERIC(14, 4) NOT NULL DEFAULT 0 CHECK (emergency_budget >= 0),
  backup_activities TEXT NOT NULL DEFAULT '',
  emergency_contacts_note TEXT NOT NULL DEFAULT '',
  local_instructions TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_trip_contingency_updated_at ON public.trip_contingency;
CREATE TRIGGER trg_trip_contingency_updated_at
  BEFORE UPDATE ON public.trip_contingency
  FOR EACH ROW EXECUTE FUNCTION public.set_feature10_collab_updated_at();

-- 7. trip_activity_history (append-only edit audit log)
CREATE TABLE IF NOT EXISTS public.trip_activity_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.travel_trips (id) ON DELETE CASCADE,
  actor_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted', 'reordered', 'invited', 'revoked', 'accepted')),
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_activity_history_trip
  ON public.trip_activity_history (trip_id, created_at DESC);

-- 8. Atomic invitation acceptance RPC
-- Validates caller auth, invitee email, expiry, revocation, and single-use status.
-- Uses FOR UPDATE row lock to prevent concurrent replay attacks.
CREATE OR REPLACE FUNCTION public.accept_trip_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_user_email text := lower(trim(COALESCE(auth.jwt() ->> 'email', '')));
  v_hash text;
  v_inv public.trip_invitations%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept an invitation' USING ERRCODE = '42501';
  END IF;

  IF p_token IS NULL OR char_length(trim(p_token)) < 16 THEN
    RAISE EXCEPTION 'Invalid invitation token' USING ERRCODE = '22023';
  END IF;

  IF v_user_email = '' THEN
    RAISE EXCEPTION 'Authenticated account email is required to verify invitation' USING ERRCODE = '42501';
  END IF;

  v_hash := encode(digest(trim(p_token), 'sha256'), 'hex');

  SELECT *
    INTO v_inv
  FROM public.trip_invitations
  WHERE token_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_inv.status = 'revoked' THEN
    RAISE EXCEPTION 'This invitation has been revoked' USING ERRCODE = '22023';
  END IF;

  IF v_inv.status = 'accepted' THEN
    RAISE EXCEPTION 'This invitation has already been used' USING ERRCODE = '22023';
  END IF;

  IF v_inv.status = 'expired' OR v_inv.expires_at <= NOW() THEN
    UPDATE public.trip_invitations
    SET status = 'expired'
    WHERE id = v_inv.id;
    RAISE EXCEPTION 'This invitation has expired' USING ERRCODE = '22023';
  END IF;

  IF lower(trim(v_inv.email)) <> v_user_email THEN
    RAISE EXCEPTION 'This invitation was issued to a different email address' USING ERRCODE = '42501';
  END IF;

  IF v_inv.role NOT IN ('editor', 'viewer') THEN
    RAISE EXCEPTION 'Invalid invitation role' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.trip_memberships (trip_id, user_id, role)
  VALUES (v_inv.trip_id, v_user_id, v_inv.role)
  ON CONFLICT (trip_id, user_id) DO NOTHING;

  UPDATE public.trip_invitations
  SET status = 'accepted',
      accepted_by = v_user_id,
      accepted_at = NOW()
  WHERE id = v_inv.id;

  INSERT INTO public.trip_activity_history (trip_id, actor_id, entity_type, entity_id, action, summary)
  VALUES (
    v_inv.trip_id,
    v_user_id,
    'trip_invitation',
    v_inv.id::text,
    'accepted',
    'Accepted trip invitation as ' || v_inv.role
  );

  RETURN jsonb_build_object(
    'trip_id', v_inv.trip_id,
    'role', v_inv.role,
    'status', 'accepted'
  );
END;
$$;

-- Enable RLS on all new tables
ALTER TABLE public.trip_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_shared_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_contingency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_activity_history ENABLE ROW LEVEL SECURITY;

-- Policies: trip_memberships (owners manage non-owner roles only; prevents role escalation)
DROP POLICY IF EXISTS "Members view trip memberships" ON public.trip_memberships;
CREATE POLICY "Members view trip memberships"
  ON public.trip_memberships FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Owners insert member roles" ON public.trip_memberships;
CREATE POLICY "Owners insert member roles"
  ON public.trip_memberships FOR INSERT TO authenticated
  WITH CHECK (
    public.has_trip_role(trip_id, ARRAY['owner'])
    AND role IN ('editor', 'viewer')
  );

DROP POLICY IF EXISTS "Owners update member roles" ON public.trip_memberships;
CREATE POLICY "Owners update member roles"
  ON public.trip_memberships FOR UPDATE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner']))
  WITH CHECK (
    public.has_trip_role(trip_id, ARRAY['owner'])
    AND role IN ('editor', 'viewer')
  );

DROP POLICY IF EXISTS "Owners delete memberships" ON public.trip_memberships;
CREATE POLICY "Owners delete memberships"
  ON public.trip_memberships FOR DELETE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner']));

-- Policies: trip_invitations
DROP POLICY IF EXISTS "Owners read trip invitations" ON public.trip_invitations;
CREATE POLICY "Owners read trip invitations"
  ON public.trip_invitations FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner']));

DROP POLICY IF EXISTS "Owners insert trip invitations" ON public.trip_invitations;
CREATE POLICY "Owners insert trip invitations"
  ON public.trip_invitations FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = invited_by
    AND status = 'pending'
    AND role IN ('editor', 'viewer')
    AND public.has_trip_role(trip_id, ARRAY['owner'])
  );

DROP POLICY IF EXISTS "Owners update trip invitations" ON public.trip_invitations;
CREATE POLICY "Owners update trip invitations"
  ON public.trip_invitations FOR UPDATE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner']))
  WITH CHECK (public.has_trip_role(trip_id, ARRAY['owner']));

DROP POLICY IF EXISTS "Owners delete trip invitations" ON public.trip_invitations;
CREATE POLICY "Owners delete trip invitations"
  ON public.trip_invitations FOR DELETE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner']));

-- Policies: trip_shared_notes
DROP POLICY IF EXISTS "Members read shared notes" ON public.trip_shared_notes;
CREATE POLICY "Members read shared notes"
  ON public.trip_shared_notes FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Editors insert shared notes" ON public.trip_shared_notes;
CREATE POLICY "Editors insert shared notes"
  ON public.trip_shared_notes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id AND public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Authors delete own shared notes" ON public.trip_shared_notes;
CREATE POLICY "Authors delete own shared notes"
  ON public.trip_shared_notes FOR DELETE TO authenticated
  USING (auth.uid() = author_id OR public.has_trip_role(trip_id, ARRAY['owner']));

-- Policies: trip_bookings (enforce auth.uid() = user_id on INSERT)
DROP POLICY IF EXISTS "Members read bookings" ON public.trip_bookings;
CREATE POLICY "Members read bookings"
  ON public.trip_bookings FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Editors insert bookings" ON public.trip_bookings;
CREATE POLICY "Editors insert bookings"
  ON public.trip_bookings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Editors update bookings" ON public.trip_bookings;
CREATE POLICY "Editors update bookings"
  ON public.trip_bookings FOR UPDATE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor']))
  WITH CHECK (public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Editors delete bookings" ON public.trip_bookings;
CREATE POLICY "Editors delete bookings"
  ON public.trip_bookings FOR DELETE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

-- Policies: trip_checklist_items (enforce auth.uid() = user_id on INSERT)
DROP POLICY IF EXISTS "Members read checklist" ON public.trip_checklist_items;
CREATE POLICY "Members read checklist"
  ON public.trip_checklist_items FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Editors insert checklist" ON public.trip_checklist_items;
CREATE POLICY "Editors insert checklist"
  ON public.trip_checklist_items FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Editors update checklist" ON public.trip_checklist_items;
CREATE POLICY "Editors update checklist"
  ON public.trip_checklist_items FOR UPDATE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor']))
  WITH CHECK (public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Editors delete checklist" ON public.trip_checklist_items;
CREATE POLICY "Editors delete checklist"
  ON public.trip_checklist_items FOR DELETE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

-- Policies: trip_contingency (enforce auth.uid() = user_id on INSERT)
DROP POLICY IF EXISTS "Members read contingency" ON public.trip_contingency;
CREATE POLICY "Members read contingency"
  ON public.trip_contingency FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Editors insert contingency" ON public.trip_contingency;
CREATE POLICY "Editors insert contingency"
  ON public.trip_contingency FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS "Editors update contingency" ON public.trip_contingency;
CREATE POLICY "Editors update contingency"
  ON public.trip_contingency FOR UPDATE TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor']))
  WITH CHECK (public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

-- Policies: trip_activity_history (append-only: SELECT and INSERT only)
DROP POLICY IF EXISTS "Members read activity history" ON public.trip_activity_history;
CREATE POLICY "Members read activity history"
  ON public.trip_activity_history FOR SELECT TO authenticated
  USING (public.has_trip_role(trip_id, ARRAY['owner', 'editor', 'viewer']));

DROP POLICY IF EXISTS "Editors append activity history" ON public.trip_activity_history;
CREATE POLICY "Editors append activity history"
  ON public.trip_activity_history FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = actor_id AND public.has_trip_role(trip_id, ARRAY['owner', 'editor']));

-- Restrict function execution strictly
REVOKE ALL ON FUNCTION public.set_feature10_collab_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_trip_invitation_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_trip_role(uuid, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_trip_invitation(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.has_trip_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_trip_invitation(text) TO authenticated;

-- Explicit revoke-before-grant least-privilege table permissions
REVOKE ALL ON public.trip_memberships FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_invitations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_shared_notes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_bookings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_checklist_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_contingency FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.trip_activity_history FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.trip_memberships,
  public.trip_invitations,
  public.trip_bookings,
  public.trip_checklist_items
TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.trip_shared_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.trip_contingency TO authenticated;
-- Append-only audit log: no UPDATE or DELETE granted
GRANT SELECT, INSERT ON public.trip_activity_history TO authenticated;
