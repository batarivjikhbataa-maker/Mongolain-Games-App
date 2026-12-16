import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { translations } from '../src/i18n/translations';
import { renderToStaticMarkup } from 'react-dom/server';
import type { User } from '@supabase/supabase-js';
import { AppProvider } from '../src/context/AppContext';
import { ConnectedAccountsSection } from '../src/components/auth/ConnectedAccountsSection';
import { SteamIntegrationCard } from '../src/components/steam/SteamIntegrationCard';
import { PlayerProfilePage } from '../src/pages/PlayerProfilePage';
import { PublicProfilePage } from '../src/pages/PublicProfilePage';
import {
  extractGoogleAccountStatus,
  formatPlaytimeMinutes,
  getSafeHttpUrl,
  isSafeHttpUrl,
  isTrustedSteamCallbackOrigin,
  mapSteamCallbackMessage,
} from '../src/lib/connectedAccounts';
import { getSteamConnectionStatus, startSteamConnection } from '../src/lib/steamService';
import type { SteamConnectionStatus } from '../src/types/loreverse';

function createMockSupabaseUser(overrides: Partial<User> = {}): User {
  return {
    id: '00000000-0000-4000-8000-000000000123',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00.000Z',
    email: 'player@loreverse.mn',
    identities: [
      {
        id: 'ident-email-1',
        user_id: '00000000-0000-4000-8000-000000000123',
        identity_data: { email: 'player@loreverse.mn' },
        provider: 'email',
        created_at: '2026-01-01T00:00:00.000Z',
        last_sign_in_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        identity_id: 'ident-email-1',
      },
    ],
    ...overrides,
  };
}

function collectFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe('Google + Steam Account Integration Verification', () => {
  describe('Google Identity Extraction & Account Preservation', () => {
    it('handles unauthenticated null user cleanly', () => {
      const status = extractGoogleAccountStatus(null);
      assert.equal(status.connected, false);
      assert.equal(status.email, null);
      assert.equal(status.canUnlink, false);
    });

    it('detects email-only account without fabricating Google link', () => {
      const user = createMockSupabaseUser();
      const status = extractGoogleAccountStatus(user);
      assert.equal(status.connected, false);
      assert.equal(status.email, 'player@loreverse.mn');
      assert.equal(status.isPrimaryProvider, false);
    });

    it('preserves primary Google user identity and prevents unlinking sole identity', () => {
      const googleUser = createMockSupabaseUser({
        app_metadata: { provider: 'google', providers: ['google'] },
        user_metadata: {
          full_name: 'Temuulen Bat',
          avatar_url: 'https://lh3.googleusercontent.com/a/example',
        },
        identities: [
          {
            id: 'google-sub-999',
            user_id: '00000000-0000-4000-8000-000000000123',
            identity_data: {
              email: 'temuulen@gmail.com',
              full_name: 'Temuulen Bat',
              avatar_url: 'https://lh3.googleusercontent.com/a/example',
            },
            provider: 'google',
            created_at: '2026-01-01T00:00:00.000Z',
            last_sign_in_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
            identity_id: 'google-sub-999',
          },
        ],
      });

      const status = extractGoogleAccountStatus(googleUser);
      assert.equal(status.connected, true);
      assert.equal(status.isPrimaryProvider, true);
      assert.equal(status.canUnlink, false);
      assert.equal(status.displayName, 'Temuulen Bat');
      assert.equal(status.avatarUrl, 'https://lh3.googleusercontent.com/a/example');
    });

    it('supports secondary linked Google identity on existing email user without creating duplicate UID', () => {
      const linkedUser = createMockSupabaseUser({
        app_metadata: { provider: 'email', providers: ['email', 'google'] },
        identities: [
          {
            id: 'ident-email-1',
            user_id: '00000000-0000-4000-8000-000000000123',
            identity_data: { email: 'player@loreverse.mn' },
            provider: 'email',
            created_at: '2026-01-01T00:00:00.000Z',
            last_sign_in_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
            identity_id: 'ident-email-1',
          },
          {
            id: 'google-sub-123',
            user_id: '00000000-0000-4000-8000-000000000123',
            identity_data: {
              email: 'player.google@gmail.com',
              name: 'Player Google',
              picture: 'javascript:alert(1)',
            },
            provider: 'google',
            created_at: '2026-01-02T00:00:00.000Z',
            last_sign_in_at: '2026-01-02T00:00:00.000Z',
            updated_at: '2026-01-02T00:00:00.000Z',
            identity_id: 'google-sub-123',
          },
        ],
      });

      const status = extractGoogleAccountStatus(linkedUser);
      assert.equal(status.connected, true);
      assert.equal(status.isPrimaryProvider, false);
      assert.equal(status.canUnlink, true);
      assert.equal(status.email, 'player.google@gmail.com');
      // Unsafe javascript: avatar URL must be stripped
      assert.equal(status.avatarUrl, null);
    });
  });

  describe('Steam Security Helpers, URL Validation & Callback Mapping', () => {
    it('rejects javascript:, data:, and malformed URLs while preserving valid https links', () => {
      assert.equal(isSafeHttpUrl('https://steamcommunity.com/profiles/76561198000000001'), true);
      assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
      assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
      assert.equal(getSafeHttpUrl('  https://avatars.steamstatic.com/abc.jpg  '), 'https://avatars.steamstatic.com/abc.jpg');
      assert.equal(getSafeHttpUrl('vbscript:msgbox(1)'), null);
    });

    it('enforces exact origin matching for postMessage Steam callbacks', () => {
      const appOrigin = 'https://ais-dev-demo.asia-east1.run.app';
      const sbUrl = 'https://xyzproject.supabase.co';

      assert.equal(isTrustedSteamCallbackOrigin(appOrigin, appOrigin, sbUrl), true);
      assert.equal(isTrustedSteamCallbackOrigin(sbUrl, appOrigin, sbUrl), true);
      assert.equal(isTrustedSteamCallbackOrigin('https://evil.com', appOrigin, sbUrl), false);
      assert.equal(
        isTrustedSteamCallbackOrigin('https://xyzproject.supabase.co.evil.com', appOrigin, sbUrl),
        false,
      );
      assert.equal(isTrustedSteamCallbackOrigin('', appOrigin, sbUrl), false);
    });

    it('formats playtime honestly and leaves null/negative unavailable', () => {
      assert.equal(formatPlaytimeMinutes(null, 'mn'), null);
      assert.equal(formatPlaytimeMinutes(undefined, 'en'), null);
      assert.equal(formatPlaytimeMinutes(-5, 'en'), null);
      assert.equal(formatPlaytimeMinutes(45, 'mn'), '45 мин');
      assert.equal(formatPlaytimeMinutes(135, 'en'), '2h 15m');
      assert.equal(formatPlaytimeMinutes(120, 'mn'), '2 цаг');
    });

    it('maps all Steam callback errors (expired/replay, invalid state, duplicate SteamID, OpenID fail)', () => {
      assert.equal(mapSteamCallbackMessage('connected', null, 'mn').ok, true);
      assert.equal(mapSteamCallbackMessage('cancelled', 'cancelled_by_user', 'mn').ok, false);
      assert.match(
        mapSteamCallbackMessage('error', 'steam_already_linked', 'mn').text,
        /өөр LOREVERSE хэрэглэгчид/i,
      );
      assert.match(
        mapSteamCallbackMessage('error', 'expired_or_used_state', 'en').text,
        /expired or was already consumed/i,
      );
      assert.match(
        mapSteamCallbackMessage('error', 'invalid_nonce', 'en').text,
        /state\/nonce/i,
      );
      assert.match(
        mapSteamCallbackMessage('error', 'openid_verification_failed', 'mn').text,
        /албан ёсны серверээр/i,
      );
    });

    it('blocks unauthenticated or unconfigured steamService calls before hitting backend', async () => {
      await assert.rejects(
        () => getSteamConnectionStatus('', 'en'),
        /Supabase|sign in/i,
      );
      await assert.rejects(
        () =>
          startSteamConnection(
            '',
            { returnOrigin: 'https://loreverse-stream-player.pages.dev', flowMode: 'popup' },
            'mn',
          ),
        /Supabase|нэвтэрнэ/i,
      );
    });
  });

  describe('Database Schema, RLS Triggers, Secrets & Edge Function Security Audit', () => {
    it('verifies Steam SQL migration constraints, uniqueness, nullable metrics, and RLS protection', () => {
      const sqlPath = join(
        process.cwd(),
        'supabase',
        'migrations',
        '20261215000000_connected_accounts_steam.sql',
      );
      const sql = readFileSync(sqlPath, 'utf8');

      // Forward-only safety: zero table drops or truncates
      assert.equal(/\bDROP\s+TABLE\b|\bTRUNCATE\b/i.test(sql), false);

      // Unique SteamID64 & provider uniqueness
      assert.ok(sql.includes('UNIQUE (provider, provider_user_id)'));
      assert.ok(sql.includes('UNIQUE (user_id, provider)'));
      assert.ok(sql.includes("steam_id64 ~ '^7656119[0-9]{10}$'"));
      assert.ok(sql.includes('show_on_public_profile boolean NOT NULL DEFAULT false'));

      // Client mutation lock via trigger
      assert.ok(sql.includes('guard_steam_profile_update'));
      assert.ok(sql.includes('IF auth.uid() IS NOT NULL THEN'));

      // Single-use server-only auth state store locked down from browser clients
      assert.ok(sql.includes('REVOKE ALL ON public.steam_auth_states FROM anon, authenticated'));
      assert.ok(sql.includes('ALTER TABLE public.steam_auth_states ENABLE ROW LEVEL SECURITY'));
    });

    it('verifies Edge Function OpenID 2.0 signature check, single-use state consumption, duplicate Steam rejection & config.toml', () => {
      const edgeSrc = readFileSync(
        join(process.cwd(), 'supabase', 'functions', 'steam-integration', 'index.ts'),
        'utf8',
      );
      const configToml = readFileSync(join(process.cwd(), 'supabase', 'config.toml'), 'utf8');

      // Browser OpenID callback cannot carry Authorization header, so verify_jwt = false in config.toml
      assert.ok(configToml.includes('[functions.steam-integration]'));
      assert.ok(configToml.includes('verify_jwt = false'));

      // Required operations supported
      for (const op of [
        'start_connection',
        'handle_callback',
        'get_connection_status',
        'sync_profile',
        'sync_games',
        'update_privacy',
        'disconnect_account',
      ]) {
        assert.ok(edgeSrc.includes(op), `Missing operation ${op} in steam-integration/index.ts`);
      }

      // OpenID 2.0 direct verification & anti-replay protections
      assert.ok(edgeSrc.includes('https://steamcommunity.com/openid/login'));
      assert.ok(edgeSrc.includes('openid.mode'));
      assert.ok(edgeSrc.includes('check_authentication'));
      assert.ok(edgeSrc.includes('timingSafeEqualHex'));
      assert.ok(edgeSrc.includes('sha256Hex'));
      assert.ok(edgeSrc.includes(".is('consumed_at', null)"));
      assert.ok(edgeSrc.includes('steam_already_linked'));
      assert.ok(edgeSrc.includes('429'));
      assert.ok(edgeSrc.includes('private_profile'));
      assert.ok(edgeSrc.includes('api_unconfigured'));
      assert.ok(edgeSrc.includes('AbortSignal.timeout'));
    });

    it('guarantees STEAM_API_KEY and SUPABASE_SERVICE_ROLE_KEY never leak into frontend src/', () => {
      const srcFiles = collectFilesRecursive(join(process.cwd(), 'src'));
      for (const file of srcFiles) {
        const content = readFileSync(file, 'utf8');
        // Never reference client-exposed VITE_* secrets or read server-only keys in browser code
        assert.equal(content.includes('VITE_STEAM_API_KEY'), false, `Secret leak in ${file}`);
        assert.equal(
          content.includes('VITE_SUPABASE_SERVICE_ROLE_KEY'),
          false,
          `Service role leak in ${file}`,
        );
        assert.equal(
          /import\.meta\.env\.STEAM_API_KEY|import\.meta\.env\.SUPABASE_SERVICE_ROLE_KEY/.test(content),
          false,
          `Env leak in ${file}`,
        );
      }

      const envExample = readFileSync(join(process.cwd(), '.env.example'), 'utf8');
      assert.ok(envExample.includes('STEAM_API_KEY='));
      assert.ok(envExample.includes('STEAM_OPENID_RETURN_URL='));
      assert.ok(envExample.includes('STEAM_OPENID_REALM='));
    });
  });

  describe('UI Components & Profile Pages SSR Rendering Tests', () => {
    it('renders unauthenticated Steam prompt and Profile Connected Accounts section cleanly', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(PlayerProfilePage),
        ),
      );
      assert.ok(html.includes('Connected Accounts'));
      assert.ok(html.includes('Google'));
      assert.ok(html.includes('Steam'));
      assert.ok(html.includes('Future Integrations'));
      assert.ok(html.includes('Discord'));
      assert.ok(html.includes('Twitch'));
      assert.ok(html.includes(translations.mn.connectedAccounts.comingSoonBadge) || html.includes(translations.en.connectedAccounts.comingSoonBadge));
    });

    it('renders Not Connected state with Mongolian copy via translations & SteamIntegrationCard', () => {
      const disconnectedStatus: SteamConnectionStatus = {
        linked: false,
        apiConfigured: false,
        steamId64: null,
        account: null,
        profile: null,
        games: [],
        libraryCount: 0,
      };

      const html = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(SteamIntegrationCard, {
            isAuthenticatedOverride: true,
            initialStatusOverride: disconnectedStatus,
          }),
        ),
      );

      assert.ok(html.includes('Steam Аккаунт') || html.includes('Steam Account'));
      assert.ok(
        html.includes('Steam аккаунт холбоогүй байна.') ||
          html.includes('No Steam account is connected.'),
      );
      assert.ok(
        html.includes('Steam аккаунт холбох') || html.includes('Connect Steam Account'),
      );
    });

    it('renders Loading and Error + Retry states safely without crashing', () => {
      const loadingHtml = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(SteamIntegrationCard, {
            isAuthenticatedOverride: true,
            initialStatusOverride: null,
            initialBusyOverride: 'load',
          }),
        ),
      );
      assert.ok(loadingHtml.includes('role="status"'));

      const errorHtml = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(SteamIntegrationCard, {
            isAuthenticatedOverride: true,
            initialStatusOverride: null,
            initialErrorOverride: 'Steam Web API request timed out',
          }),
        ),
      );
      assert.ok(errorHtml.includes('role="alert"'));
      assert.ok(errorHtml.includes('Steam Web API request timed out'));
    });

    it('renders Connected Public Steam state with persona, SteamID64, playtime, recent games & disconnect control', () => {
      const connectedPublicStatus: SteamConnectionStatus = {
        linked: true,
        apiConfigured: true,
        steamId64: '76561198012345678',
        account: {
          id: 'conn-1',
          provider: 'steam',
          providerUserId: '76561198012345678',
          providerUsername: 'UlaanbaatarHero',
          avatarUrl: 'https://avatars.steamstatic.com/hero_full.jpg',
          profileUrl: 'https://steamcommunity.com/id/ulaanbaatarhero/',
          verified: true,
          connectedAt: '2026-12-15T10:00:00.000Z',
          updatedAt: '2026-12-15T10:05:00.000Z',
        },
        profile: {
          id: 'sp-1',
          steamId64: '76561198012345678',
          personaName: 'UlaanbaatarHero',
          profileUrl: 'https://steamcommunity.com/id/ulaanbaatarhero/',
          avatarUrl: 'https://avatars.steamstatic.com/hero.jpg',
          avatarFullUrl: 'https://avatars.steamstatic.com/hero_full.jpg',
          communityVisibilityState: 3,
          isProfilePublic: true,
          showOnPublicProfile: false,
          totalGames: 84,
          totalPlaytimeMinutes: 14520,
          recentlyPlayed: [
            {
              appid: 570,
              name: 'Dota 2',
              playtime2WeeksMinutes: 640,
              playtimeForeverMinutes: 11000,
              imgIconUrl: 'https://media.steampowered.com/steamcommunity/public/images/apps/570/dota.jpg',
            },
          ],
          apiSyncStatus: 'synced',
          lastSyncError: null,
          verifiedAt: '2026-12-15T10:00:00.000Z',
          lastSyncedAt: '2026-12-15T10:05:00.000Z',
        },
        games: [],
        libraryCount: 84,
      };

      const html = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(ConnectedAccountsSection, {
            steamProps: {
              isAuthenticatedOverride: true,
              initialStatusOverride: connectedPublicStatus,
            },
          }),
        ),
      );

      assert.ok(html.includes('UlaanbaatarHero'));
      assert.ok(html.includes('76561198012345678'));
      assert.ok(html.includes('84'));
      assert.ok(html.includes('242')); // 14520 / 60 = 242h
      assert.ok(html.includes('Dota 2'));
      assert.ok(html.includes('https://steamcommunity.com/id/ulaanbaatarhero/'));
      assert.ok(html.includes('role="switch"'));
      assert.ok(html.includes('aria-checked="false"'));
    });

    it('never invents game counts or playtime when Steam profile is private', () => {
      const connectedPrivateStatus: SteamConnectionStatus = {
        linked: true,
        apiConfigured: true,
        steamId64: '76561198099999999',
        account: {
          id: 'conn-2',
          provider: 'steam',
          providerUserId: '76561198099999999',
          providerUsername: 'PrivateNomad',
          avatarUrl: null,
          profileUrl: 'https://steamcommunity.com/profiles/76561198099999999',
          verified: true,
          connectedAt: '2026-12-15T10:00:00.000Z',
          updatedAt: '2026-12-15T10:01:00.000Z',
        },
        profile: {
          id: 'sp-2',
          steamId64: '76561198099999999',
          personaName: 'PrivateNomad',
          profileUrl: 'https://steamcommunity.com/profiles/76561198099999999',
          avatarUrl: null,
          avatarFullUrl: null,
          communityVisibilityState: 1,
          isProfilePublic: false,
          showOnPublicProfile: false,
          totalGames: null,
          totalPlaytimeMinutes: null,
          recentlyPlayed: [],
          apiSyncStatus: 'private_profile',
          lastSyncError: null,
          verifiedAt: '2026-12-15T10:00:00.000Z',
          lastSyncedAt: '2026-12-15T10:01:00.000Z',
        },
        games: [],
        libraryCount: 0,
      };

      const html = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(SteamIntegrationCard, {
            isAuthenticatedOverride: true,
            initialStatusOverride: connectedPrivateStatus,
          }),
        ),
      );

      assert.ok(html.includes('PrivateNomad'));
      assert.ok(html.includes('76561198099999999'));
      assert.ok(
        html.includes('Private / Unavailable') || html.includes('Нууцлагдсан / Боломжгүй'),
      );
      assert.ok(
        html.includes('private on Steam') || html.includes('Steam дээр нууцлагдсан'),
      );
    });

    it('verifies PublicProfilePage isolates private Steam data from other users', () => {
      const publicHtml = renderToStaticMarkup(
        React.createElement(
          AppProvider,
          null,
          React.createElement(PublicProfilePage),
        ),
      );

      assert.ok(
        publicHtml.includes('Private Steam data is hidden') ||
          publicHtml.includes('хувийн Steam мэдээлэл нууцлагдана'),
      );
      assert.equal(publicHtml.includes('7656119'), false);
    });
  });
});
