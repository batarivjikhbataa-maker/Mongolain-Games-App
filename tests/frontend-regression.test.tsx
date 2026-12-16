import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../src/App';
import { AuthModal } from '../src/components/auth/AuthModal';
import { NotificationItem } from '../src/components/cards/DomainCards';
import { MediaVisual } from '../src/components/ui/MediaVisual';
import { AppProvider } from '../src/context/AppContext';
import { translations } from '../src/i18n/translations';
import { ACCOUNT_SUPPORTED_GAMES } from '../src/lib/marketplaceSecurity';
import { AccountMarketplacePage } from '../src/pages/AccountMarketplacePage';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';
import { GenshinBuildsPage } from '../src/pages/GenshinBuildsPage';
import { MarketplacePage } from '../src/pages/MarketplacePage';
import { MongolAiPage } from '../src/pages/MongolAiPage';
import { NotificationsPage } from '../src/pages/NotificationsPage';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
  };
}

const memoryStorage = createMemoryStorage();

function setupBrowserEnv(hash = '', innerWidth = 1280) {
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: memoryStorage,
    location: { hash, origin: 'https://loreverse.mn' },
    innerWidth,
    matchMedia: () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }),
    addEventListener() {},
    removeEventListener() {},
  };
}

describe('Frontend Regression & Rendering Tests', () => {
  beforeEach(() => {
    memoryStorage.clear();
    setupBrowserEnv();
  });

  it('keeps EN and MN translation dictionaries aligned across key namespaces', () => {
    const enKeys = Object.keys(translations.en).sort();
    const mnKeys = Object.keys(translations.mn).sort();
    assert.deepEqual(mnKeys, enKeys);

    assert.equal(translations.en.controls.markRead, 'Mark read');
    assert.equal(translations.mn.controls.markRead, 'Уншсан');
    assert.ok(translations.en.seasonal.adminChallengeGoalMn.length > 0);
    assert.ok(translations.mn.seasonal.adminChallengeGoalMn.length > 0);
    assert.ok(translations.en.nav.mongolAi.includes('Mongol AI'));
    assert.ok(translations.mn.nav.mongolAi.includes('Mongol AI'));
    assert.ok(translations.en.auth.signIn.length > 0);
    assert.ok(translations.mn.auth.signOut.length > 0);
  });

  it('renders full App shell with header, collapsible sidebar, floating Site AI, snowfall overlay, and no mobile bottom nav', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    assert.ok(html.includes('MONGOLAIN'));
    assert.ok(html.includes('GAMES'));
    assert.ok(html.includes('Mongol AI'));
    assert.ok(html.includes('pointer-events-none'));
    assert.ok(html.includes('lg:hidden'));
    assert.equal(html.includes('Mobile Bottom Navigation'), false);
  });

  it('renders Genshin Builds, Marketplace, Account Marketplace, Mongol AI, Notifications, and Admin Dashboard cleanly', () => {
    const genshinHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(GenshinBuildsPage)),
    );
    assert.ok(genshinHtml.includes('Kazuha') || genshinHtml.includes('эх сурвалжаар баталгаажсан билд алга'));
    assert.ok(
      genshinHtml.replace(/&amp;/g, '&').includes(translations.mn.genshin.title) || genshinHtml.replace(/&amp;/g, '&').includes(translations.en.genshin.title),
    );

    const marketHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(MarketplacePage)),
    );
    assert.ok((marketHtml.includes(translations.en.marketSystem.hubFeaturedTitle) || marketHtml.includes(translations.mn.marketSystem.hubFeaturedTitle)));

    const accountMarketHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(AccountMarketplacePage)),
    );
    assert.ok((accountMarketHtml.includes(translations.en.marketSystem.accountMarketTitle) || accountMarketHtml.includes(translations.mn.marketSystem.accountMarketTitle)));
    for (const supportedGame of ACCOUNT_SUPPORTED_GAMES) {
      assert.ok(accountMarketHtml.includes(supportedGame));
    }

    const aiHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(MongolAiPage)),
    );
    assert.ok(aiHtml.includes('5 / 5'));
    assert.ok((aiHtml.includes(translations.en.mongolAi.signInToSave) || aiHtml.includes(translations.mn.mongolAi.signInToSave)));

    const notificationsHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(NotificationsPage)),
    );
    assert.ok((notificationsHtml.includes(translations.en.notifications.title) || notificationsHtml.includes(translations.mn.notifications.title)));
    assert.ok((notificationsHtml.includes(translations.en.controls.markRead) || notificationsHtml.includes(translations.mn.controls.markRead)));

    // Default viewer role shows restricted access notice in AdminDashboardPage
    const adminViewerHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(AdminDashboardPage)),
    );
    assert.ok((adminViewerHtml.includes(translations.en.admin.restrictedTitle) || adminViewerHtml.includes(translations.mn.admin.restrictedTitle)));
  });

  it('renders NotificationItem with accessible Mark read label and MediaVisual with both image & SVG fallback', () => {
    const notifHtml = renderToStaticMarkup(
      React.createElement(
        AppProvider,
        null,
        React.createElement(NotificationItem, {
          item: {
            id: 'n-test',
            type: 'system',
            title: { en: 'Build Approved', mn: 'Билд батлагдлаа' },
            message: { en: 'Ready for visitors', mn: 'Нийтэд харагдаж байна' },
            timestamp: '1m ago',
            read: false,
          },
          onRead: () => {},
          onDismiss: () => {},
        }),
      ),
    );
    assert.ok(notifHtml.includes(translations.mn.controls.markRead) || notifHtml.includes(translations.en.controls.markRead));

    const imageVisualHtml = renderToStaticMarkup(
      React.createElement(MediaVisual, {
        src: 'https://cdn.example.com/banner.jpg',
        alt: 'Winter Festival',
        title: 'Winter Festival',
      }),
    );
    assert.ok(imageVisualHtml.includes('<img'));
    assert.ok(imageVisualHtml.includes('https://cdn.example.com/banner.jpg'));
    assert.ok(imageVisualHtml.includes('referrerPolicy="no-referrer"'));

    const fallbackVisualHtml = renderToStaticMarkup(
      React.createElement(MediaVisual, {
        alt: 'Missing asset fallback',
        title: 'Pyro Build Card',
        element: 'Pyro',
      }),
    );
    assert.equal(fallbackVisualHtml.includes('<img'), false);
    assert.ok(fallbackVisualHtml.includes('<svg'));
    assert.ok(fallbackVisualHtml.includes('Pyro Build Card'));
  });

  it('renders hash routes and mobile viewport state safely without hydration or DOM crashes', () => {
    setupBrowserEnv('#/mongol-ai', 375);
    const mobileAiHtml = renderToStaticMarkup(React.createElement(App));
    assert.ok(mobileAiHtml.includes(translations.mn.mongolAi.title) || mobileAiHtml.includes(translations.en.mongolAi.title));

    setupBrowserEnv('#/account-marketplace', 390);
    const mobileAccountHtml = renderToStaticMarkup(React.createElement(App));
    assert.ok(mobileAccountHtml.includes(translations.en.marketSystem.accountMarketTitle) || mobileAccountHtml.includes(translations.mn.marketSystem.accountMarketTitle));

    const authClosedHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(AuthModal)),
    );
    assert.equal(authClosedHtml, '');
  });

  it('preserves MobileDrawer, Header, Sidebar, and SeasonalAdminPanel responsive & RBAC wiring', () => {
    const mobileDrawerSrc = readFileSync(
      join(process.cwd(), 'src', 'components', 'layout', 'MobileDrawer.tsx'),
      'utf8',
    );
    const seasonalAdminSrc = readFileSync(
      join(process.cwd(), 'src', 'components', 'seasonal', 'SeasonalAdminPanel.tsx'),
      'utf8',
    );
    const headerSrc = readFileSync(
      join(process.cwd(), 'src', 'components', 'layout', 'Header.tsx'),
      'utf8',
    );
    const sidebarSrc = readFileSync(
      join(process.cwd(), 'src', 'components', 'layout', 'Sidebar.tsx'),
      'utf8',
    );

    assert.ok(mobileDrawerSrc.includes("id: 'mongol-ai'"));
    assert.ok(mobileDrawerSrc.includes('signOut'));
    assert.ok(mobileDrawerSrc.includes("'owner'"));
    assert.ok(seasonalAdminSrc.includes('adminChallengeGoalMn'));
    assert.ok(headerSrc.includes('openAuthModal'));
    assert.ok(headerSrc.includes('signOut'));
    const mobileMenuPos = headerSrc.indexOf('setMobileDrawerOpen(!mobileDrawerOpen)', headerSrc.indexOf('Zone 3'));
    const searchPos = headerSrc.indexOf('setGlobalSearchOpen(true)');
    assert.ok(mobileMenuPos !== -1 && searchPos !== -1 && mobileMenuPos < searchPos);
    assert.ok(sidebarSrc.includes('setMobileDrawerOpen(false)'));
    assert.ok(sidebarSrc.includes('Сан дахь статистик'));
    assert.ok(sidebarSrc.includes('Genshin билдүүд'));
  });
});
