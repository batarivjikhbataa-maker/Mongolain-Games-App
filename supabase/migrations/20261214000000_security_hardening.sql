-- LOREVERSE Phase 2 Forward-Only Security Hardening Migration
-- Preserves all existing user data (idempotent DDL/policy/trigger updates only; zero drops/truncates).
-- Ensures 6-role RBAC helper functions take precedence over earlier migration definitions and
-- enforces column-level UPDATE guards + target existence checks across marketplace and profiles.

-- 1. Authoritative 6-tier RBAC helper functions (fixes alphabetical ordering conflict with 20261213_marketplace_system.sql)
CREATE OR REPLACE FUNCTION public.get_my_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()),
    CASE WHEN auth.uid() IS NOT NULL THEN 'user' ELSE 'guest' END
  );
$$;

CREATE OR REPLACE FUNCTION public.is_marketplace_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.get_my_app_role() IN ('owner', 'admin', 'editor', 'moderator');
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.get_my_app_role() IN ('owner', 'admin');
$$;

-- 2. Harden marketplace offer INSERT & UPDATE RLS policies
DROP POLICY IF EXISTS "Authenticated send offer" ON public.marketplace_offers;
CREATE POLICY "Authenticated send offer"
  ON public.marketplace_offers FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_marketplace_restricted(auth.uid())
    AND (
      (
        target_type = 'listing' AND EXISTS (
          SELECT 1
          FROM public.marketplace_listings l
          WHERE l.id = target_id
            AND l.moderation_status = 'approved'
            AND l.is_active = true
            AND l.expires_at > now()
        )
      )
      OR (
        target_type = 'request' AND EXISTS (
          SELECT 1
          FROM public.marketplace_requests r
          WHERE r.id = target_id
            AND r.moderation_status = 'approved'
            AND r.is_active = true
            AND r.expires_at > now()
        )
      )
    )
  );

DROP POLICY IF EXISTS "Target owner or staff update offer" ON public.marketplace_offers;
CREATE POLICY "Target owner or staff update offer"
  ON public.marketplace_offers FOR UPDATE
  TO authenticated
  USING (
    public.is_marketplace_staff()
    OR (
      target_type = 'listing' AND EXISTS (
        SELECT 1 FROM public.marketplace_listings l WHERE l.id = target_id AND l.seller_id = auth.uid()
      )
    )
    OR (
      target_type = 'request' AND EXISTS (
        SELECT 1 FROM public.marketplace_requests r WHERE r.id = target_id AND r.requester_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.is_marketplace_staff()
    OR (
      target_type = 'listing' AND EXISTS (
        SELECT 1 FROM public.marketplace_listings l WHERE l.id = target_id AND l.seller_id = auth.uid()
      )
    )
    OR (
      target_type = 'request' AND EXISTS (
        SELECT 1 FROM public.marketplace_requests r WHERE r.id = target_id AND r.requester_id = auth.uid()
      )
    )
  );

-- 3. Column-level BEFORE UPDATE guards (safe for already-migrated databases)
CREATE OR REPLACE FUNCTION public.guard_marketplace_listing_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_marketplace_staff() THEN
    IF NEW.seller_id IS DISTINCT FROM OLD.seller_id
      OR NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
      OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
      OR NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
      RAISE EXCEPTION 'Only marketplace staff may modify moderation, featured, or owner fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_marketplace_listing_update ON public.marketplace_listings;
CREATE TRIGGER trg_guard_marketplace_listing_update
  BEFORE UPDATE ON public.marketplace_listings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_marketplace_listing_update();

CREATE OR REPLACE FUNCTION public.guard_marketplace_request_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_marketplace_staff() THEN
    IF NEW.requester_id IS DISTINCT FROM OLD.requester_id
      OR NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
      OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note THEN
      RAISE EXCEPTION 'Only marketplace staff may modify moderation or requester fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_marketplace_request_update ON public.marketplace_requests;
CREATE TRIGGER trg_guard_marketplace_request_update
  BEFORE UPDATE ON public.marketplace_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_marketplace_request_update();

CREATE OR REPLACE FUNCTION public.guard_marketplace_offer_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_marketplace_staff() THEN
    IF NEW.target_type IS DISTINCT FROM OLD.target_type
      OR NEW.target_id IS DISTINCT FROM OLD.target_id
      OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
      OR NEW.sender_name IS DISTINCT FROM OLD.sender_name
      OR NEW.sender_handle IS DISTINCT FROM OLD.sender_handle
      OR NEW.price_offer IS DISTINCT FROM OLD.price_offer
      OR NEW.currency IS DISTINCT FROM OLD.currency
      OR NEW.message IS DISTINCT FROM OLD.message
      OR NEW.contact_method IS DISTINCT FROM OLD.contact_method
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Only offer status may be updated by target owner';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_marketplace_offer_update ON public.marketplace_offers;
CREATE TRIGGER trg_guard_marketplace_offer_update
  BEFORE UPDATE ON public.marketplace_offers
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_marketplace_offer_update();

-- 4. Owner-only protection for 'owner' role transitions on public.profiles
DROP POLICY IF EXISTS "Admin or owner update profile roles" ON public.profiles;
CREATE POLICY "Admin or owner update profile roles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_owner())
  WITH CHECK (public.is_admin_or_owner());

CREATE OR REPLACE FUNCTION public.guard_profile_role_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin_or_owner() THEN
      RAISE EXCEPTION 'Only admin or owner may modify profile roles';
    END IF;
    IF (OLD.role = 'owner' OR NEW.role = 'owner') AND public.get_my_app_role() <> 'owner' THEN
      RAISE EXCEPTION 'Only owner may assign or modify owner role';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_role_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_role_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_role_update();
