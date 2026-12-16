import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Snowflake,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../ui/Primitives';

function GoogleLogo() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    authLoading,
    oauthLoading,
    authConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    isSeasonalActive,
    t,
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  useEffect(() => {
    setErrorMessage(null);
    setVerificationSent(false);
  }, [authModalTab, authModalOpen]);

  const busy = authLoading || oauthLoading;

  const validate = (): boolean => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage(t.auth.validation.emailRequired);
      return false;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage(t.auth.validation.emailInvalid);
      return false;
    }
    if (!password) {
      setErrorMessage(t.auth.validation.passwordRequired);
      return false;
    }
    if (password.length < 6) {
      setErrorMessage(t.auth.validation.passwordMinLength);
      return false;
    }
    if (authModalTab === 'signup' && password !== confirmPassword) {
      setErrorMessage(t.auth.validation.passwordMismatch);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setVerificationSent(false);

    if (!validate()) return;

    if (authModalTab === 'signin') {
      const res = await signInWithEmail(email, password);
      if (!res.ok && res.error) {
        setErrorMessage(res.error);
      }
      return;
    }

    const res = await signUpWithEmail(email, password);
    if (!res.ok) {
      setErrorMessage(res.error ?? t.auth.notConfiguredDesc);
      return;
    }
    if (res.needsEmailConfirmation) {
      setVerificationSent(true);
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleGoogleClick = async () => {
    setErrorMessage(null);
    setVerificationSent(false);
    const res = await signInWithGoogle();
    if (!res.ok && res.error) {
      setErrorMessage(res.error);
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      title={authModalTab === 'signin' ? t.auth.modalSignInTitle : t.auth.modalSignUpTitle}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {isSeasonalActive && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--winter-gold-border)] bg-gradient-to-r from-[var(--winter-pine-soft)] via-[var(--bg-elevated)] to-[var(--winter-gold-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
            <Snowflake className="h-3.5 w-3.5 shrink-0 text-[var(--winter-gold)]" aria-hidden="true" />
            <span>{t.seasonal.authBannerTitle}</span>
          </div>
        )}

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label={t.auth.account}
          className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authModalTab === 'signin'}
            onClick={() => setAuthModalTab('signin')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
              authModalTab === 'signin'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.auth.signIn}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authModalTab === 'signup'}
            onClick={() => setAuthModalTab('signup')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
              authModalTab === 'signup'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.auth.signUp}
          </button>
        </div>

        {/* Unconfigured Supabase Warning */}
        {!authConfigured && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {t.auth.notConfiguredTitle}
              </p>
              <p className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">
                {t.auth.notConfiguredDesc}
              </p>
            </div>
          </div>
        )}

        {/* Email Verification Notice after Sign Up */}
        {verificationSent && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--status-success)]/40 bg-[var(--bg-elevated)] p-3 text-xs"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="font-semibold text-[var(--text-primary)]">
                {t.auth.emailVerifyTitle}
              </p>
              <p className="leading-relaxed text-[var(--text-secondary)]">
                {t.auth.emailVerifyDesc}
              </p>
              <button
                type="button"
                onClick={() => setAuthModalTab('signin')}
                className="font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {t.auth.signIn}
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={busy || !authConfigured}
          className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--accent-border)] hover:bg-[var(--bg-canvas)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {oauthLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
          ) : (
            <GoogleLogo />
          )}
          <span>{oauthLoading ? t.auth.googleLoading : t.auth.googleSignIn}</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
          <span className="px-3 text-xs text-[var(--text-muted)]">{t.auth.orContinueWith}</span>
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
        </div>

        {/* Email + Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor="auth-email-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.auth.emailLabel}
            </label>
            <div className="relative flex items-center">
              <Mail
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="auth-email-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                disabled={busy}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.auth.passwordLabel}
            </label>
            <div className="relative flex items-center">
              <Lock
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="auth-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete={authModalTab === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.passwordPlaceholder}
                disabled={busy}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {authModalTab === 'signup' && (
            <div>
              <label
                htmlFor="auth-confirm-password-input"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.auth.confirmPasswordLabel}
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="auth-confirm-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t.auth.confirmPasswordPlaceholder}
                  disabled={busy}
                  className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !authConfigured}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {authLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {authLoading
                ? authModalTab === 'signin'
                  ? t.auth.signingIn
                  : t.auth.signingUp
                : authModalTab === 'signin'
                  ? t.auth.signIn
                  : t.auth.signUp}
            </span>
          </button>
        </form>

        {/* Bottom Switch Hint */}
        <p className="pt-1 text-center text-xs text-[var(--text-secondary)]">
          {authModalTab === 'signin' ? t.auth.noAccountPrompt : t.auth.hasAccountPrompt}{' '}
          <button
            type="button"
            onClick={() => setAuthModalTab(authModalTab === 'signin' ? 'signup' : 'signin')}
            className="font-semibold text-[var(--accent-primary)] hover:underline"
          >
            {authModalTab === 'signin' ? t.auth.signUp : t.auth.signIn}
          </button>
        </p>
      </div>
    </Modal>
  );
}
