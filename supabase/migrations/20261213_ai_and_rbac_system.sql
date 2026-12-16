-- LOREVERSE AI (Mongol AI & Admin AI), System Telemetry, and 6-Role RBAC Migration
-- Inspects existing tables cleanly without duplicating marketplace_listings, marketplace_listing_images,
-- marketplace_requests, marketplace_offers, or marketplace_reports.

-- 1. Public user profiles directory (safe non-secret fields for user counts & active telemetry)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL DEFAULT 'Player',
  handle text NOT NULL DEFAULT '@player',
  role text NOT NULL DEFAULT 'user'
    CHECK (role IN ('owner', 'admin', 'editor', 'moderator', 'user')),
  last_active_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_last_active
  ON public.profiles (last_active_at DESC);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public view non-sensitive profiles" ON public.profiles;
CREATE POLICY "Public view non-sensitive profiles"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'user');

DROP POLICY IF EXISTS "Users update own profile username" ON public.profiles;
CREATE POLICY "Users update own profile username"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()));

-- 2. Upgrade role helper functions to enforce 6-tier RBAC (owner, admin, editor, moderator, user, guest)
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

-- 3. Restrict staff-only profile role updates to Owner / Admin (and reserve 'owner' role changes exclusively for existing owners)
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

-- 4. AI Conversation & Message Persistence (for authenticated users)
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Mongol AI Chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user
  ON public.ai_conversations (user_id, updated_at DESC);

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ai conversations" ON public.ai_conversations;
CREATE POLICY "Users manage own ai conversations"
  ON public.ai_conversations FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(trim(content)) >= 1),
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conv
  ON public.ai_messages (conversation_id, created_at ASC);

ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ai messages" ON public.ai_messages;
CREATE POLICY "Users manage own ai messages"
  ON public.ai_messages FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. AI Usage & Quota Telemetry (server-written via Edge Functions, read by authorized staff or own user)
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  guest_session_id text,
  endpoint text NOT NULL CHECK (endpoint IN ('lore-ai', 'admin-ai')),
  actor_role text NOT NULL DEFAULT 'guest',
  status text NOT NULL CHECK (status IN ('success', 'quota_exceeded', 'unauthorized', 'error')),
  tokens_used integer NOT NULL DEFAULT 0 CHECK (tokens_used >= 0),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_created
  ON public.ai_usage_logs (created_at DESC, endpoint, status);
CREATE INDEX IF NOT EXISTS idx_ai_usage_guest
  ON public.ai_usage_logs (guest_session_id, created_at DESC)
  WHERE guest_session_id IS NOT NULL;

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own or staff view ai usage" ON public.ai_usage_logs;
CREATE POLICY "Users view own or staff view ai usage"
  ON public.ai_usage_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_marketplace_staff());

-- 6. System Errors & Warnings Ledger (Admin/Staff inspection)
CREATE TABLE IF NOT EXISTS public.system_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('info', 'warning', 'error')),
  message text NOT NULL,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_system_alerts_created
  ON public.system_alerts (resolved, created_at DESC);

ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff view system alerts" ON public.system_alerts;
CREATE POLICY "Staff view system alerts"
  ON public.system_alerts FOR SELECT
  TO authenticated
  USING (public.is_marketplace_staff());

DROP POLICY IF EXISTS "Admin or owner resolve system alerts" ON public.system_alerts;
CREATE POLICY "Admin or owner resolve system alerts"
  ON public.system_alerts FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_owner())
  WITH CHECK (public.is_admin_or_owner());
