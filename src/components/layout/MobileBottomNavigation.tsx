import { Gamepad2, Home, Menu, ShoppingBag, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageId } from '../../types/loreverse';

export function MobileBottomNavigation() {
  const { page, setPage, mobileDrawerOpen, setMobileDrawerOpen, t } = useApp();

  const tabs: { id: PageId | 'drawer'; label: string; icon: typeof Home }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'games', label: t.nav.games, icon: Gamepad2 },
    { id: 'genshin-builds', label: t.nav.genshinBuilds, icon: Sparkles },
    { id: 'marketplace', label: t.nav.marketplace, icon: ShoppingBag },
    { id: 'drawer', label: t.nav.more, icon: Menu },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-overlay)] backdrop-blur-md sm:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.id === 'drawer' ? mobileDrawerOpen : page === tab.id && !mobileDrawerOpen;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'drawer') {
                  setMobileDrawerOpen(!mobileDrawerOpen);
                } else {
                  setPage(tab.id);
                }
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition-colors duration-150 ${
                active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-[72px] truncate text-[10px] font-medium">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
