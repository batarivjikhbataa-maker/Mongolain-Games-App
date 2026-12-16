import { supabase } from './supabase';
import type { Language, SteamConnectionStatus } from '../types/loreverse';

export type SteamEdgeOperation =
  | 'start_connection'
  | 'get_connection_status'
  | 'sync_profile'
  | 'sync_games'
  | 'update_privacy'
  | 'disconnect_account';

export interface SteamStartResponse {
  ok: boolean;
  url: string;
  expiresAt: string;
}

export interface SteamSyncResponse {
  ok: boolean;
  synced: number;
  totalGames: number | null;
  totalPlaytimeMinutes: number | null;
  apiSyncStatus: string;
  warning?: string | null;
}

async function invokeSteamEdge<T>(
  action: SteamEdgeOperation,
  accessToken: string,
  payload: Record<string, unknown> = {},
  language: Language = 'mn',
): Promise<T> {
  if (!supabase) {
    throw new Error(
      language === 'mn'
        ? 'Supabase холболт тохируулагдаагүй байна.'
        : 'Supabase authentication client is not configured.',
    );
  }
  if (!accessToken) {
    throw new Error(
      language === 'mn'
        ? 'Эхлээд LOREVERSE аккаунтаараа нэвтэрнэ үү.'
        : 'Please sign in to your LOREVERSE account first.',
    );
  }

  const { data, error } = await supabase.functions.invoke('steam-integration', {
    body: { action, ...payload },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (error) {
    const rawMsg =
      typeof (data as { error?: unknown } | null)?.error === 'string'
        ? String((data as { error: string }).error)
        : error.message;
    if (/404|not found|failed to send a request/i.test(rawMsg)) {
      throw new Error(
        language === 'mn'
          ? 'Steam интеграцийн Edge Function (steam-integration) серверт хараахан байршуулагдаагүй байна.'
          : 'The steam-integration Supabase Edge Function is not deployed yet.',
      );
    }
    throw new Error(rawMsg);
  }

  if (data && typeof (data as { error?: unknown }).error === 'string') {
    throw new Error(String((data as { error: string }).error));
  }

  return data as T;
}

export async function getSteamConnectionStatus(
  accessToken: string,
  language: Language = 'mn',
): Promise<SteamConnectionStatus> {
  return invokeSteamEdge<SteamConnectionStatus>(
    'get_connection_status',
    accessToken,
    {},
    language,
  );
}

export async function startSteamConnection(
  accessToken: string,
  options: { returnOrigin: string; flowMode: 'popup' | 'redirect' },
  language: Language = 'mn',
): Promise<SteamStartResponse> {
  return invokeSteamEdge<SteamStartResponse>(
    'start_connection',
    accessToken,
    options,
    language,
  );
}

export async function syncSteamProfile(
  accessToken: string,
  language: Language = 'mn',
): Promise<SteamSyncResponse> {
  return invokeSteamEdge<SteamSyncResponse>('sync_profile', accessToken, {}, language);
}

export async function syncSteamGames(
  accessToken: string,
  language: Language = 'mn',
): Promise<SteamSyncResponse> {
  return invokeSteamEdge<SteamSyncResponse>('sync_games', accessToken, {}, language);
}

export async function updateSteamPrivacy(
  accessToken: string,
  showOnPublicProfile: boolean,
  language: Language = 'mn',
): Promise<{ ok: boolean; showOnPublicProfile: boolean }> {
  return invokeSteamEdge<{ ok: boolean; showOnPublicProfile: boolean }>(
    'update_privacy',
    accessToken,
    { showOnPublicProfile },
    language,
  );
}

export async function disconnectSteamAccount(
  accessToken: string,
  language: Language = 'mn',
): Promise<{ ok: boolean; disconnected: boolean }> {
  return invokeSteamEdge<{ ok: boolean; disconnected: boolean }>(
    'disconnect_account',
    accessToken,
    {},
    language,
  );
}
