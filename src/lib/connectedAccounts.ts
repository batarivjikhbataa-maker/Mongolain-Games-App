import type { User } from '@supabase/supabase-js';
import type { Language } from '../types/loreverse';

export interface GoogleAccountIdentityStatus {
  connected: boolean;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  providerSubjectId: string | null;
  isPrimaryProvider: boolean;
  canUnlink: boolean;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeHttpUrl(url: string | null | undefined): string | null {
  return isSafeHttpUrl(url) ? url!.trim() : null;
}

export function extractGoogleAccountStatus(authUser: User | null): GoogleAccountIdentityStatus {
  if (!authUser) {
    return {
      connected: false,
      email: null,
      displayName: null,
      avatarUrl: null,
      providerSubjectId: null,
      isPrimaryProvider: false,
      canUnlink: false,
    };
  }

  const identities = Array.isArray(authUser.identities) ? authUser.identities : [];
  const googleIdentity = identities.find((id) => id.provider === 'google');
  const appProviders = Array.isArray(authUser.app_metadata?.providers)
    ? (authUser.app_metadata.providers as string[])
    : [];
  const primaryProvider =
    typeof authUser.app_metadata?.provider === 'string'
      ? authUser.app_metadata.provider
      : 'email';

  const connected = Boolean(
    googleIdentity ||
      primaryProvider === 'google' ||
      appProviders.includes('google'),
  );

  if (!connected) {
    return {
      connected: false,
      email: authUser.email ?? null,
      displayName: null,
      avatarUrl: null,
      providerSubjectId: null,
      isPrimaryProvider: false,
      canUnlink: false,
    };
  }

  const identityData = (googleIdentity?.identity_data ?? {}) as Record<string, unknown>;
  const userMeta = (authUser.user_metadata ?? {}) as Record<string, unknown>;

  const email =
    (typeof identityData.email === 'string' && identityData.email) ||
    authUser.email ||
    null;

  const displayName =
    (typeof identityData.full_name === 'string' && identityData.full_name.trim()) ||
    (typeof identityData.name === 'string' && identityData.name.trim()) ||
    (typeof userMeta.full_name === 'string' && userMeta.full_name.trim()) ||
    (typeof userMeta.name === 'string' && userMeta.name.trim()) ||
    email;

  const rawAvatar =
    (typeof identityData.avatar_url === 'string' && identityData.avatar_url) ||
    (typeof identityData.picture === 'string' && identityData.picture) ||
    (typeof userMeta.avatar_url === 'string' && userMeta.avatar_url) ||
    (typeof userMeta.picture === 'string' && userMeta.picture) ||
    null;

  // Never allow unlinking the sole login identity
  const hasMultipleIdentities = identities.length > 1;

  return {
    connected: true,
    email,
    displayName,
    avatarUrl: getSafeHttpUrl(rawAvatar),
    providerSubjectId: googleIdentity?.id ?? null,
    isPrimaryProvider: primaryProvider === 'google',
    canUnlink: hasMultipleIdentities,
  };
}

export function formatPlaytimeMinutes(
  minutes: number | null | undefined,
  language: Language,
): string | null {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) {
    return null;
  }
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (language === 'mn') {
    if (hours === 0) return `${mins} мин`;
    return mins > 0 ? `${hours.toLocaleString()} ц ${mins} м` : `${hours.toLocaleString()} цаг`;
  }
  if (hours === 0) return `${mins}m`;
  return mins > 0 ? `${hours.toLocaleString()}h ${mins}m` : `${hours.toLocaleString()}h`;
}

export function mapSteamCallbackMessage(
  status: string | null,
  reason: string | null,
  language: Language,
): { ok: boolean; text: string } {
  const isMn = language === 'mn';
  if (status === 'connected') {
    return {
      ok: true,
      text: isMn
        ? 'Steam аккаунт амжилттай баталгаажуулж холбогдлоо.'
        : 'Steam account verified and connected successfully.',
    };
  }
  if (status === 'cancelled' || reason === 'cancelled_by_user') {
    return {
      ok: false,
      text: isMn
        ? 'Steam баталгаажуулалт хэрэглэгчийн зүгээс цуцлагдлаа.'
        : 'Steam sign-in was cancelled before completion.',
    };
  }
  switch (reason) {
    case 'steam_already_linked':
      return {
        ok: false,
        text: isMn
          ? 'Энэ Steam аккаунт өөр LOREVERSE хэрэглэгчид аль хэдийн холбогдсон байна. Давхар холбох боломжгүй.'
          : 'This Steam account is already linked to a different LOREVERSE account and cannot be attached twice.',
      };
    case 'expired_or_used_state':
      return {
        ok: false,
        text: isMn
          ? 'Баталгаажуулалтын хугацаа дууссан эсвэл ашиглагдсан байна. Дахин оролдоно уу.'
          : 'Your Steam authentication session expired or was already consumed. Please try again.',
      };
    case 'invalid_state':
    case 'invalid_nonce':
      return {
        ok: false,
        text: isMn
          ? 'Аюулгүй байдлын баталгаажуулалт (state/nonce) таарсангүй. Дахин эхлүүлнэ үү.'
          : 'Security verification (state/nonce) failed. Please initiate Steam connection again.',
      };
    case 'openid_verification_failed':
    case 'invalid_openid_params':
    case 'invalid_steam_identity':
      return {
        ok: false,
        text: isMn
          ? 'Steam OpenID хариуг албан ёсны серверээр баталгаажуулж чадсангүй.'
          : 'Could not verify the OpenID response with official Steam servers.',
      };
    default:
      return {
        ok: false,
        text: isMn
          ? 'Steam холболтын үед алдаа гарлаа. Дахин оролдоно уу.'
          : 'An error occurred while connecting your Steam account. Please try again.',
      };
  }
}

export function isTrustedSteamCallbackOrigin(
  eventOrigin: string,
  currentWindowOrigin: string,
  supabaseUrl?: string,
): boolean {
  if (!eventOrigin) return false;
  if (eventOrigin === currentWindowOrigin) return true;
  if (supabaseUrl) {
    try {
      const sbOrigin = new URL(supabaseUrl).origin;
      if (eventOrigin === sbOrigin) return true;
    } catch {
      // Ignore invalid URL
    }
  }
  return false;
}
