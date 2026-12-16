// LOREVERSE Steam OpenID 2.0 + Steam Web API Edge Function (`steam-integration`)
// Operations:
// - start_connection (alias: start)
// - handle_callback (GET browser redirect from Steam OR POST JSON)
// - get_connection_status (alias: status)
// - sync_profile
// - sync_games (alias: sync)
// - update_privacy
// - disconnect_account (alias: unlink)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const ALLOWED_ORIGINS = [
  'https://loreverse-stream-player.pages.dev',
  'https://mongolain-games.pages.dev',
];

const STEAM_OPENID_ENDPOINT = 'https://steamcommunity.com/openid/login';
const STEAM_ID_REGEX = /^https?:\/\/steamcommunity\.com\/openid\/id\/(7656119[0-9]{10})$/;
const STEAM_OPENID_NS = 'http://specs.openid.net/auth/2.0';
const SYNC_COOLDOWN_MS = 20_000;
const AUTH_STATE_TTL_MS = 10 * 60 * 1000;
const MAX_START_ATTEMPTS_PER_5_MIN = 12;

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const extraOrigins = (Deno.env.get('CORS_EXTRA_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (ALLOWED_ORIGINS.includes(origin) || extraOrigins.includes(origin)) {
    return true;
  }

  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.loreverse-stream-player.pages.dev') ||
        parsed.hostname.endsWith('.mongolain-games.pages.dev') ||
        parsed.hostname.endsWith('.run.app') ||
        parsed.hostname.endsWith('.ai.studio'))
    ) {
      return true;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function jsonResponse(
  req: Request,
  body: Record<string, unknown>,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function randomHex(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function toSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveOpenIdEndpoints(supabaseUrl: string): {
  returnUrl: string;
  realm: string;
} {
  const envReturnUrl = (Deno.env.get('STEAM_OPENID_RETURN_URL') ?? '').trim();
  const baseDefault = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/steam-integration`;
  const candidateReturn = envReturnUrl || baseDefault;
  const safeReturnUrl = toSafeHttpUrl(candidateReturn) ?? baseDefault;

  const envRealm = (Deno.env.get('STEAM_OPENID_REALM') ?? '').trim();
  const fallbackRealm = new URL(safeReturnUrl).origin;
  const safeRealm = toSafeHttpUrl(envRealm) ? new URL(envRealm).origin : fallbackRealm;

  return {
    returnUrl: safeReturnUrl,
    realm: safeRealm,
  };
}

function buildCallbackHtmlResponse(params: {
  returnOrigin: string;
  status: 'connected' | 'cancelled' | 'error';
  reason?: string;
}): Response {
  const safeOrigin = isAllowedOrigin(params.returnOrigin)
    ? params.returnOrigin
    : ALLOWED_ORIGINS[0];

  const query = new URLSearchParams({ steam: params.status });
  if (params.reason) {
    query.set('reason', params.reason);
  }
  const fallbackRedirectUrl = `${safeOrigin}/?${query.toString()}#/profile`;

  const payload = {
    type: 'STEAM_AUTH_RESULT',
    status: params.status,
    reason: params.reason ?? null,
  };

  const safePayloadJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOriginJson = JSON.stringify(safeOrigin).replace(/</g, '\\u003c');
  const safeRedirectJson = JSON.stringify(fallbackRedirectUrl).replace(/</g, '\\u003c');

  const headline =
    params.status === 'connected'
      ? 'Steam аккаунт амжилттай баталгаажлаа.'
      : params.status === 'cancelled'
        ? 'Steam холболт цуцлагдлаа.'
        : 'Steam холболтын үед алдаа гарлаа.';

  const html = `<!doctype html>
<html lang="mn">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>LOREVERSE Steam Integration</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #0d0f14; color: #e8ecf2; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 16px; }
      .card { max-width: 420px; border: 1px solid #262c38; background: #141821; border-radius: 12px; padding: 20px; text-align: center; }
      p { color: #a4adbe; font-size: 14px; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>${headline}</h2>
      <p>Таныг LOREVERSE профайл руу автоматаар буцааж байна…</p>
    </div>
    <script>
      (function () {
        var msg = ${safePayloadJson};
        var targetOrigin = ${safeOriginJson};
        var redirectUrl = ${safeRedirectJson};
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(msg, targetOrigin);
            window.close();
            return;
          }
        } catch (_err) {}
        window.location.replace(redirectUrl);
      })();
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

async function verifyOpenIdWithSteam(params: URLSearchParams): Promise<boolean> {
  const verifyParams = new URLSearchParams();
  for (const [k, v] of params.entries()) {
    if (k.startsWith('openid.')) {
      verifyParams.set(k, v);
    }
  }
  verifyParams.set('openid.mode', 'check_authentication');

  const res = await fetch(STEAM_OPENID_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: verifyParams.toString(),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) return false;
  const text = await res.text();
  const hasNs = /^ns:http:\/\/specs\.openid\.net\/auth\/2\.0\s*$/m.test(text);
  const isValid = /^is_valid\s*:\s*true\s*$/m.test(text);
  return hasNs && isValid;
}

interface SteamPlayerSummary {
  steamid?: string;
  personaname?: string;
  profileurl?: string;
  avatar?: string;
  avatarfull?: string;
  communityvisibilitystate?: number;
}

interface SteamApiGame {
  appid?: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
  img_icon_url?: string;
  rtime_last_played?: number;
}

interface SyncResult {
  syncedGamesCount: number | null;
  totalPlaytimeMinutes: number | null;
  apiSyncStatus:
    | 'synced'
    | 'private_profile'
    | 'api_unconfigured'
    | 'rate_limited'
    | 'error';
  errorMessage?: string;
  httpStatus?: number;
}

async function fetchSteamPlayerSummary(
  steamApiKey: string,
  steamId64: string,
): Promise<{
  ok: boolean;
  rateLimited?: boolean;
  player?: SteamPlayerSummary;
  error?: string;
}> {
  try {
    const url = new URL('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/');
    url.searchParams.set('key', steamApiKey);
    url.searchParams.set('steamids', steamId64);

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
    if (res.status === 429) {
      return { ok: false, rateLimited: true, error: 'Steam API rate limit reached' };
    }
    if (!res.ok) {
      return { ok: false, error: `Steam GetPlayerSummaries failed (${res.status})` };
    }
    const json = await res.json();
    const players = json?.response?.players;
    if (!Array.isArray(players) || players.length === 0) {
      return { ok: false, error: 'Steam player profile not found' };
    }
    return { ok: true, player: players[0] as SteamPlayerSummary };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error calling GetPlayerSummaries',
    };
  }
}

async function performSteamApiSync(
  // deno-lint-ignore no-explicit-any
  supabaseAdmin: any,
  args: {
    userId: string;
    steamProfileId: string;
    connectedAccountId: string;
    steamId64: string;
    mode: 'profile_only' | 'full';
  },
): Promise<SyncResult> {
  const steamApiKey = (Deno.env.get('STEAM_API_KEY') ?? '').trim();
  const nowIso = new Date().toISOString();

  if (!steamApiKey) {
    await supabaseAdmin
      .from('steam_profiles')
      .update({
        api_sync_status: 'api_unconfigured',
        last_sync_error: 'STEAM_API_KEY is not configured on the server.',
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);

    return {
      syncedGamesCount: null,
      totalPlaytimeMinutes: null,
      apiSyncStatus: 'api_unconfigured',
      errorMessage: 'STEAM_API_KEY is not configured on the server.',
      httpStatus: 200,
    };
  }

  const summaryRes = await fetchSteamPlayerSummary(steamApiKey, args.steamId64);
  if (summaryRes.rateLimited) {
    await supabaseAdmin
      .from('steam_profiles')
      .update({
        api_sync_status: 'rate_limited',
        last_sync_error: 'Steam Web API rate limit reached. Please retry shortly.',
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);
    return {
      syncedGamesCount: null,
      totalPlaytimeMinutes: null,
      apiSyncStatus: 'rate_limited',
      errorMessage: 'Steam Web API rate limit reached. Please try again in a minute.',
      httpStatus: 429,
    };
  }

  if (!summaryRes.ok || !summaryRes.player) {
    await supabaseAdmin
      .from('steam_profiles')
      .update({
        api_sync_status: 'error',
        last_sync_error: summaryRes.error ?? 'Failed to fetch Steam player summary.',
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);
    return {
      syncedGamesCount: null,
      totalPlaytimeMinutes: null,
      apiSyncStatus: 'error',
      errorMessage: summaryRes.error ?? 'Failed to fetch Steam player summary.',
      httpStatus: 502,
    };
  }

  const player = summaryRes.player;
  const visibility =
    typeof player.communityvisibilitystate === 'number' ? player.communityvisibilitystate : null;
  const isPublic = visibility === 3;
  const personaName =
    typeof player.personaname === 'string' && player.personaname.trim()
      ? player.personaname.trim().slice(0, 120)
      : 'Steam Player';
  const profileUrl =
    toSafeHttpUrl(player.profileurl) ?? `https://steamcommunity.com/profiles/${args.steamId64}`;
  const avatarUrl = toSafeHttpUrl(player.avatarfull) ?? toSafeHttpUrl(player.avatar);
  const avatarFullUrl = toSafeHttpUrl(player.avatarfull) ?? avatarUrl;

  await supabaseAdmin
    .from('connected_accounts')
    .update({
      provider_username: personaName,
      avatar_url: avatarUrl,
      profile_url: profileUrl,
      metadata: {
        communityvisibilitystate: visibility,
        is_profile_public: isPublic,
      },
      updated_at: nowIso,
    })
    .eq('id', args.connectedAccountId);

  if (args.mode === 'profile_only') {
    await supabaseAdmin
      .from('steam_profiles')
      .update({
        persona_name: personaName,
        profile_url: profileUrl,
        avatar_url: avatarUrl,
        avatar_full_url: avatarFullUrl,
        community_visibility_state: visibility,
        is_profile_public: isPublic,
        api_sync_status: isPublic ? 'synced' : 'private_profile',
        last_sync_error: isPublic ? null : 'Steam profile visibility is private or friends-only.',
        last_synced_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);

    return {
      syncedGamesCount: null,
      totalPlaytimeMinutes: null,
      apiSyncStatus: isPublic ? 'synced' : 'private_profile',
      httpStatus: 200,
    };
  }

  // Full game library sync: GetOwnedGames + GetRecentlyPlayedGames
  try {
    const ownedUrl = new URL('https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/');
    ownedUrl.searchParams.set('key', steamApiKey);
    ownedUrl.searchParams.set('steamid', args.steamId64);
    ownedUrl.searchParams.set('include_appinfo', '1');
    ownedUrl.searchParams.set('include_played_free_games', '1');
    ownedUrl.searchParams.set('format', 'json');

    const recentUrl = new URL(
      'https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v0001/',
    );
    recentUrl.searchParams.set('key', steamApiKey);
    recentUrl.searchParams.set('steamid', args.steamId64);
    recentUrl.searchParams.set('count', '10');
    recentUrl.searchParams.set('format', 'json');

    const [ownedRes, recentRes] = await Promise.all([
      fetch(ownedUrl.toString(), { signal: AbortSignal.timeout(10_000) }),
      fetch(recentUrl.toString(), { signal: AbortSignal.timeout(10_000) }),
    ]);

    if (ownedRes.status === 429 || recentRes.status === 429) {
      await supabaseAdmin
        .from('steam_profiles')
        .update({
          persona_name: personaName,
          profile_url: profileUrl,
          avatar_url: avatarUrl,
          avatar_full_url: avatarFullUrl,
          community_visibility_state: visibility,
          is_profile_public: isPublic,
          api_sync_status: 'rate_limited',
          last_sync_error: 'Steam Web API rate limit reached.',
          updated_at: nowIso,
        })
        .eq('id', args.steamProfileId);
      return {
        syncedGamesCount: null,
        totalPlaytimeMinutes: null,
        apiSyncStatus: 'rate_limited',
        errorMessage: 'Steam Web API rate limit reached. Please retry shortly.',
        httpStatus: 429,
      };
    }

    const ownedJson = ownedRes.ok ? await ownedRes.json() : null;
    const recentJson = recentRes.ok ? await recentRes.json() : null;

    const ownedResp = ownedJson?.response;
    const recentResp = recentJson?.response;

    const recentGamesRaw: SteamApiGame[] = Array.isArray(recentResp?.games)
      ? recentResp.games
      : [];
    const recentIds = new Set(
      recentGamesRaw
        .map((g) => Number(g.appid))
        .filter((id) => Number.isInteger(id) && id > 0),
    );

    const hasOwnedGameCount = typeof ownedResp?.game_count === 'number';
    const ownedGamesRaw: SteamApiGame[] | null = Array.isArray(ownedResp?.games)
      ? ownedResp.games
      : null;

    // Private Steam game details -> response is `{}` without `games` or `game_count`
    if (!isPublic || (!hasOwnedGameCount && ownedGamesRaw === null)) {
      await supabaseAdmin
        .from('steam_profiles')
        .update({
          persona_name: personaName,
          profile_url: profileUrl,
          avatar_url: avatarUrl,
          avatar_full_url: avatarFullUrl,
          community_visibility_state: visibility,
          is_profile_public: isPublic,
          total_games: null,
          total_playtime_minutes: null,
          recently_played: [],
          api_sync_status: 'private_profile',
          last_sync_error: 'Steam game details are set to private.',
          last_synced_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', args.steamProfileId);

      return {
        syncedGamesCount: null,
        totalPlaytimeMinutes: null,
        apiSyncStatus: 'private_profile',
        httpStatus: 200,
      };
    }

    const gameList = ownedGamesRaw ?? [];
    const exactTotalGames = hasOwnedGameCount ? Number(ownedResp.game_count) : gameList.length;

    let hasAnyPlaytime = gameList.length === 0;
    let totalPlaytimeSum = 0;

    const libraryRows = gameList
      .filter((g) => Number.isInteger(Number(g.appid)) && Number(g.appid) > 0 && typeof g.name === 'string' && g.name.trim())
      .map((g) => {
        const appid = Number(g.appid);
        const pf =
          typeof g.playtime_forever === 'number' && g.playtime_forever >= 0
            ? Math.round(g.playtime_forever)
            : null;
        if (pf !== null) {
          hasAnyPlaytime = true;
          totalPlaytimeSum += pf;
        }
        const recentMatch = recentGamesRaw.find((r) => Number(r.appid) === appid);
        const p2w =
          typeof (recentMatch?.playtime_2weeks ?? g.playtime_2weeks) === 'number'
            ? Math.round(Number(recentMatch?.playtime_2weeks ?? g.playtime_2weeks))
            : null;
        const iconHash = typeof g.img_icon_url === 'string' ? g.img_icon_url.trim() : '';
        const iconUrl =
          iconHash && /^[a-z0-9_-]+$/i.test(iconHash)
            ? `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${iconHash}.jpg`
            : null;
        const lastPlayedIso =
          typeof g.rtime_last_played === 'number' && g.rtime_last_played > 0
            ? new Date(g.rtime_last_played * 1000).toISOString()
            : null;

        return {
          steam_profile_id: args.steamProfileId,
          user_id: args.userId,
          appid,
          name: g.name!.trim().slice(0, 180),
          playtime_forever_minutes: pf,
          playtime_2weeks_minutes: p2w,
          img_icon_url: iconUrl,
          rtime_last_played: lastPlayedIso,
          is_recently_played: recentIds.has(appid),
          synced_at: nowIso,
        };
      });

    if (libraryRows.length > 0) {
      // Upsert synced games in batches to respect payload limits cleanly
      for (let i = 0; i < libraryRows.length; i += 250) {
        const batch = libraryRows.slice(i, i + 250);
        await supabaseAdmin
          .from('steam_game_library')
          .upsert(batch, { onConflict: 'steam_profile_id,appid' });
      }
    } else {
      await supabaseAdmin
        .from('steam_game_library')
        .delete()
        .eq('steam_profile_id', args.steamProfileId);
    }

    const recentSummary = recentGamesRaw
      .filter((r) => Number.isInteger(Number(r.appid)) && Number(r.appid) > 0 && typeof r.name === 'string')
      .slice(0, 8)
      .map((r) => {
        const appid = Number(r.appid);
        const iconHash = typeof r.img_icon_url === 'string' ? r.img_icon_url.trim() : '';
        return {
          appid,
          name: r.name!.trim().slice(0, 180),
          playtime2WeeksMinutes:
            typeof r.playtime_2weeks === 'number' ? Math.round(r.playtime_2weeks) : null,
          playtimeForeverMinutes:
            typeof r.playtime_forever === 'number' ? Math.round(r.playtime_forever) : null,
          imgIconUrl:
            iconHash && /^[a-z0-9_-]+$/i.test(iconHash)
              ? `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${iconHash}.jpg`
              : null,
        };
      });

    const verifiedPlaytimeMinutes = hasAnyPlaytime ? totalPlaytimeSum : null;

    await supabaseAdmin
      .from('steam_profiles')
      .update({
        persona_name: personaName,
        profile_url: profileUrl,
        avatar_url: avatarUrl,
        avatar_full_url: avatarFullUrl,
        community_visibility_state: visibility,
        is_profile_public: isPublic,
        total_games: exactTotalGames,
        total_playtime_minutes: verifiedPlaytimeMinutes,
        recently_played: recentSummary,
        api_sync_status: 'synced',
        last_sync_error: null,
        last_synced_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);

    return {
      syncedGamesCount: exactTotalGames,
      totalPlaytimeMinutes: verifiedPlaytimeMinutes,
      apiSyncStatus: 'synced',
      httpStatus: 200,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Failed to synchronize Steam games';
    await supabaseAdmin
      .from('steam_profiles')
      .update({
        persona_name: personaName,
        profile_url: profileUrl,
        avatar_url: avatarUrl,
        avatar_full_url: avatarFullUrl,
        community_visibility_state: visibility,
        is_profile_public: isPublic,
        api_sync_status: 'error',
        last_sync_error: errMsg,
        updated_at: nowIso,
      })
      .eq('id', args.steamProfileId);

    return {
      syncedGamesCount: null,
      totalPlaytimeMinutes: null,
      apiSyncStatus: 'error',
      errorMessage: errMsg,
      httpStatus: 502,
    };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(req, { error: 'Server authentication environment is not configured' }, 500);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  const { returnUrl, realm } = resolveOpenIdEndpoints(supabaseUrl);

  // ============================================================================
  // GET: Official Steam OpenID 2.0 Callback Redirect
  // ============================================================================
  if (req.method === 'GET') {
    const queryAction = url.searchParams.get('action') ?? '';
    const hasOpenIdMode = url.searchParams.has('openid.mode');
    if (queryAction !== 'handle_callback' && !hasOpenIdMode) {
      return jsonResponse(req, { error: 'Unsupported GET route' }, 400);
    }

    const state = (url.searchParams.get('state') ?? '').trim();
    const nonce = (url.searchParams.get('nonce') ?? '').trim();
    if (!state || !nonce || !/^[a-f0-9]{32,128}$/i.test(state) || !/^[a-f0-9]{32,128}$/i.test(nonce)) {
      return buildCallbackHtmlResponse({
        returnOrigin: ALLOWED_ORIGINS[0],
        status: 'error',
        reason: 'invalid_state',
      });
    }

    const nowIso = new Date().toISOString();
    // Atomic single-use state consumption prevents replay & race attacks
    const { data: consumedRow } = await supabaseAdmin
      .from('steam_auth_states')
      .update({ consumed_at: nowIso })
      .eq('state', state)
      .is('consumed_at', null)
      .gt('expires_at', nowIso)
      .select('state, user_id, nonce_hash, return_origin, flow_mode, expires_at')
      .maybeSingle();

    if (!consumedRow) {
      return buildCallbackHtmlResponse({
        returnOrigin: ALLOWED_ORIGINS[0],
        status: 'error',
        reason: 'expired_or_used_state',
      });
    }

    const returnOrigin = isAllowedOrigin(consumedRow.return_origin)
      ? consumedRow.return_origin
      : ALLOWED_ORIGINS[0];

    const incomingNonceHash = await sha256Hex(nonce);
    if (!timingSafeEqualHex(incomingNonceHash, String(consumedRow.nonce_hash))) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'invalid_nonce',
      });
    }

    const openIdMode = url.searchParams.get('openid.mode') ?? '';
    if (openIdMode === 'cancel') {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'cancelled',
        reason: 'cancelled_by_user',
      });
    }

    const openIdNs = url.searchParams.get('openid.ns') ?? '';
    const opEndpoint = url.searchParams.get('openid.op_endpoint') ?? '';
    const returnedTo = url.searchParams.get('openid.return_to') ?? '';
    const claimedId = url.searchParams.get('openid.claimed_id') ?? '';
    const identity = url.searchParams.get('openid.identity') ?? '';

    if (
      openIdMode !== 'id_res' ||
      openIdNs !== STEAM_OPENID_NS ||
      opEndpoint !== STEAM_OPENID_ENDPOINT ||
      !returnedTo.startsWith(returnUrl)
    ) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'invalid_openid_params',
      });
    }

    const claimedMatch = claimedId.match(STEAM_ID_REGEX);
    const identityMatch = identity.match(STEAM_ID_REGEX);
    if (!claimedMatch || !identityMatch || claimedMatch[1] !== identityMatch[1]) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'invalid_steam_identity',
      });
    }

    const steamId64 = claimedMatch[1];

    let validWithSteam = false;
    try {
      validWithSteam = await verifyOpenIdWithSteam(url.searchParams);
    } catch {
      validWithSteam = false;
    }

    if (!validWithSteam) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'openid_verification_failed',
      });
    }

    // Duplicate Steam Account prevention across different LOREVERSE users
    const [{ data: existingSteam }, { data: existingConnected }] = await Promise.all([
      supabaseAdmin
        .from('steam_profiles')
        .select('user_id')
        .eq('steam_id64', steamId64)
        .maybeSingle(),
      supabaseAdmin
        .from('connected_accounts')
        .select('user_id')
        .eq('provider', 'steam')
        .eq('provider_user_id', steamId64)
        .maybeSingle(),
    ]);

    if (
      (existingSteam && existingSteam.user_id !== consumedRow.user_id) ||
      (existingConnected && existingConnected.user_id !== consumedRow.user_id)
    ) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'steam_already_linked',
      });
    }

    const fallbackProfileUrl = `https://steamcommunity.com/profiles/${steamId64}`;

    const { data: connectedRow, error: connErr } = await supabaseAdmin
      .from('connected_accounts')
      .upsert(
        {
          user_id: consumedRow.user_id,
          provider: 'steam',
          provider_user_id: steamId64,
          provider_username: `Steam ${steamId64.slice(-4)}`,
          profile_url: fallbackProfileUrl,
          verified: true,
          updated_at: nowIso,
        },
        { onConflict: 'user_id,provider' },
      )
      .select('id')
      .single();

    if (connErr || !connectedRow) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'database_link_failed',
      });
    }

    const { data: profileRow, error: profErr } = await supabaseAdmin
      .from('steam_profiles')
      .upsert(
        {
          connected_account_id: connectedRow.id,
          user_id: consumedRow.user_id,
          steam_id64: steamId64,
          profile_url: fallbackProfileUrl,
          verified_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'user_id' },
      )
      .select('id')
      .single();

    if (profErr || !profileRow) {
      return buildCallbackHtmlResponse({
        returnOrigin,
        status: 'error',
        reason: 'database_profile_failed',
      });
    }

    // Best-effort Steam Web API hydration (connection succeeds regardless of public/private visibility)
    try {
      await performSteamApiSync(supabaseAdmin, {
        userId: consumedRow.user_id,
        steamProfileId: profileRow.id,
        connectedAccountId: connectedRow.id,
        steamId64,
        mode: 'full',
      });
    } catch {
      // Verified OpenID connection remains intact
    }

    return buildCallbackHtmlResponse({
      returnOrigin,
      status: 'connected',
    });
  }

  // ============================================================================
  // POST: Authenticated Edge Operations
  // ============================================================================
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse(req, { error: 'Invalid JSON request body' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse(req, { error: 'Invalid JSON request body' }, 400);
  }

  const rawAction = typeof body.action === 'string' ? body.action.trim() : '';
  const actionMap: Record<string, string> = {
    start: 'start_connection',
    start_connection: 'start_connection',
    status: 'get_connection_status',
    get_connection_status: 'get_connection_status',
    sync_profile: 'sync_profile',
    sync: 'sync_games',
    sync_games: 'sync_games',
    update_privacy: 'update_privacy',
    unlink: 'disconnect_account',
    disconnect_account: 'disconnect_account',
  };
  const action = actionMap[rawAction];
  if (!action) {
    return jsonResponse(req, { error: 'Unsupported Steam integration action' }, 400);
  }

  const authHeader = req.headers.get('authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse(req, { error: 'Unauthorized: Bearer token required' }, 401);
  }
  const token = authHeader.slice(7).trim();
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return jsonResponse(req, { error: 'Unauthorized: invalid or expired session' }, 401);
  }

  const user = userData.user;

  // Ensure a non-privileged profile row exists if caller hasn't initialized profiles yet (preserves existing role/username)
  await supabaseAdmin
    .from('profiles')
    .upsert(
      {
        id: user.id,
        username:
          typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
            ? user.user_metadata.full_name.trim()
            : user.email?.split('@')[0] || 'Player',
        handle: `@${(user.email?.split('@')[0] || 'player').toLowerCase().replace(/[^a-z0-9_.-]/g, '')}`,
        last_active_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );

  if (action === 'start_connection') {
    const fiveMinutesAgoIso = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: recentAttempts } = await supabaseAdmin
      .from('steam_auth_states')
      .select('state', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', fiveMinutesAgoIso);

    if ((recentAttempts ?? 0) >= MAX_START_ATTEMPTS_PER_5_MIN) {
      return jsonResponse(
        req,
        { error: 'Too many Steam connection attempts. Please wait a few minutes.' },
        429,
      );
    }

    const requestedOrigin = typeof body.returnOrigin === 'string' ? body.returnOrigin.trim() : '';
    const headerOrigin = req.headers.get('origin') ?? '';
    if (requestedOrigin && !isAllowedOrigin(requestedOrigin)) {
      return jsonResponse(req, { error: 'Untrusted return origin rejected' }, 400);
    }

    const resolvedReturnOrigin = requestedOrigin
      ? requestedOrigin
      : isAllowedOrigin(headerOrigin)
        ? headerOrigin
        : ALLOWED_ORIGINS[0];

    const flowMode = body.flowMode === 'popup' ? 'popup' : 'redirect';
    const state = randomHex(32);
    const nonce = randomHex(32);
    const nonceHash = await sha256Hex(nonce);
    const expiresAt = new Date(Date.now() + AUTH_STATE_TTL_MS).toISOString();

    const { error: insertStateErr } = await supabaseAdmin
      .from('steam_auth_states')
      .insert({
        state,
        user_id: user.id,
        nonce_hash: nonceHash,
        return_origin: resolvedReturnOrigin,
        flow_mode: flowMode,
        expires_at: expiresAt,
      });

    if (insertStateErr) {
      return jsonResponse(req, { error: 'Failed to create Steam verification state' }, 500);
    }

    const callbackUrl = new URL(returnUrl);
    callbackUrl.searchParams.set('action', 'handle_callback');
    callbackUrl.searchParams.set('state', state);
    callbackUrl.searchParams.set('nonce', nonce);

    const openIdUrl = new URL(STEAM_OPENID_ENDPOINT);
    openIdUrl.searchParams.set('openid.ns', STEAM_OPENID_NS);
    openIdUrl.searchParams.set('openid.mode', 'checkid_setup');
    openIdUrl.searchParams.set('openid.return_to', callbackUrl.toString());
    openIdUrl.searchParams.set('openid.realm', realm);
    openIdUrl.searchParams.set('openid.identity', 'http://specs.openid.net/auth/2.0/identifier_select');
    openIdUrl.searchParams.set('openid.claimed_id', 'http://specs.openid.net/auth/2.0/identifier_select');

    return jsonResponse(req, {
      ok: true,
      url: openIdUrl.toString(),
      expiresAt,
    });
  }

  if (action === 'get_connection_status') {
    const apiConfigured = Boolean((Deno.env.get('STEAM_API_KEY') ?? '').trim());
    const [{ data: accountRow }, { data: steamProfileRow }, { data: gameRows, count: gameCount }] =
      await Promise.all([
        supabaseAdmin
          .from('connected_accounts')
          .select('id, provider, provider_user_id, provider_username, avatar_url, profile_url, verified, connected_at, updated_at')
          .eq('user_id', user.id)
          .eq('provider', 'steam')
          .maybeSingle(),
        supabaseAdmin
          .from('steam_profiles')
          .select(
            'id, connected_account_id, steam_id64, persona_name, profile_url, avatar_url, avatar_full_url, community_visibility_state, is_profile_public, show_on_public_profile, total_games, total_playtime_minutes, recently_played, api_sync_status, last_sync_error, verified_at, last_synced_at',
          )
          .eq('user_id', user.id)
          .maybeSingle(),
        supabaseAdmin
          .from('steam_game_library')
          .select(
            'appid, name, playtime_forever_minutes, playtime_2weeks_minutes, img_icon_url, rtime_last_played, is_recently_played, synced_at',
            { count: 'exact' },
          )
          .eq('user_id', user.id)
          .order('is_recently_played', { ascending: false })
          .order('playtime_forever_minutes', { ascending: false, nullsFirst: false })
          .limit(24),
      ]);

    const linked = Boolean(accountRow?.verified && steamProfileRow?.steam_id64);

    return jsonResponse(req, {
      linked,
      apiConfigured,
      steamId64: steamProfileRow?.steam_id64 ?? null,
      account: accountRow ?? null,
      profile: steamProfileRow
        ? {
            id: steamProfileRow.id,
            steamId64: steamProfileRow.steam_id64,
            personaName: steamProfileRow.persona_name,
            profileUrl: steamProfileRow.profile_url,
            avatarUrl: steamProfileRow.avatar_url,
            avatarFullUrl: steamProfileRow.avatar_full_url,
            communityVisibilityState: steamProfileRow.community_visibility_state,
            isProfilePublic: Boolean(steamProfileRow.is_profile_public),
            showOnPublicProfile: Boolean(steamProfileRow.show_on_public_profile),
            totalGames: steamProfileRow.total_games,
            totalPlaytimeMinutes: steamProfileRow.total_playtime_minutes,
            recentlyPlayed: Array.isArray(steamProfileRow.recently_played)
              ? steamProfileRow.recently_played
              : [],
            apiSyncStatus: steamProfileRow.api_sync_status,
            lastSyncError: steamProfileRow.last_sync_error,
            verifiedAt: steamProfileRow.verified_at,
            lastSyncedAt: steamProfileRow.last_synced_at,
            // Legacy compatibility fields
            external_id: steamProfileRow.steam_id64,
            display_name: steamProfileRow.persona_name,
            verified: Boolean(accountRow?.verified),
            verified_at: steamProfileRow.verified_at,
          }
        : null,
      games: Array.isArray(gameRows) ? gameRows : [],
      libraryCount:
        typeof steamProfileRow?.total_games === 'number'
          ? steamProfileRow.total_games
          : gameCount ?? 0,
    });
  }

  if (action === 'update_privacy') {
    const showOnPublicProfile = Boolean(body.showOnPublicProfile);
    const { data: updated, error: updErr } = await supabaseAdmin
      .from('steam_profiles')
      .update({ show_on_public_profile: showOnPublicProfile, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .select('id, show_on_public_profile')
      .maybeSingle();

    if (updErr || !updated) {
      return jsonResponse(req, { error: 'Connected Steam profile not found' }, 404);
    }

    return jsonResponse(req, {
      ok: true,
      showOnPublicProfile: Boolean(updated.show_on_public_profile),
    });
  }

  if (action === 'disconnect_account') {
    // Deletes only the Steam connection & Steam cache; preserves LOREVERSE auth user, XP, rankings, and user_games.
    const { error: delErr } = await supabaseAdmin
      .from('connected_accounts')
      .delete()
      .eq('user_id', user.id)
      .eq('provider', 'steam');

    if (delErr) {
      return jsonResponse(req, { error: 'Failed to disconnect Steam account' }, 500);
    }

    return jsonResponse(req, { ok: true, disconnected: true });
  }

  // sync_profile or sync_games
  const { data: steamProfileRow } = await supabaseAdmin
    .from('steam_profiles')
    .select('id, connected_account_id, steam_id64, last_synced_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!steamProfileRow) {
    return jsonResponse(req, { error: 'Steam account is not connected' }, 404);
  }

  if (steamProfileRow.last_synced_at) {
    const elapsedMs = Date.now() - new Date(steamProfileRow.last_synced_at).getTime();
    if (elapsedMs >= 0 && elapsedMs < SYNC_COOLDOWN_MS) {
      const waitSec = Math.ceil((SYNC_COOLDOWN_MS - elapsedMs) / 1000);
      return jsonResponse(
        req,
        { error: `Sync cooldown active. Please wait ${waitSec}s before refreshing again.` },
        429,
      );
    }
  }

  const result = await performSteamApiSync(supabaseAdmin, {
    userId: user.id,
    steamProfileId: steamProfileRow.id,
    connectedAccountId: steamProfileRow.connected_account_id,
    steamId64: steamProfileRow.steam_id64,
    mode: action === 'sync_profile' ? 'profile_only' : 'full',
  });

  if (result.httpStatus && result.httpStatus >= 400) {
    return jsonResponse(
      req,
      {
        error: result.errorMessage ?? 'Steam sync failed',
        apiSyncStatus: result.apiSyncStatus,
      },
      result.httpStatus,
    );
  }

  return jsonResponse(req, {
    ok: true,
    synced: result.syncedGamesCount ?? 0,
    totalGames: result.syncedGamesCount,
    totalPlaytimeMinutes: result.totalPlaytimeMinutes,
    apiSyncStatus: result.apiSyncStatus,
    warning: result.errorMessage ?? null,
  });
});
