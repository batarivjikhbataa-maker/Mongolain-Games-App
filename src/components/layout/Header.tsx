import {
  Bell,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Search,
  Snowflake,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageId, ThemeMode } from '../../types/loreverse';
import { WinterCrestIcon } from '../seasonal/SeasonalEffects';
import { Dropdown } from '../ui/Primitives';

export function Header() {
  const {
    page,
    setPage,
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    unreadCount,
    setGlobalSearchOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    profile,
    authInitialized,
    authUser,
    authLoading,
    openAuthModal,
    signOut,
    isSeasonalActive,
    setSeasonalSettingsOpen,
    t,
  } = useApp();

  const primaryLinks: { id: PageId; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'games', label: t.nav.games },
    { id: 'genshin-builds', label: t.nav.genshinBuilds },
    { id: 'community', label: t.nav.community },
    { id: 'news', label: t.nav.news },
  ];

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'dark', label: t.controls.themeDark },
    { value: 'light', label: t.controls.themeLight },
    { value: 'system', label: t.controls.themeSystem },
  ];

  const ThemeIcon =
    themeMode === 'dark' ? Moon : themeMode === 'light' ? Sun : Monitor;

  const userDisplayLabel = authUser?.email || profile.username;

  const renderAccountControls = (mobileTopRow: boolean) =>
    !authInitialized ? null : authUser !== null ? (
      <div
        className={`items-center gap-1.5 sm:gap-2 ${
          mobileTopRow ? 'flex sm:hidden' : 'hidden sm:flex'
        }`}
      >
        <button
          type="button"
          onClick={() => setPage('profile')}
          aria-label={t.nav.profile}
          title={userDisplayLabel}
          className={`flex h-10 items-center justify-center gap-2 rounded-lg border px-3 sm:px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
            page === 'profile'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <User className="h-[18px] w-[18px] sm:h-4 sm:w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="hidden sm:inline max-w-[120px] xl:max-w-[150px] truncate">
            {profile.username || userDisplayLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void signOut()}
          disabled={authLoading}
          aria-label={t.auth.signOut}
          title={t.auth.signOut}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          {authLoading ? (
            <Loader2 className="h-[18px] w-[18px] sm:h-3.5 sm:w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-[18px] w-[18px] sm:h-3.5 sm:w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{t.auth.signOut}</span>
        </button>
      </div>
    ) : (
      <div
        className={`items-center gap-1.5 sm:gap-2 ${
          mobileTopRow ? 'flex sm:hidden' : 'hidden sm:flex'
        }`}
      >
        <button
          type="button"
          onClick={() => openAuthModal('signin')}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          <LogIn className="h-[18px] w-[18px] sm:h-3.5 sm:w-3.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.auth.signIn}</span>
        </button>

        <button
          type="button"
          onClick={() => openAuthModal('signup')}
          className="hidden sm:flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.auth.signUp}</span>
        </button>
      </div>
    );

  return (
    <header
      className={`sticky top-0 z-30 border-b bg-[var(--bg-overlay)] backdrop-blur-md sm:h-16 ${
        isSeasonalActive ? 'border-[var(--winter-gold-border)]' : 'border-[var(--border-hairline)]'
      }`}
    >
      <div className="mx-auto flex max-w-[1760px] flex-col gap-1.5 px-3 py-2 sm:h-full sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 sm:py-0 lg:px-6">
        {/* Zone 1: Tablet Drawer Trigger + Brand Wordmark (+ Mobile Account Row) */}
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              aria-label={t.nav.more}
              className="hidden sm:flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setPage('home')}
              className="inline-flex items-center gap-1.5 font-display text-[17px] sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 hover:text-[var(--accent-primary)] transition-colors duration-150"
            >
              {isSeasonalActive && (
                <WinterCrestIcon className="h-4 w-4 text-[var(--winter-gold)] shrink-0" />
              )}
              <span>
                MONGOLAIN <span className="text-[var(--accent-primary)]">GAMES</span>
              </span>
            </button>
          </div>

          {renderAccountControls(true)}
        </div>

        {/* Zone 2: Primary Desktop & Laptop Navigation */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex min-w-0 items-center gap-3 xl:gap-6 text-[13px] xl:text-sm font-medium"
        >
          {primaryLinks.map((link) => {
            const active = page === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setPage(link.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[var(--accent-primary)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utility & Account Controls */}
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
            aria-expanded={mobileDrawerOpen}
            aria-label={mobileDrawerOpen ? t.controls.close : t.nav.more}
            className={`flex sm:hidden h-11 min-w-[46px] items-center justify-center rounded-lg border px-2.5 transition-colors duration-150 shrink-0 ${
              mobileDrawerOpen
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setGlobalSearchOpen(true)}
            aria-label={t.controls.quickSearch}
            className="flex h-11 sm:h-10 flex-1 sm:flex-none sm:w-10 xl:w-auto items-center justify-center xl:gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors duration-150"
          >
            <Search className="h-[18px] w-[18px] sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">{t.controls.quickSearch}</span>
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'mn' : 'en')}
            aria-label={t.controls.language}
            className="flex h-11 sm:h-10 flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 sm:px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 transition-colors duration-150"
          >
            <Globe className="h-[18px] w-[18px] sm:h-3.5 sm:w-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span className="font-mono-num">{language.toUpperCase()}</span>
          </button>

          <div className="hidden xl:block">
            <Dropdown
              value={themeMode}
              options={themeOptions}
              onChange={(val) => setThemeMode(val as ThemeMode)}
              align="right"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setThemeMode(
                themeMode === 'dark' ? 'light' : themeMode === 'light' ? 'system' : 'dark',
              )
            }
            aria-label={t.controls.theme}
            className="flex xl:hidden h-11 sm:h-10 flex-1 sm:flex-none sm:w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <ThemeIcon className="h-[18px] w-[18px] sm:h-4 sm:w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSeasonalSettingsOpen(true)}
            aria-label={t.seasonal.settingsBtn}
            title={t.seasonal.settingsBtn}
            className={`flex h-11 sm:h-10 flex-1 sm:flex-none sm:w-10 items-center justify-center rounded-lg border transition-colors duration-150 ${
              isSeasonalActive
                ? 'border-[var(--winter-gold-border)] bg-[var(--winter-gold-soft)] text-[var(--winter-gold)] hover:border-[var(--winter-gold)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Snowflake className="h-[18px] w-[18px] sm:h-4 sm:w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setPage('notifications')}
            aria-label={t.nav.notifications}
            className={`relative flex h-11 sm:h-10 flex-1 sm:flex-none sm:min-w-[40px] items-center justify-center gap-1 rounded-lg border px-2 sm:px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors duration-150 ${
              isSeasonalActive
                ? 'border-[var(--winter-gold-border)] bg-[var(--bg-surface)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
            }`}
          >
            <Bell
              className={`h-[18px] w-[18px] sm:h-4 sm:w-4 shrink-0 ${isSeasonalActive ? 'text-[var(--winter-gold)]' : ''}`}
              aria-hidden="true"
            />
            {isSeasonalActive && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--winter-pine)] text-[9px] text-white"
              >
                ✦
              </span>
            )}
            {unreadCount > 0 && (
              <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)]">
                {unreadCount}
              </span>
            )}
          </button>

          {renderAccountControls(false)}
        </div>
      </div>
    </header>
  );
}
