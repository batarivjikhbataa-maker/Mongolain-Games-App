-- LOREVERSE Marketplace System (Listings, Images, Requests, Offers, Reports, Restrictions)
-- Designed for Supabase PostgreSQL with strict Row Level Security (RLS)

CREATE TABLE IF NOT EXISTS public.marketplace_user_restrictions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  reason text NOT NULL,
  restricted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  restricted_at timestamptz NOT NULL DEFAULT now(),
  active boolean NOT NULL DEFAULT true
);

CREATE OR REPLACE FUNCTION public.is_marketplace_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'moderator'),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_marketplace_restricted(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.marketplace_user_restrictions r
    WHERE r.user_id = check_user_id
      AND r.active = true
  );
$$;

CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_name text NOT NULL,
  seller_handle text NOT NULL,
  category text NOT NULL CHECK (category IN ('account', 'item', 'currency', 'service', 'other')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 4000),
  game_name text NOT NULL CHECK (char_length(trim(game_name)) BETWEEN 2 AND 120),
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  currency text NOT NULL DEFAULT 'MNT' CHECK (currency IN ('MNT', 'USD')),
  contact_method text NOT NULL CHECK (char_length(trim(contact_method)) BETWEEN 3 AND 200),
  location text,
  expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
  moderation_note text,
  server_region text,
  account_level text,
  account_rank text,
  character_skin_details text,
  sale_status text DEFAULT 'available'
    CHECK (sale_status IS NULL OR sale_status IN ('available', 'reserved', 'sold')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT marketplace_no_credentials_listing CHECK (
    title !~* '(password\s*[:=]|recovery\s*code|backup\s*code|otp\s*[:=]|seed\s*phrase|нууц\s*үг\s*[:=]|сэргээх\s*код)'
    AND description !~* '(password\s*[:=]|recovery\s*code|backup\s*code|otp\s*[:=]|seed\s*phrase|нууц\s*үг\s*[:=]|сэргээх\s*код)'
    AND contact_method !~* '(password\s*[:=]|recovery\s*code|backup\s*code|otp\s*[:=]|seed\s*phrase|нууц\s*үг\s*[:=]|сэргээх\s*код)'
  )
);

CREATE INDEX IF NOT EXISTS idx_marketplace_listings_public
  ON public.marketplace_listings (moderation_status, is_active, category, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_seller
  ON public.marketplace_listings (seller_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.marketplace_listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  image_url text NOT NULL CHECK (
    image_url ~* '^https?://'
    OR image_url LIKE '/src/assets/%'
    OR image_url ~* '^data:image/(png|jpeg|webp);base64,'
  ),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_listing_images_listing
  ON public.marketplace_listing_images (listing_id, sort_order);

CREATE TABLE IF NOT EXISTS public.marketplace_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requester_name text NOT NULL,
  requester_handle text NOT NULL,
  category text NOT NULL CHECK (category IN ('account_search', 'item_buy', 'currency_buy', 'service_order', 'other')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  game_name text NOT NULL CHECK (char_length(trim(game_name)) BETWEEN 2 AND 120),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 4000),
  budget_min numeric(12, 2) NOT NULL CHECK (budget_min >= 0),
  budget_max numeric(12, 2) NOT NULL CHECK (budget_max >= budget_min),
  currency text NOT NULL DEFAULT 'MNT' CHECK (currency IN ('MNT', 'USD')),
  image_url text CHECK (
    image_url IS NULL
    OR image_url ~* '^https?://'
    OR image_url LIKE '/src/assets/%'
    OR image_url ~* '^data:image/(png|jpeg|webp);base64,'
  ),
  contact_method text NOT NULL CHECK (char_length(trim(contact_method)) BETWEEN 3 AND 200),
  expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_requests_public
  ON public.marketplace_requests (moderation_status, is_active, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_requests_requester
  ON public.marketplace_requests (requester_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.marketplace_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('listing', 'request')),
  target_id uuid NOT NULL,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_name text NOT NULL,
  sender_handle text NOT NULL,
  price_offer numeric(12, 2) NOT NULL CHECK (price_offer >= 0),
  currency text NOT NULL DEFAULT 'MNT' CHECK (currency IN ('MNT', 'USD')),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 3 AND 1500),
  contact_method text NOT NULL CHECK (char_length(trim(contact_method)) BETWEEN 3 AND 200),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_offers_target
  ON public.marketplace_offers (target_type, target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.marketplace_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('listing', 'request')),
  target_id uuid NOT NULL,
  target_title text NOT NULL,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reporter_name text NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 160),
  details text NOT NULL CHECK (char_length(trim(details)) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.marketplace_user_restrictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_reports ENABLE ROW LEVEL SECURITY;

-- Restrictions policies
DROP POLICY IF EXISTS "View own or staff restrictions" ON public.marketplace_user_restrictions;
CREATE POLICY "View own or staff restrictions"
  ON public.marketplace_user_restrictions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_marketplace_staff());

DROP POLICY IF EXISTS "Staff manage restrictions" ON public.marketplace_user_restrictions;
CREATE POLICY "Staff manage restrictions"
  ON public.marketplace_user_restrictions FOR ALL
  TO authenticated
  USING (public.is_marketplace_staff())
  WITH CHECK (public.is_marketplace_staff());

-- Listings policies
DROP POLICY IF EXISTS "Public view approved active listings" ON public.marketplace_listings;
CREATE POLICY "Public view approved active listings"
  ON public.marketplace_listings FOR SELECT
  USING (
    (moderation_status = 'approved' AND is_active = true AND expires_at > now())
    OR auth.uid() = seller_id
    OR public.is_marketplace_staff()
  );

DROP POLICY IF EXISTS "Authenticated non-restricted insert listing" ON public.marketplace_listings;
CREATE POLICY "Authenticated non-restricted insert listing"
  ON public.marketplace_listings FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = seller_id
    AND NOT public.is_marketplace_restricted(auth.uid())
  );

