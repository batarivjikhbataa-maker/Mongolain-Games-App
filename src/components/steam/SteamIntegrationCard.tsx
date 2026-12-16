import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatPlaytimeMinutes,
  getSafeHttpUrl,
  isTrustedSteamCallbackOrigin,
  mapSteamCallbackMessage,
} from '../../lib/connectedAccounts';
import {
  disconnectSteamAccount,
  getSteamConnectionStatus,
  startSteamConnection,
  syncSteamGames,
  updateSteamPrivacy,
} from '../../lib/steamService';
import type { SteamConnectionStatus } from '../../types/loreverse';

export interface SteamIntegrationCardProps {
  onStatusChange?: (status: SteamConnectionStatus | null) => void;
  initialStatusOverride?: SteamConnectionStatus | null;
  initialBusyOverride?: 'load' | 'connect' | 'sync' | 'unlink' | 'privacy' | null;
  initialErrorOverride?: string | null;
  isAuthenticatedOverride?: boolean;
}

function SteamGlyph() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11.98 2a10 10 0 0 0-9.78 7.93l5.3 2.19a2.84 2.84 0 0 1 1.6-.49l2.43-3.52v-.05a3.79 3.79 0 1 1 3.79 3.79h-.09l-3.47 2.48a2.85 2.85 0 0 1-5.64.59l-3.81-1.57A10 10 0 1 0 11.98 2Zm-3.7 13.73-1.22-.5a2.14 2.14 0 0 0 4.04.26 2.14 2.14 0 0 0-2.82-2.76l1.26.52a1.57 1.57 0 0 1-1.26 2.48Zm9.58-5.94a2.52 2.52 0 1 0-2.52 2.52 2.53 2.53 0 0 0 2.52-2.52Zm-4.42 0a1.9 1.9 0 1 1 1.9 1.9 1.9 1.9 0 0 1-1.9-1.9Z" />
    </svg>
  );
}

