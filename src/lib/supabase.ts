import { createClient, type AuthError, type SupabaseClient } from '@supabase/supabase-js';
import type { Language } from '../types/loreverse';

export const ALLOWED_AUTH_ORIGINS = [
  'https://loreverse-stream-player.pages.dev',
  'https://mongolain-games.pages.dev',
] as const;

const rawSupabaseUrl = (import.meta.env?.VITE_SUPABASE_URL ?? '').trim();
const rawSupabasePublicKey = (
  import.meta.env?.VITE_SUPABASE_ANON_KEY ??
  import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ??
  ''
).trim();

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(rawSupabaseUrl) &&
  rawSupabasePublicKey.length > 0 &&
  !rawSupabasePublicKey.startsWith('MY_') &&
  !rawSupabasePublicKey.startsWith('YOUR_');

/**
 * Single shared Supabase browser client instance.
 * Only uses public/publishable client credentials (never service_role).
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabasePublicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Resolves the post-authentication redirect URL matching the active origin.
 * Supports both production domains:
 *  - https://loreverse-stream-player.pages.dev
 *  - https://mongolain-games.pages.dev
 * as well as active HTTPS preview origins and local dev origins.
 */
export function getAuthRedirectUrl(originOverride?: string): string {
  const candidate =
    originOverride ?? (typeof window !== 'undefined' ? window.location.origin : '');

  if (!candidate) {
    return `${ALLOWED_AUTH_ORIGINS[0]}/`;
  }

  try {
    const parsed = new URL(candidate);
    const normalizedOrigin = parsed.origin;

    if ((ALLOWED_AUTH_ORIGINS as readonly string[]).includes(normalizedOrigin)) {
      return `${normalizedOrigin}/`;
    }

    if (parsed.protocol === 'https:') {
      return `${normalizedOrigin}/`;
    }

    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return `${normalizedOrigin}/`;
    }
  } catch {
    // Fall through to primary allowlisted production origin
  }

  return `${ALLOWED_AUTH_ORIGINS[0]}/`;
}

export function mapSupabaseAuthError(
  error: Pick<AuthError, 'message' | 'code' | 'status'> | { message?: string; code?: string } | null | undefined,
  language: Language,
): string {
  const code = (error?.code ?? '').toLowerCase();
  const msg = (error?.message ?? '').toLowerCase();

  const isMn = language === 'mn';

  if (
    code === 'invalid_credentials' ||
    code === 'invalid_login_credentials' ||
    msg.includes('invalid login credentials')
  ) {
    return isMn
      ? 'Имэйл эсвэл нууц үг буруу байна.'
      : 'Invalid email or password.';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    msg.includes('user already registered') ||
    msg.includes('already been registered')
  ) {
    return isMn
      ? 'Энэ имэйл хаяг аль хэдийн бүртгэлтэй байна. Нэвтрэх хэсгийг ашиглана уу.'
      : 'This email address is already registered. Please sign in instead.';
  }

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return isMn
      ? 'Имэйл хаягаа баталгаажуулаагүй байна. Ирсэн имэйл дээрх холбоосоор орж баталгаажуулна уу.'
      : 'Please confirm your email address via the verification link sent to your inbox before signing in.';
  }

  if (code === 'weak_password' || msg.includes('password should be at least')) {
    return isMn
      ? 'Нууц үг дор хаяж 6 тэмдэгт урттай байх ёстой.'
      : 'Password must be at least 6 characters long.';
  }

  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || msg.includes('rate limit')) {
    return isMn
      ? 'Хэт олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу.'
      : 'Too many requests. Please wait a moment and try again.';
  }

  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return isMn
      ? 'Google нэвтрэлт одоогоор Supabase тохиргоонд идэвхжүүлэгдээгүй байна.'
      : 'Google sign-in provider is not currently enabled in Supabase.';
  }

  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return isMn
      ? 'Сүлжээний холболтын алдаа гарлаа. Интернэт холболтоо шалгана уу.'
      : 'Network error while contacting authentication service. Please check your connection.';
  }

  return error?.message
    ? error.message
    : isMn
      ? 'Баталгаажуулалтын үед алдаа гарлаа. Дахин оролдоно уу.'
      : 'An authentication error occurred. Please try again.';
}
