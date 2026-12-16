import React from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AuthModal } from './components/auth/AuthModal';
import { FloatingAiButton } from './components/ai/FloatingAiButton';
import { Header } from './components/layout/Header';
import { MobileBottomNavigation } from './components/layout/MobileBottomNavigation';
import { MobileDrawer } from './components/layout/MobileDrawer';
import { Sidebar } from './components/layout/Sidebar';
import { SnowfallOverlay } from './components/seasonal/SeasonalEffects';
import { SeasonalSettingsModal } from './components/seasonal/SeasonalSettingsModal';
import { Modal, SearchBar } from './components/ui/Primitives';
import { AppProvider, useApp } from './context/AppContext';
import { AccountMarketplacePage } from './pages/AccountMarketplacePage';
import { AchievementsPage } from './pages/AchievementsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CommunityPage } from './pages/CommunityPage';
import { FriendsPage } from './pages/FriendsPage';
import { GameDetailsPage } from './pages/GameDetailsPage';
import { GamesLibraryPage } from './pages/GamesLibraryPage';
import { GameStatisticsPage } from './pages/GameStatisticsPage';
import { GenshinBuildsPage } from './pages/GenshinBuildsPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { MarketplaceRequestsPage } from './pages/MarketplaceRequestsPage';
import { MongolAiPage } from './pages/MongolAiPage';
import { NewsUpdatesPage } from './pages/NewsUpdatesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PlayerProfilePage } from './pages/PlayerProfilePage';
import { PostListingPage } from './pages/PostListingPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { SearchFiltersPage } from './pages/SearchFiltersPage';

function MongolainGamesShell() {
  const {
    page,
    globalSearchOpen,
    setGlobalSearchOpen,
    globalSearchQuery,
    setGlobalSearchQuery,
    openSearchWithQuery,
    seasonalSettingsOpen,
    setSeasonalSettingsOpen,
    t,
  } = useApp();

  const renderPage = (): React.ReactNode => {
    switch (page) {
      case 'home':
        return <HomePage />;
      case 'games':
        return <GamesLibraryPage />;
      case 'game-details':
        return <GameDetailsPage />;
      case 'genshin-builds':
        return <GenshinBuildsPage />;
      case 'profile':
        return <PlayerProfilePage />;
      case 'public-profile':
        return <PublicProfilePage />;
      case 'leaderboard':
        return <LeaderboardPage />;
      case 'statistics':
        return <GameStatisticsPage />;
      case 'community':
        return <CommunityPage />;
      case 'marketplace':
        return <MarketplacePage />;
      case 'post-listing':
        return <PostListingPage />;
      case 'marketplace-requests':
        return <MarketplaceRequestsPage />;
      case 'account-marketplace':
        return <AccountMarketplacePage />;
      case 'mongol-ai':
        return <MongolAiPage />;
      case 'news':
        return <NewsUpdatesPage />;
      case 'search':
        return <SearchFiltersPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'friends':
        return <FriendsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header />

      <div className="mx-auto flex w-full max-w-[1760px] flex-1">
        <Sidebar />

        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pb-12 md:pt-7 lg:px-8 xl:px-10">
          <div className="mx-auto max-w-[1440px]">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderPage()}
            </motion.div>

            <footer className="mt-14 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)]">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span>MONGOLAIN GAMES</span>
                <span>{t.prototypeNotice}</span>
              </div>
            </footer>
          </div>
        </main>
      </div>

      <FloatingAiButton />
      <SnowfallOverlay />
      <MobileBottomNavigation />
      <MobileDrawer />

      <SeasonalSettingsModal
        open={seasonalSettingsOpen}
        onClose={() => setSeasonalSettingsOpen(false)}
      />

      <Modal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        title={t.nav.search}
      >
        <div className="space-y-4">
          <SearchBar
            value={globalSearchQuery}
            onChange={setGlobalSearchQuery}
            onSubmit={() => openSearchWithQuery(globalSearchQuery)}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openSearchWithQuery(globalSearchQuery)}
              className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t.controls.viewAll}
            </button>
          </div>
        </div>
      </Modal>

      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <MongolainGamesShell />
      </AppProvider>
    </MotionConfig>
  );
}