DROP POLICY IF EXISTS "Owner or staff update listing" ON public.marketplace_listings;
CREATE POLICY "Owner or staff update listing"
  ON public.marketplace_listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = seller_id OR public.is_marketplace_staff())
  WITH CHECK (auth.uid() = seller_id OR public.is_marketplace_staff());

DROP POLICY IF EXISTS "Owner or staff delete listing" ON public.marketplace_listings;
CREATE POLICY "Owner or staff delete listing"
  ON public.marketplace_listings FOR DELETE
  TO authenticated
  USING (auth.uid() = seller_id OR public.is_marketplace_staff());

-- Listing images policies
DROP POLICY IF EXISTS "View images of visible listings" ON public.marketplace_listing_images;
CREATE POLICY "View images of visible listings"
  ON public.marketplace_listing_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.marketplace_listings l
      WHERE l.id = listing_id
        AND (
          (l.moderation_status = 'approved' AND l.is_active = true AND l.expires_at > now())
          OR l.seller_id = auth.uid()
          OR public.is_marketplace_staff()
        )
    )
  );

DROP POLICY IF EXISTS "Owner or staff manage listing images" ON public.marketplace_listing_images;
CREATE POLICY "Owner or staff manage listing images"
  ON public.marketplace_listing_images FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.marketplace_listings l
      WHERE l.id = listing_id AND (l.seller_id = auth.uid() OR public.is_marketplace_staff())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.marketplace_listings l
      WHERE l.id = listing_id AND (l.seller_id = auth.uid() OR public.is_marketplace_staff())
    )
  );

-- Requests policies
DROP POLICY IF EXISTS "Public view approved active requests" ON public.marketplace_requests;
CREATE POLICY "Public view approved active requests"
  ON public.marketplace_requests FOR SELECT
  USING (
    (moderation_status = 'approved' AND is_active = true AND expires_at > now())
    OR auth.uid() = requester_id
    OR public.is_marketplace_staff()
  );

DROP POLICY IF EXISTS "Authenticated non-restricted insert request" ON public.marketplace_requests;
CREATE POLICY "Authenticated non-restricted insert request"
  ON public.marketplace_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = requester_id
    AND NOT public.is_marketplace_restricted(auth.uid())
  );

DROP POLICY IF EXISTS "Owner or staff update request" ON public.marketplace_requests;
CREATE POLICY "Owner or staff update request"
  ON public.marketplace_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = requester_id OR public.is_marketplace_staff())
  WITH CHECK (auth.uid() = requester_id OR public.is_marketplace_staff());

DROP POLICY IF EXISTS "Owner or staff delete request" ON public.marketplace_requests;
CREATE POLICY "Owner or staff delete request"
  ON public.marketplace_requests FOR DELETE
  TO authenticated
  USING (auth.uid() = requester_id OR public.is_marketplace_staff());

-- Offers policies (private between sender, target owner, and staff)
DROP POLICY IF EXISTS "Participants or staff view offers" ON public.marketplace_offers;
CREATE POLICY "Participants or staff view offers"
  ON public.marketplace_offers FOR SELECT
  TO authenticated
  USING (
    auth.uid() = sender_id
    OR public.is_marketplace_staff()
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

DROP POLICY IF EXISTS "Authenticated send offer" ON public.marketplace_offers;
CREATE POLICY "Authenticated send offer"
  ON public.marketplace_offers FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_marketplace_restricted(auth.uid())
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

-- Column-level update guards (prevent non-staff sellers/requesters from self-approving or mutating offer terms)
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

-- Reports policies
DROP POLICY IF EXISTS "Reporter or staff view reports" ON public.marketplace_reports;
CREATE POLICY "Reporter or staff view reports"
  ON public.marketplace_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_marketplace_staff());

DROP POLICY IF EXISTS "Authenticated create report" ON public.marketplace_reports;
CREATE POLICY "Authenticated create report"
  ON public.marketplace_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Staff update report" ON public.marketplace_reports;
CREATE POLICY "Staff update report"
  ON public.marketplace_reports FOR UPDATE
  TO authenticated
  USING (public.is_marketplace_staff())
  WITH CHECK (public.is_marketplace_staff());
