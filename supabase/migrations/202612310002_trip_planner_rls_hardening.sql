-- ============================================================================
-- Feature 10: Corrective RLS & Ownership Hardening (Additive Migration)
--
-- Purpose:
--   Corrective follow-up to 202612310001_trip_planner_collaboration_persistence.sql.
--   Does NOT modify the earlier migration file in place so deployed migration
--   history remains immutable.
--
-- Security Hardening Applied:
--   1. Enforce auth.uid() = user_id in BOTH USING and WITH CHECK for editors
--      on trip_bookings, trip_checklist_items, and trip_contingency (owners retain
--      management rights over their own trips).
--   2. Block ownership transfer (changing user_id) and cross-trip record moves
--      (changing trip_id) via BEFORE UPDATE trigger.
--   3. Guard trip_memberships against owner escalation or cross-trip/user tampering.
--   4. Restrict editor DELETE on trip_bookings and trip_checklist_items to own records.
--   5. Re-assert append-only trip_activity_history and least-privilege function grants.
--
-- Note: Do NOT deploy automatically against a live Supabase project.
-- ============================================================================

-- 1. Trigger guard: prevent transferring record ownership or moving across trips
CREATE OR REPLACE FUNCTION public.enforce_feature10_record_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      NEW.user_id := auth.uid();
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF current_user IN ('anon', 'authenticated') THEN
      IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Record ownership (user_id) cannot be transferred' USING ERRCODE = '42501';
      END IF;
      IF NEW.trip_id IS DISTINCT FROM OLD.trip_id THEN
        RAISE EXCEPTION 'Record trip_id cannot be reassigned' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_trip_bookings_ownership ON public.trip_bookings;
CREATE TRIGGER trg_trip_bookings_ownership
  BEFORE INSERT OR UPDATE ON public.trip_bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature10_record_ownership();

DROP TRIGGER IF EXISTS trg_trip_checklist_ownership ON public.trip_checklist_items;
CREATE TRIGGER trg_trip_checklist_ownership
  BEFORE INSERT OR UPDATE ON public.trip_checklist_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature10_record_ownership();

DROP TRIGGER IF EXISTS trg_trip_contingency_ownership ON public.trip_contingency;
CREATE TRIGGER trg_trip_contingency_ownership
  BEFORE INSERT OR UPDATE ON public.trip_contingency
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feature10_record_ownership();

-- 2. Trigger guard: prevent membership identity tampering or escalation to owner
CREATE OR REPLACE FUNCTION public.enforce_trip_membership_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.role = 'owner' THEN
        RAISE EXCEPTION 'Cannot assign owner role via trip_memberships' USING ERRCODE = '42501';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.trip_id IS DISTINCT FROM OLD.trip_id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Membership identity (trip_id, user_id) cannot be modified' USING ERRCODE = '42501';
      END IF;
      IF NEW.role = 'owner' THEN
        RAISE EXCEPTION 'Cannot escalate membership role to owner' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_trip_memberships_guard ON public.trip_memberships;
CREATE TRIGGER trg_trip_memberships_guard
  BEFORE INSERT OR UPDATE ON public.trip_memberships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_membership_guard();

-- 3. Corrected UPDATE & DELETE RLS policies: trip_bookings
DROP POLICY IF EXISTS "Editors update bookings" ON public.trip_bookings;
CREATE POLICY "Editors update bookings"
  ON public.trip_bookings FOR UPDATE TO authenticated
  USING (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  )
  WITH CHECK (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  );

DROP POLICY IF EXISTS "Editors delete bookings" ON public.trip_bookings;
CREATE POLICY "Editors delete bookings"
  ON public.trip_bookings FOR DELETE TO authenticated
  USING (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  );

-- 4. Corrected UPDATE & DELETE RLS policies: trip_checklist_items
DROP POLICY IF EXISTS "Editors update checklist" ON public.trip_checklist_items;
CREATE POLICY "Editors update checklist"
  ON public.trip_checklist_items FOR UPDATE TO authenticated
  USING (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  )
  WITH CHECK (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  );

DROP POLICY IF EXISTS "Editors delete checklist" ON public.trip_checklist_items;
CREATE POLICY "Editors delete checklist"
  ON public.trip_checklist_items FOR DELETE TO authenticated
  USING (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  );

-- 5. Corrected UPDATE RLS policy: trip_contingency
DROP POLICY IF EXISTS "Editors update contingency" ON public.trip_contingency;
CREATE POLICY "Editors update contingency"
  ON public.trip_contingency FOR UPDATE TO authenticated
  USING (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  )
  WITH CHECK (
    public.has_trip_role(trip_id, ARRAY['owner'])
    OR (auth.uid() = user_id AND public.has_trip_role(trip_id, ARRAY['editor']))
  );

-- 6. Re-assert invitation immutability guard (prevent email redirect & post-terminal status edits)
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
         OR NEW.email IS DISTINCT FROM OLD.email
         OR NEW.accepted_by IS DISTINCT FROM OLD.accepted_by
         OR NEW.accepted_at IS DISTINCT FROM OLD.accepted_at THEN
        RAISE EXCEPTION 'Protected invitation fields cannot be modified directly' USING ERRCODE = '42501';
      END IF;
      IF OLD.status IN ('accepted', 'revoked', 'expired') AND NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Cannot change status of a finalized invitation (% -> %)', OLD.status, NEW.status USING ERRCODE = '22023';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'revoked' THEN
        RAISE EXCEPTION 'Direct invitation status change to % is not permitted; use accept_trip_invitation()', NEW.status USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 7. Ensure pgcrypto digest() resolves on hosted Supabase (extensions schema)
ALTER FUNCTION public.accept_trip_invitation(text) SET search_path = public, extensions;

-- 8. Re-assert strict least-privilege function execution permissions
-- Explicitly revoke from PUBLIC, anon, AND authenticated because Supabase default
-- privileges may grant EXECUTE on public schema functions directly to anon/authenticated.
REVOKE ALL ON FUNCTION public.enforce_feature10_record_ownership() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_trip_membership_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_feature10_collab_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_trip_invitation_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_trip_role(uuid, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.accept_trip_invitation(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.has_trip_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_trip_invitation(text) TO authenticated;

-- 9. Re-assert append-only audit log permissions (no UPDATE/DELETE)
REVOKE UPDATE, DELETE ON public.trip_activity_history FROM PUBLIC, anon, authenticated;
