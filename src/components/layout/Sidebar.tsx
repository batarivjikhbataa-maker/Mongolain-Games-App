import {
  Award,
  BarChart3,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Gamepad2,
  Home,
  KeyRound,
  MessageSquare,
  Newspaper,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageId, UserRole } from '../../types/loreverse';
import { WinterCrestIcon } from '../seasonal/SeasonalEffects';

export function Sidebar() {
  const {
    page,
    setPage,
    sidebarCollapsed,
    setSidebarCollapsed,
    previewRole,
    setPreviewRole,
    unreadCount,
    isSeasonalActive,
    t,
  } = useApp();

  const groups: {
    label: string;
    items: { id: PageId; label: string; icon: typeof Home; badge?: number }[];
  }[] = [
    {
      label: t.sidebarGroups.discover,
      items: [
        { id: 'home', label: t.nav.home, icon: Home },
        { id: 'mongol-ai', label: t.nav.mongolAi, icon: Bot },
        { id: 'games', label: t.nav.games, icon: Gamepad2 },
        { id: 'game-details', label: t.nav.gameDetails, icon: Compass },
        { id: 'search', label: t.nav.search, icon: Search },
      ],
    },
    {
      label: t.sidebarGroups.genshinMeta,
      items: [
        { id: 'genshin-builds', label: t.nav.genshinBuilds, icon: Sparkles },
        { id: 'statistics', label: t.nav.statistics, icon: BarChart3 },
        { id: 'news', label: t.nav.news, icon: Newspaper },
      ],
    },
    {
      label: t.sidebarGroups.socialMarket,
      items: [
        { id: 'leaderboard', label: t.nav.leaderboard, icon: Trophy },
        { id: 'community', label: t.nav.community, icon: MessageSquare },
        { id: 'marketplace', label: t.nav.marketplace, icon: ShoppingBag },
        { id: 'post-listing', label: t.nav.postListing, icon: PlusCircle },
        { id: 'marketplace-requests', label: t.nav.marketplaceRequests, icon: ClipboardList },
        { id: 'account-marketplace', label: t.nav.accountMarketplace, icon: KeyRound },
        { id: 'achievements', label: t.nav.achievements, icon: Award },
        { id: 'friends', label: t.nav.friends, icon: Users },
      ],
    },
    {
      label: t.sidebarGroups.accountGovernance,
      items: [
        { id: 'profile', label: t.nav.profile, icon: User },
        { id: 'notifications', label: t.nav.notifications, icon: Bell, badge: unreadCount },
        { id: 'admin', label: t.nav.admin, icon: ShieldCheck },
      ],
    },
  ];

  const roles: { id: UserRole; label: string }[] = [
    { id: 'viewer', label: t.controls.roleViewer },
    { id: 'moderator', label: t.controls.roleModerator },
    { id: 'editor', label: t.controls.roleEditor },
    { id: 'admin', label: t.controls.roleAdmin },
    { id: 'owner', label: t.controls.roleOwner },
  ];

  return (
    <aside
      aria-label="Sidebar Navigation"
      className={`hidden sm:flex shrink-0 flex-col border-r bg-[var(--bg-surface)] transition-[width] duration-200 ${
        isSeasonalActive ? 'border-[var(--winter-gold-border)]' : 'border-[var(--border-hairline)]'
      } ${
        sidebarCollapsed
          ? 'w-[72px]'
          : 'sm:w-[72px] lg:w-[228px] xl:w-[252px]'
      }`}
    >
      <div className="hidden lg:flex items-center justify-between border-b border-[var(--border-hairline)] px-3 py-3">
        {!sidebarCollapsed && (
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-[var(--text-muted)]">
            {isSeasonalActive && (
              <WinterCrestIcon className="h-3.5 w-3.5 text-[var(--winter-gold)] shrink-0" />
            )}
            <span>{isSeasonalActive ? t.seasonal.badgeLabel : t.sidebarGroups.discover}</span>
          </span>
        )}
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={
            sidebarCollapsed ? t.controls.expandSidebar : t.controls.collapseSidebar
          }
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {groups.map((group) => (
          <div key={group.label}>
            {!sidebarCollapsed && (
              <p className="hidden lg:block mb-1.5 px-2.5 text-[11px] font-semibold tracking-wide text-[var(--text-muted)]">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setPage(item.id)}
                      title={item.label}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      } ${sidebarCollapsed ? 'justify-center' : 'justify-center lg:justify-start'}`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          !active && isSeasonalActive && item.id === 'notifications'
                            ? 'text-[var(--winter-gold)]'
                            : ''
                        }`}
                        aria-hidden="true"
                      />
                      {!sidebarCollapsed && (
                        <span className="hidden lg:inline flex-1 truncate text-left">
                          {item.label}
                        </span>
                      )}
                      {!sidebarCollapsed && typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`hidden lg:inline font-mono-num text-xs ${
                            active ? 'text-white/90' : 'text-[var(--accent-primary)]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!sidebarCollapsed && (
        <div className="hidden lg:block border-t border-[var(--border-hairline)] p-3">
          <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
            {t.controls.rolePreview}
          </p>
          <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {roles.map((r) => {
              const active = previewRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setPreviewRole(r.id)}
                  className={`flex-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
