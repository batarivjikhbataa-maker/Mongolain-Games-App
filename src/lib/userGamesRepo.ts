import { GameItem, UserGameStatus, UserSavedGame } from '../types/loreverse';
import { supabase } from './supabase';

export const USER_GAME_STATUSES: UserGameStatus[] = [
  'Playing',
  'Active',
  'Paused',
  'Completed',
  'Planning',
  'Dropped',
];

const STORAGE_KEY_PREFIX = 'loreverse_user_games_v1:';

function getStorageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

export function loadLocalUserGames(userId: string): UserSavedGame[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UserSavedGame[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        item.userId === userId &&
        typeof item.gameId === 'string' &&
        USER_GAME_STATUSES.includes(item.status),
    );
  } catch {
    return [];
  }
}

export function saveLocalUserGames(userId: string, games: UserSavedGame[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const isolated = games.filter((g) => g.userId === userId);
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(isolated));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function getSupabaseAuthUuid(userId: string): string | null {
  if (userId.startsWith('auth-')) {
    return userId.slice(5);
  }
  return null;
}

interface SupabaseUserGameRow {
  id: string;
  user_id: string;
  game_id: string;
  game_title: string;
  game_image?: string | null;
  visual_tone?: string | null;
  status: UserGameStatus;
  added_at?: string | null;
  updated_at?: string | null;
}

function mapRowToSavedGame(userId: string, row: SupabaseUserGameRow): UserSavedGame {
  const tone =
    row.visual_tone === 'slate' ||
    row.visual_tone === 'amber' ||
    row.visual_tone === 'emerald'
      ? row.visual_tone
      : 'crimson';

  return {
    id: row.id,
    userId,
    gameId: row.game_id,
    title: row.game_title,
    image: row.game_image ?? undefined,
    visualTone: tone,
    status: USER_GAME_STATUSES.includes(row.status) ? row.status : 'Playing',
    addedAt: (row.added_at ?? new Date().toISOString()).slice(0, 10),
    updatedAt: (row.updated_at ?? new Date().toISOString()).slice(0, 10),
  };
}

export async function fetchUserGames(userId: string): Promise<UserSavedGame[]> {
  const local = loadLocalUserGames(userId);
  const authUuid = getSupabaseAuthUuid(userId);

  if (!supabase || !authUuid) {
    return local;
  }

  try {
    const { data, error } = await supabase
      .from('user_games')
      .select('id, user_id, game_id, game_title, game_image, visual_tone, status, added_at, updated_at')
      .eq('user_id', authUuid)
      .order('updated_at', { ascending: false });

    if (error || !data) {
      return local;
    }

    const mapped = (data as SupabaseUserGameRow[]).map((row) => mapRowToSavedGame(userId, row));
    saveLocalUserGames(userId, mapped);
    return mapped;
  } catch {
    return local;
  }
}

function normalizeComparableGameId(gameId: string): string {
  const trimmed = gameId.trim();
  if (trimmed.toLowerCase().startsWith('google-play:')) {
    return `google-play:${trimmed.slice('google-play:'.length).toLowerCase()}`;
  }
  return trimmed;
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = (error.code ?? '').toUpperCase();
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
}

export async function insertUserGame(
  userId: string,
  game: GameItem,
  status: UserGameStatus,
  currentList: UserSavedGame[],
): Promise<{ games: UserSavedGame[]; ok: boolean; duplicate?: boolean; error?: string }> {
  const targetComparableId = normalizeComparableGameId(game.id);
  if (
    currentList.some(
      (item) =>
        item.userId === userId &&
        normalizeComparableGameId(item.gameId) === targetComparableId,
    )
  ) {
    return { games: currentList, ok: false, duplicate: true };
  }

  const today = new Date().toISOString().slice(0, 10);
  const optimistic: UserSavedGame = {
    id: `ug-${userId}-${game.id}-${Date.now()}`,
    userId,
    gameId: game.id,
    title: game.title,
    image: game.image,
    visualTone: game.visualTone,
    status,
    addedAt: today,
    updatedAt: today,
  };

  const authUuid = getSupabaseAuthUuid(userId);
  if (supabase && authUuid) {
    try {
      const { data, error } = await supabase
        .from('user_games')
        .insert({
          user_id: authUuid,
          game_id: game.id,
          game_title: game.title,
          game_image: game.image ?? null,
          visual_tone: game.visualTone,
          status,
        })
        .select('id, user_id, game_id, game_title, game_image, visual_tone, status, added_at, updated_at')
        .single();

      if (!error && data) {
        const persisted = mapRowToSavedGame(userId, data as SupabaseUserGameRow);
        const synced = [persisted, ...currentList];
        saveLocalUserGames(userId, synced);
        return { games: synced, ok: true };
      }

      if (error) {
        if (error.code === '23505') {
          return { games: currentList, ok: false, duplicate: true };
        }
        if (!isMissingTableError(error)) {
          return {
            games: currentList,
            ok: false,
            error: error.message || 'Failed to save game to your library.',
          };
        }
      }
    } catch (err) {
      return {
        games: currentList,
        ok: false,
        error: err instanceof Error ? err.message : 'Network error while saving game.',
      };
    }
  }

  const nextList = [optimistic, ...currentList];
  saveLocalUserGames(userId, nextList);
  return { games: nextList, ok: true };
}

export async function patchUserGameStatus(
  userId: string,
  gameId: string,
  status: UserGameStatus,
  currentList: UserSavedGame[],
): Promise<UserSavedGame[]> {
  if (!USER_GAME_STATUSES.includes(status)) return currentList;

  const today = new Date().toISOString().slice(0, 10);
  const nextList = currentList.map((item) =>
    item.userId === userId && item.gameId === gameId
      ? { ...item, status, updatedAt: today }
      : item,
  );
  saveLocalUserGames(userId, nextList);

  const authUuid = getSupabaseAuthUuid(userId);
  if (supabase && authUuid) {
    try {
      await supabase
        .from('user_games')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('user_id', authUuid)
        .eq('game_id', gameId);
    } catch {
      // Keep local isolated persistence
    }
  }

  return nextList;
}

export async function deleteUserGame(
  userId: string,
  gameId: string,
  currentList: UserSavedGame[],
): Promise<UserSavedGame[]> {
  const nextList = currentList.filter(
    (item) => !(item.userId === userId && item.gameId === gameId),
  );
  saveLocalUserGames(userId, nextList);

  const authUuid = getSupabaseAuthUuid(userId);
  if (supabase && authUuid) {
    try {
      await supabase
        .from('user_games')
        .delete()
        .eq('user_id', authUuid)
        .eq('game_id', gameId);
    } catch {
      // Keep local isolated persistence
    }
  }

  return nextList;
}

export function computeUserGameStats(games: UserSavedGame[]) {
  const counts: Record<UserGameStatus, number> = {
    Playing: 0,
    Active: 0,
    Paused: 0,
    Completed: 0,
    Planning: 0,
    Dropped: 0,
  };

  for (const item of games) {
    if (counts[item.status] !== undefined) {
      counts[item.status] += 1;
    }
  }

  return {
    total: games.length,
    counts,
  };
}
