-- LOREVERSE Google + Steam Connected Accounts Integration (Forward-Only Migration)
-- Preserves all existing tables and user records (zero destructive statements).
-- Creates: connected_accounts, steam_profiles, steam_game_library, steam_auth_states.

-- 1. Connected external accounts linked to a single LOREVERSE auth.users.id
CREATE TABLE IF NOT EXISTS public.connected_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('google', 'steam', 'discord', 'twitch')),
  provider_user_id text NOT NULL CHECK (char_length(trim(provider_user_id)) >= 1),
  provider_username text,
  avatar_url text CHECK (
    avatar_url IS NULL OR avatar_url ~* '^https?://'
  ),
  profile_url text CHECK (
    profile_url IS NULL OR profile_url ~* '^https?://'
  ),
  verified boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  connected_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT connected_accounts_unique_provider_account UNIQUE (provider, provider_user_id),
  CONSTRAINT connected_accounts_unique_user_provider UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_connected_accounts_user
  ON public.connected_accounts (user_id, provider);

ALTER TABLE public.connected_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own connected accounts" ON public.connected_accounts;
CREATE POLICY "Users view own connected accounts"
  ON public.connected_accounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- All mutations on connected_accounts occur exclusively through server-side Edge Functions
-- (service_role) after OpenID 2.0 / OAuth verification, never trusted directly from browser.

-- 2. Verified Steam profile data belonging strictly to a connected Steam account
CREATE TABLE IF NOT EXISTS public.steam_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connected_account_id uuid NOT NULL UNIQUE REFERENCES public.connected_accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  steam_id64 text NOT NULL UNIQUE CHECK (steam_id64 ~ '^7656119[0-9]{10}$'),
  persona_name text NOT NULL DEFAULT 'Steam Player',
  profile_url text CHECK (
    profile_url IS NULL OR profile_url ~* '^https?://'
  ),
  avatar_url text CHECK (
    avatar_url IS NULL OR avatar_url ~* '^https?://'
  ),
  avatar_full_url text CHECK (
    avatar_full_url IS NULL OR avatar_full_url ~* '^https?://'
  ),
  community_visibility_state integer,
  is_profile_public boolean NOT NULL DEFAULT false,
  show_on_public_profile boolean NOT NULL DEFAULT false,
  total_games integer CHECK (total_games IS NULL OR total_games >= 0),
  total_playtime_minutes integer CHECK (total_playtime_minutes IS NULL OR total_playtime_minutes >= 0),
  recently_played jsonb NOT NULL DEFAULT '[]'::jsonb,
  api_sync_status text NOT NULL DEFAULT 'verified_openid_only'
    CHECK (api_sync_status IN ('verified_openid_only', 'synced', 'private_profile', 'api_unconfigured', 'rate_limited', 'error')),
  last_sync_error text,
  verified_at timestamptz NOT NULL DEFAULT now(),
  last_synced_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_steam_profiles_user
  ON public.steam_profiles (user_id);

ALTER TABLE public.steam_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own steam profile" ON public.steam_profiles;
CREATE POLICY "Users view own steam profile"
  ON public.steam_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own steam visibility" ON public.steam_profiles;
CREATE POLICY "Users update own steam visibility"
  ON public.steam_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.guard_steam_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Authenticated browser clients may ONLY toggle show_on_public_profile;
  -- all Steam identity & API stats columns remain immutable outside service_role.
  IF auth.uid() IS NOT NULL THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.connected_account_id IS DISTINCT FROM OLD.connected_account_id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.steam_id64 IS DISTINCT FROM OLD.steam_id64
      OR NEW.persona_name IS DISTINCT FROM OLD.persona_name
      OR NEW.profile_url IS DISTINCT FROM OLD.profile_url
      OR NEW.avatar_url IS DISTINCT FROM OLD.avatar_url
      OR NEW.avatar_full_url IS DISTINCT FROM OLD.avatar_full_url
      OR NEW.community_visibility_state IS DISTINCT FROM OLD.community_visibility_state
      OR NEW.is_profile_public IS DISTINCT FROM OLD.is_profile_public
      OR NEW.total_games IS DISTINCT FROM OLD.total_games
      OR NEW.total_playtime_minutes IS DISTINCT FROM OLD.total_playtime_minutes
      OR NEW.recently_played IS DISTINCT FROM OLD.recently_played
      OR NEW.api_sync_status IS DISTINCT FROM OLD.api_sync_status
      OR NEW.last_sync_error IS DISTINCT FROM OLD.last_sync_error
      OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
      OR NEW.last_synced_at IS DISTINCT FROM OLD.last_synced_at THEN
      RAISE EXCEPTION 'Only server-verified synchronization may update Steam identity or library fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_steam_profile_update ON public.steam_profiles;
CREATE TRIGGER trg_guard_steam_profile_update
  BEFORE UPDATE ON public.steam_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_steam_profile_update();

-- 3. Synchronized Steam Game Library belonging to a Steam profile
CREATE TABLE IF NOT EXISTS public.steam_game_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  steam_profile_id uuid NOT NULL REFERENCES public.steam_profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  appid bigint NOT NULL CHECK (appid > 0),
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  playtime_forever_minutes integer CHECK (playtime_forever_minutes IS NULL OR playtime_forever_minutes >= 0),
  playtime_2weeks_minutes integer CHECK (playtime_2weeks_minutes IS NULL OR playtime_2weeks_minutes >= 0),
  img_icon_url text CHECK (
    img_icon_url IS NULL OR img_icon_url ~* '^https?://'
  ),
  rtime_last_played timestamptz,
  is_recently_played boolean NOT NULL DEFAULT false,
  synced_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT steam_game_library_unique_profile_app UNIQUE (steam_profile_id, appid)
);

CREATE INDEX IF NOT EXISTS idx_steam_game_library_user_playtime
  ON public.steam_game_library (user_id, is_recently_played DESC, playtime_forever_minutes DESC NULLS LAST);

ALTER TABLE public.steam_game_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own steam games" ON public.steam_game_library;
CREATE POLICY "Users view own steam games"
  ON public.steam_game_library FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. Single-use, short-lived Steam OpenID CSRF state & nonce store (server-only)
CREATE TABLE IF NOT EXISTS public.steam_auth_states (
  state text PRIMARY KEY CHECK (char_length(state) BETWEEN 32 AND 128),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nonce_hash text NOT NULL CHECK (char_length(nonce_hash) = 64),
  return_origin text NOT NULL CHECK (return_origin ~* '^https?://'),
  flow_mode text NOT NULL DEFAULT 'redirect' CHECK (flow_mode IN ('redirect', 'popup')),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_steam_auth_states_user_created
  ON public.steam_auth_states (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_steam_auth_states_expires
  ON public.steam_auth_states (expires_at);

ALTER TABLE public.steam_auth_states ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.steam_auth_states FROM anon, authenticated;
