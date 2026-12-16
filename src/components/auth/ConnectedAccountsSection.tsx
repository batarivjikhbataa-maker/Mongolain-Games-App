import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { extractGoogleAccountStatus } from '../../lib/connectedAccounts';
import {
  SteamIntegrationCard,
  type SteamIntegrationCardProps,
} from '../steam/SteamIntegrationCard';

function GoogleBrandIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.08H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.74 8.01 22 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.3 13.76A5.99 5.99 0 0 1 6 12c0-.61.11-1.2.3-1.76V7.6H2.89A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.09 4.4l3.21-2.64z"
      />
      <path
        fill="#4285F4"
        d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.74 2 12 2 8.01 2 4.57 4.26 2.89 7.6l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
      />
    </svg>
  );
}

export interface ConnectedAccountsSectionProps {
  steamProps?: SteamIntegrationCardProps;
}

export function ConnectedAccountsSection({ steamProps }: ConnectedAccountsSectionProps) {
  const {
    isAuthenticated,
    authUser,
    oauthLoading,
    authLoading,
    linkGoogleAccount,
    signInWithGoogle,
    openAuthModal,
    t,
  } = useApp();

  const [googleError, setGoogleError] = useState<string | null>(null);
  const googleStatus = extractGoogleAccountStatus(isAuthenticated ? authUser : null);

  const handleLinkGoogle = async () => {
    setGoogleError(null);
    const res = await linkGoogleAccount();
    if (!res.ok && res.error) {
      setGoogleError(res.error);
    }
  };

  return (
    <section
      aria-label={t.connectedAccounts.sectionTitle}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {t.connectedAccounts.sectionTitle}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t.connectedAccounts.sectionSubtitle}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
          <Lock className="h-3 w-3 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.connectedAccounts.privacyProtectedNote}</span>
        </span>
      </div>

      {/* 1. Google Provider */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {googleStatus.connected && googleStatus.avatarUrl ? (
              <img
                src={googleStatus.avatarUrl}
                alt={googleStatus.displayName || 'Google avatar'}
                className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover bg-[var(--bg-surface)]"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <GoogleBrandIcon />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {t.connectedAccounts.googleTitle}
                </h3>
                {googleStatus.connected ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>{t.connectedAccounts.googleConnectedBadge}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                    {t.connectedAccounts.googleNotConnectedBadge}
                  </span>
                )}
              </div>

              <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                {!isAuthenticated
                  ? t.connectedAccounts.googleSignInRequired
                  : googleStatus.connected
                    ? `${googleStatus.displayName ? `${googleStatus.displayName} · ` : ''}${googleStatus.email ?? t.connectedAccounts.googleSignedInDesc}`
                    : t.connectedAccounts.googleLinkDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                >
                  {t.auth.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={oauthLoading || authLoading}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  <span>{t.auth.googleSignIn}</span>
                </button>
              </>
            ) : googleStatus.connected ? (
              <span className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {googleStatus.isPrimaryProvider
                  ? t.connectedAccounts.googlePrimaryNote
                  : t.connectedAccounts.googleConnectedBadge}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleLinkGoogle()}
                disabled={oauthLoading || authLoading}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {oauthLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <GoogleBrandIcon />
                )}
                <span>
                  {oauthLoading
                    ? t.connectedAccounts.googleLinking
                    : t.connectedAccounts.googleLinkBtn}
                </span>
              </button>
            )}
          </div>
        </div>

        {googleError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{googleError}</span>
          </div>
        )}
      </div>

      {/* 2. Steam Provider */}
      <SteamIntegrationCard {...steamProps} />

      {/* 3. Future Integrations */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {t.connectedAccounts.futureTitle}
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{t.connectedAccounts.futureDesc}</p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[t.connectedAccounts.discordLabel, t.connectedAccounts.twitchLabel].map((providerName) => (
            <div
              key={providerName}
              className="flex items-center justify-between rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5"
            >
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {providerName}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                {t.connectedAccounts.comingSoonBadge}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
