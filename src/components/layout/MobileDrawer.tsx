import {
  Award,
  BarChart3,
  Bell,
  Bot,
  ClipboardList,
  Compass,
  Gamepad2,
  Home,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Newspaper,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageId, ThemeMode, UserRole } from '../../types/loreverse';
import { SeasonalPreferencesControls } from '../seasonal/SeasonalSettingsModal';

export function MobileDrawer() {
  const {
    mobileDrawerOpen,
    setMobileDrawerOpen,
    page,
    setPage,
    themeMode,
    setThemeMode,
    language,
    setLanguage,
    previewRole,
    setPreviewRole,
    unreadCount,
    isAuthenticated,
    authUser,
    profile,
    authLoading,
    oauthLoading,
    openAuthModal,
    signInWithGoogle,
    signOut,
    t,
  } = useApp();

  if (!mobileDrawerOpen) return null;

  const drawerPages: { id: PageId; label: string; icon: typeof Compass; badge?: number }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'mongol-ai', label: t.nav.mongolAi, icon: Bot },
    { id: 'games', label: t.nav.games, icon: Gamepad2 },
    { id: 'game-details', label: t.nav.gameDetails, icon: Compass },
    { id: 'genshin-builds', label: t.nav.genshinBuilds, icon: Sparkles },
    { id: 'leaderboard', label: t.nav.leaderboard, icon: Trophy },
    { id: 'statistics', label: t.nav.statistics, icon: BarChart3 },
    { id: 'community', label: t.nav.community, icon: MessageSquare },
    { id: 'marketplace', label: t.nav.marketplace, icon: ShoppingBag },
    { id: 'post-listing', label: t.nav.postListing, icon: PlusCircle },
    { id: 'marketplace-requests', label: t.nav.marketplaceRequests, icon: ClipboardList },
    { id: 'account-marketplace', label: t.nav.accountMarketplace, icon: KeyRound },
    { id: 'news', label: t.nav.news, icon: Newspaper },
    { id: 'search', label: t.nav.search, icon: Search },
    { id: 'achievements', label: t.nav.achievements, icon: Award },
    { id: 'friends', label: t.nav.friends, icon: Users },
    { id: 'notifications', label: t.nav.notifications, icon: Bell, badge: unreadCount },
    { id: 'profile', label: t.nav.profile, icon: User },
    { id: 'admin', label: t.nav.admin, icon: ShieldCheck },
  ];

  const themes: { id: ThemeMode; label: string }[] = [
    { id: 'dark', label: t.controls.themeDark },
    { id: 'light', label: t.controls.themeLight },
    { id: 'system', label: t.controls.themeSystem },
  ];

  const roles: { id: UserRole; label: string }[] = [
    { id: 'viewer', label: t.controls.roleViewer },
    { id: 'moderator', label: t.controls.roleModerator },
    { id: 'editor', label: t.controls.roleEditor },
    { id: 'admin', label: t.controls.roleAdmin },
    { id: 'owner', label: t.controls.roleOwner },
  ];

  return (
    <div
      className="fixed inset-0 z-50 hidden sm:flex lg:hidden flex-col justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.more}
      onClick={(e) => {
        if (e.target === e.currentTarget) setMobileDrawerOpen(false);
      }}
    >
      <div className="mx-auto w-full max-w-2xl max-h-[84vh] overflow-y-auto rounded-t-3xl border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pb-8 pt-3 sm:px-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-hairline)]" />

        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
          <span className="font-display text-base font-semibold text-[var(--text-primary)]">
            LORE<span className="text-[var(--accent-primary)]">VERSE</span>
          </span>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label={t.controls.close}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile / Tablet Account Section */}
        <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
          {isAuthenticated ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setPage('profile')}
                className="flex min-w-0 items-center gap-3 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <User className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {profile.username}
                  </p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {authUser?.email || profile.email}
                  </p>
                </div>
              </button>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => setPage('profile')}
                  className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                >
                  {t.nav.profile}
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  disabled={authLoading}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-primary)] disabled:opacity-50"
                >
                  {authLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{t.auth.signOut}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <LogIn className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t.auth.signIn}</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.auth.signUp}</span>
              </button>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={oauthLoading || authLoading}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
              >
                {oauthLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />}
                <span>{oauthLoading ? t.auth.googleLoading : t.auth.googleSignIn}</span>
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {drawerPages.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPage(item.id)}
                className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-4 border-t border-[var(--border-hairline)] pt-4">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
              {t.controls.theme}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {themes.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeMode(th.id)}
                  className={`min-h-[42px] rounded-lg border text-xs font-medium ${
                    themeMode === th.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                {t.controls.language}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['en', 'mn'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`min-h-[42px] rounded-lg border text-xs font-semibold ${
                      language === lang
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                {t.controls.rolePreview}
              </p>
              <div className="flex flex-wrap gap-1">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setPreviewRole(r.id)}
                    className={`min-h-[42px] rounded-lg border px-1.5 text-[11px] font-medium ${
                      previewRole === r.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
              {t.seasonal.settingsBtn}
            </p>
            <SeasonalPreferencesControls compact />
          </div>
        </div>
      </div>
    </div>
  );
}