function formatSyncTimestamp(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SteamIntegrationCard({
  onStatusChange,
  initialStatusOverride,
  initialBusyOverride = null,
  initialErrorOverride = null,
  isAuthenticatedOverride,
}: SteamIntegrationCardProps) {
  const { authSession, isAuthenticated, language, t } = useApp();
  const effectiveAuthenticated = isAuthenticatedOverride ?? isAuthenticated;
  const hasOverride = initialStatusOverride !== undefined;

  const [status, setStatus] = useState<SteamConnectionStatus | null>(
    hasOverride ? initialStatusOverride : null,
  );
  const [busy, setBusy] = useState<'load' | 'connect' | 'sync' | 'unlink' | 'privacy' | null>(
    initialBusyOverride,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(initialErrorOverride);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const accessToken = authSession?.access_token ?? '';

  const applyStatus = useCallback(
    (next: SteamConnectionStatus | null) => {
      setStatus(next);
      onStatusChange?.(next);
    },
    [onStatusChange],
  );

  const refreshStatus = useCallback(async () => {
    if (hasOverride || !isAuthenticated || !accessToken) return;
    setBusy('load');
    setErrorMessage(null);
    try {
      const next = await getSteamConnectionStatus(accessToken, language);
      applyStatus(next);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.steam.errorTitle);
    } finally {
      setBusy(null);
    }
  }, [accessToken, applyStatus, hasOverride, isAuthenticated, language, t.steam.errorTitle]);

  useEffect(() => {
    if (!hasOverride && isAuthenticated && accessToken) {
      void refreshStatus();
    } else if (!hasOverride && !isAuthenticated) {
      applyStatus(null);
    }
  }, [accessToken, applyStatus, hasOverride, isAuthenticated, refreshStatus]);

  // Handle redirect-mode callback query params (`?steam=connected` / `?steam=error&reason=...`)
  useEffect(() => {
    if (typeof window === 'undefined' || hasOverride) return;
    const params = new URLSearchParams(window.location.search);
    const steamResult = params.get('steam');
    if (!steamResult) return;

    const reason = params.get('reason');
    const feedback = mapSteamCallbackMessage(steamResult, reason, language);
    setNotice(feedback);
    if (!feedback.ok) {
      setErrorMessage(feedback.text);
    }

    params.delete('steam');
    params.delete('reason');
    const remaining = params.toString();
    const cleanedUrl =
      window.location.pathname + (remaining ? `?${remaining}` : '') + window.location.hash;
    window.history.replaceState({}, '', cleanedUrl);

    if (steamResult === 'connected' && isAuthenticated && accessToken) {
      void refreshStatus();
    }
  }, [accessToken, hasOverride, isAuthenticated, language, refreshStatus]);

  // Handle popup postMessage callback securely with exact origin verification
  useEffect(() => {
    if (typeof window === 'undefined' || hasOverride) return;

    const handleMessage = (event: MessageEvent) => {
      const supabaseUrl =
        typeof import.meta !== 'undefined' && import.meta.env
          ? String(import.meta.env.VITE_SUPABASE_URL || '')
          : '';

      if (!isTrustedSteamCallbackOrigin(event.origin, window.location.origin, supabaseUrl)) {
        return;
      }
      if (popupRef.current && event.source !== popupRef.current) {
        return;
      }

      const payload = event.data as {
        type?: unknown;
        status?: unknown;
        reason?: unknown;
      } | null;
      if (
        !payload ||
        (payload.type !== 'STEAM_AUTH_RESULT' && payload.type !== 'loreverse:steam-auth')
      ) {
        return;
      }

      const cbStatus = typeof payload.status === 'string' ? payload.status : null;
      const cbReason = typeof payload.reason === 'string' ? payload.reason : null;
      const feedback = mapSteamCallbackMessage(cbStatus, cbReason, language);

      setNotice(feedback);
      setBusy(null);
      if (popupRef.current && !popupRef.current.closed) {
        try {
          popupRef.current.close();
        } catch {
          // Ignore cross-origin close restrictions
        }
      }
      popupRef.current = null;

      if (cbStatus === 'connected') {
        setErrorMessage(null);
        void refreshStatus();
      } else {
        setErrorMessage(feedback.text);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [hasOverride, language, refreshStatus]);

  const handleConnect = async () => {
    if (!accessToken || typeof window === 'undefined') return;
    setBusy('connect');
    setErrorMessage(null);
    setNotice(null);

    // Open blank popup synchronously inside the click handler so browsers do not block it
    // (critical when LOREVERSE runs inside an iframe where Steam cannot be framed).
    let popup: Window | null = null;
    try {
      popup = window.open('', 'loreverse_steam_openid', 'width=560,height=720,scrollbars=yes');
      popupRef.current = popup;
    } catch {
      popup = null;
      popupRef.current = null;
    }

    try {
      const flowMode = popup && !popup.closed ? 'popup' : 'redirect';
      const data = await startSteamConnection(
        accessToken,
        {
          returnOrigin: window.location.origin,
          flowMode,
        },
        language,
      );

      const safeRedirect = getSafeHttpUrl(data.url);
      if (!safeRedirect) {
        throw new Error('Invalid Steam OpenID redirect URL returned by server.');
      }

      if (popup && !popup.closed) {
        popup.location.href = safeRedirect;
        setBusy(null);
        return;
      }

      setNotice({ ok: true, text: t.steam.popupBlockedNotice });
      window.location.assign(safeRedirect);
    } catch (err) {
      if (popup && !popup.closed) {
        try {
          popup.close();
        } catch {
          // Ignore
        }
      }
      popupRef.current = null;
      setErrorMessage(err instanceof Error ? err.message : t.steam.errorTitle);
      setBusy(null);
    }
  };

  const handleSync = async () => {
    if (!accessToken) return;
    setBusy('sync');
    setErrorMessage(null);
    setNotice(null);
    try {
      const res = await syncSteamGames(accessToken, language);
      setNotice({
        ok: true,
        text: res.warning || t.steam.syncSuccess,
      });
      await refreshStatus();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.steam.errorTitle);
    } finally {
      setBusy(null);
    }
  };

  const handleTogglePrivacy = async () => {
    if (!accessToken || !status?.profile) return;
    const nextValue = !status.profile.showOnPublicProfile;
    setBusy('privacy');
    setErrorMessage(null);
    try {
      await updateSteamPrivacy(accessToken, nextValue, language);
      applyStatus({
        ...status,
        profile: {
          ...status.profile,
          showOnPublicProfile: nextValue,
        },
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.steam.errorTitle);
    } finally {
      setBusy(null);
    }
  };

  const handleDisconnect = async () => {
    if (!accessToken) return;
    setBusy('unlink');
    setErrorMessage(null);
    setNotice(null);
    try {
      await disconnectSteamAccount(accessToken, language);
      setConfirmDisconnect(false);
      setNotice({ ok: true, text: t.steam.disconnectSuccess });
      await refreshStatus();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.steam.errorTitle);
    } finally {
      setBusy(null);
    }
  };

  if (!effectiveAuthenticated) {
    return (
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
            <SteamGlyph />
          </span>
          <span>{t.steam.cardTitle}</span>
        </div>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">{t.steam.notSignedInDesc}</p>
      </section>
    );
  }

  const profile = status?.profile ?? null;
  const isLinked = Boolean(status?.linked && profile);
  const safeAvatarUrl = getSafeHttpUrl(profile?.avatarUrl);
  const safeProfileUrl = getSafeHttpUrl(profile?.profileUrl);
  const formattedPlaytime = formatPlaytimeMinutes(profile?.totalPlaytimeMinutes, language);
  const formattedSyncTime = formatSyncTimestamp(
    profile?.lastSyncedAt,
    language === 'mn' ? 'mn-MN' : 'en-US',
  );
  const recentGames = Array.isArray(profile?.recentlyPlayed) ? profile.recentlyPlayed : [];

  return (
    <section
      aria-label={t.steam.cardTitle}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4"
    >
      {/* Card Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          {isLinked && safeAvatarUrl ? (
            <img
              src={safeAvatarUrl}
              alt={profile?.personaName || 'Steam avatar'}
              className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover bg-[var(--bg-surface)]"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
              <SteamGlyph />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {t.steam.cardTitle}
              </h3>
              {isLinked ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>{t.steam.verifiedBadge}</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  {t.connectedAccounts.statusNotConnected}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t.steam.cardSubtitle}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isLinked ? (
            <>
              <button
                type="button"
                onClick={() => void handleSync()}
                disabled={busy !== null}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {busy === 'sync' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{busy === 'sync' ? t.steam.syncingButton : t.steam.refreshButton}</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmDisconnect((prev) => !prev)}
                disabled={busy !== null}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] disabled:opacity-50"
              >
                <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.steam.disconnectButton}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void handleConnect()}
              disabled={busy !== null}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {busy === 'connect' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{busy === 'connect' ? t.steam.connectingButton : t.steam.connectButton}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {busy === 'load' && !status && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-secondary)]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.steam.loadingText}</span>
        </div>
      )}

      {/* Error State + Retry */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2 text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-red-300">{t.steam.errorTitle}</p>
              <p className="mt-0.5 text-red-200/90">{errorMessage}</p>
            </div>
          </div>
          {!hasOverride && (
            <button
              type="button"
              onClick={() => void refreshStatus()}
              disabled={busy !== null}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 self-start rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25 disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>{t.steam.retryButton}</span>
            </button>
          )}
        </div>
      )}

      {/* Status Feedback Notice */}
      {notice && !errorMessage && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
            notice.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Not Connected State */}
      {!isLinked && busy !== 'load' && (
        <div className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {t.steam.notConnectedMessage}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.steam.notConnectedHint}</p>
        </div>
      )}

      {/* Connected State Details */}
      {isLinked && profile && (
        <div className="space-y-4">
          {/* Disconnect Confirmation Inline Panel */}
          {confirmDisconnect && (
            <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {t.steam.disconnectConfirmTitle}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.steam.disconnectConfirmDesc}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleDisconnect()}
                  disabled={busy !== null}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {busy === 'unlink' ? t.steam.disconnectingButton : t.steam.disconnectConfirmAccept}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(false)}
                  disabled={busy !== null}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {t.steam.disconnectConfirmCancel}
                </button>
              </div>
            </div>
          )}

          {/* Persona, SteamID64 & Profile Link */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--text-muted)]">{t.steam.cardTitle}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                {profile.personaName}
              </p>
              <p className="font-mono-num mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                {t.steam.steamIdLabel}: {profile.steamId64}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-[var(--text-muted)]">{t.steam.totalGamesLabel}</p>
              <p className="font-mono-num mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {typeof profile.totalGames === 'number'
                  ? profile.totalGames.toLocaleString()
                  : t.steam.unavailableValue}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-[var(--text-muted)]">{t.steam.totalPlaytimeLabel}</p>
              <p className="font-mono-num mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {formattedPlaytime ?? t.steam.unavailableValue}
              </p>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">{t.steam.lastSyncedLabel}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{formattedSyncTime ?? t.steam.neverSynced}</span>
                </p>
              </div>
              {safeProfileUrl && (
                <a
                  href={safeProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>{t.steam.openProfileLink}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Warnings for private profile or unconfigured Steam Web API key */}
          {!status?.apiConfigured && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--text-secondary)]">
              {t.steam.apiUnconfiguredNotice}
            </p>
          )}
          {status?.apiConfigured && profile.apiSyncStatus === 'private_profile' && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--text-secondary)]">
              {t.steam.privateProfileNotice}
            </p>
          )}

          {/* Recently Played Games */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {t.steam.recentlyPlayedTitle}
            </p>
            {recentGames.length === 0 ? (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {t.steam.recentlyPlayedEmpty}
              </p>
            ) : (
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {recentGames.slice(0, 6).map((game) => {
                  const iconSrc = getSafeHttpUrl(game.imgIconUrl);
                  const totalFmt = formatPlaytimeMinutes(game.playtimeForeverMinutes, language);
                  const recentFmt = formatPlaytimeMinutes(game.playtime2WeeksMinutes, language);
                  return (
                    <li
                      key={game.appid}
                      className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2.5"
                    >
                      {iconSrc ? (
                        <img
                          src={iconSrc}
                          alt={game.name}
                          className="h-8 w-8 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--bg-surface)] text-[var(--text-muted)]">
                          <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {game.name}
                        </p>
                        <p className="font-mono-num truncate text-[11px] text-[var(--text-muted)]">
                          {recentFmt ? `${t.steam.twoWeeksLabel}: ${recentFmt}` : null}
                          {recentFmt && totalFmt ? ' · ' : null}
                          {totalFmt ? `${t.steam.totalHoursLabel}: ${totalFmt}` : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Public Profile Visibility Toggle (Default false) */}
          <button
            type="button"
            role="switch"
            aria-checked={profile.showOnPublicProfile}
            onClick={() => void handleTogglePrivacy()}
            disabled={busy !== null}
            className="flex w-full items-start justify-between gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-left transition-colors duration-150 hover:border-[var(--accent-border)] disabled:opacity-50"
          >
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {t.steam.privacyToggleLabel}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">{t.steam.privacyToggleDesc}</p>
            </div>
            <span
              className={`mt-0.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${
                profile.showOnPublicProfile
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {profile.showOnPublicProfile ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{profile.showOnPublicProfile ? 'ON' : 'OFF'}</span>
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
