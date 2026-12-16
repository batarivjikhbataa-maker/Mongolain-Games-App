import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { initialMarketplaceStore, type MarketplaceStoreState } from '../src/data/marketplaceSeed';
import {
  initialGames,
  initialGenshinBuilds,
  initialNews,
} from '../src/data/prototypeData';
import {
  askAdminAi,
  askMongolAi,
  buildRealAdminSnapshot,
  GUEST_DAILY_AI_LIMIT,
  loadAiTelemetry,
  loadGuestQuota,
  loadUserConversations,
  saveUserConversations,
  syncUserConversationsFromSupabase,
} from '../src/lib/aiService';
import {
  createListingInRepo,
  createRequestInRepo,
  deleteListingInRepo,
  deleteRequestInRepo,
  moderateListingInRepo,
  moderateRequestInRepo,
  reportMarketplaceTargetInRepo,
  resolveReportInRepo,
  respondToOfferInRepo,
  sendMarketplaceOfferInRepo,
  toggleListingActiveInRepo,
  toggleRequestActiveInRepo,
  toggleUserRestrictionInRepo,
  updateListingInRepo,
  updateRequestInRepo,
  type RepoActor,
} from '../src/lib/marketplaceRepo';
import {
  isListingExpired,
  parseExpirationTimestamp,
  sanitizeImageUrl,
  validateListingInput,
  validateNoSensitiveCredentials,
} from '../src/lib/marketplaceSecurity';
import { getRolePermissions, resolveEffectiveRole } from '../src/lib/rbac';
import type { User } from '@supabase/supabase-js';
import type { AiConversation, AccessRole } from '../src/types/loreverse';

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

function installMockWindow() {
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: memoryStorage,
    location: { hash: '' },
    innerWidth: 1280,
  };
}

function futureDateString(daysAhead = 14): string {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function pastDateString(daysBack = 5): string {
  const d = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

const sellerActor: RepoActor = {
  userId: 'user-seller-1',
  username: 'TengisSeller',
  handle: '@tengis',
  role: 'viewer',
  isAuthenticated: true,
};

const otherViewerActor: RepoActor = {
  userId: 'user-other-2',
  username: 'BataaBuyer',
  handle: '@bataa',
  role: 'viewer',
  isAuthenticated: true,
};

const moderatorActor: RepoActor = {
  userId: 'user-mod-1',
  username: 'ModSaruul',
  handle: '@saruul_mod',
  role: 'moderator',
  isAuthenticated: true,
};

const editorActor: RepoActor = {
  userId: 'user-editor-1',
  username: 'EditorEnkh',
  handle: '@enkh_ed',
  role: 'editor',
  isAuthenticated: true,
};

const adminActor: RepoActor = {
  userId: 'user-admin-1',
  username: 'AdminTemuulen',
  handle: '@temuulen_admin',
  role: 'admin',
  isAuthenticated: true,
};

const ownerActor: RepoActor = {
  userId: 'user-owner-1',
  username: 'OwnerBatar',
  handle: '@owner_batar',
  role: 'owner',
  isAuthenticated: true,
};

describe('Backend & Repository Integration Tests', () => {
  beforeEach(() => {
    memoryStorage.clear();
    installMockWindow();
  });

  describe('Security & Input Validation', () => {
    it('blocks sensitive credential leakage in EN and MN', () => {
      assert.ok(
        validateNoSensitiveCredentials(['AR60 account password: mySecret123'], 'en'),
      );
      assert.ok(
        validateNoSensitiveCredentials(['OTP code: 482910'], 'en'),
      );
      assert.ok(
        validateNoSensitiveCredentials(['Нууц үг: secret999 багтсан'], 'mn'),
      );
      assert.equal(
        validateNoSensitiveCredentials(['AR 60 C2 Furina + R1 Neuvillette Asia'], 'en'),
        null,
      );
    });

    it('sanitizes image URLs and blocks dangerous schemes', () => {
      assert.equal(
        sanitizeImageUrl('https://cdn.example.com/shot.png'),
        'https://cdn.example.com/shot.png',
      );
      assert.equal(
        sanitizeImageUrl('/src/assets/images/game_genshin_teyvat_1797157449585.jpg'),
        '/src/assets/images/game_genshin_teyvat_1797157449585.jpg',
      );
      assert.equal(
        sanitizeImageUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='),
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
      );
      assert.equal(sanitizeImageUrl('javascript:alert(1)'), null);
      assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), null);
      assert.equal(sanitizeImageUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
    });

    it('parses YYYY-MM-DD expirations as end-of-day UTC so today listings do not prematurely expire', () => {
      const today = new Date().toISOString().slice(0, 10);
      assert.equal(parseExpirationTimestamp(today), Date.parse(`${today}T23:59:59.999Z`));
      assert.equal(isListingExpired(today), false);
      assert.equal(isListingExpired(pastDateString(2)), true);
      assert.equal(isListingExpired(futureDateString(7)), false);
    });

    it('requires serverRegion and accountLevel for account listings', () => {
      const err = validateListingInput(
        {
          category: 'account',
          title: 'Genshin AR60 Account',
          description: 'Well-maintained Asia account with multiple 5-stars.',
          gameName: 'Genshin Impact',
          price: 450000,
          currency: 'MNT',
          imageUrls: [],
          contactMethod: 'Discord: @seller',
          expiresAt: futureDateString(10),
        },
        'en',
      );
      assert.ok(err && err.includes('Server / Region'));
    });
  });

  describe('Marketplace Listings, Images, Requests, Offers, Reports & Restrictions', () => {
    it('supports listing creation, editing with image sync, toggle active, and deletion with RBAC ownership enforcement', async () => {
      let store: MarketplaceStoreState = structuredClone(initialMarketplaceStore);

      const rejectedBadUrl = await createListingInRepo(
        store,
        sellerActor,
        {
          category: 'account',
          title: 'Genshin Asia AR59 Account',
          description: 'Includes Arlecchino C1 + Furina + Signature weapons.',
          gameName: 'Genshin Impact',
          price: 380000,
          currency: 'MNT',
          imageUrls: ['javascript:alert(1)'],
          contactMethod: 'Discord @tengis',
          expiresAt: futureDateString(14),
          serverRegion: 'Asia',
          accountLevel: 'AR 59',
        },
        'en',
      );
      assert.equal(rejectedBadUrl.ok, false);

      const created = await createListingInRepo(
        store,
        sellerActor,
        {
          category: 'account',
          title: 'Genshin Asia AR59 Account',
          description: 'Includes Arlecchino C1 + Furina + Signature weapons.',
          gameName: 'Genshin Impact',
          price: 380000,
          currency: 'MNT',
          imageUrls: [
            'https://cdn.example.com/one.png',
            'https://cdn.example.com/two.webp',
          ],
          contactMethod: 'Discord @tengis',
          expiresAt: futureDateString(14),
          serverRegion: 'Asia',
          accountLevel: 'AR 59',
          accountRank: 'Spiral 36*',
          characterSkinDetails: 'Arlecchino C1, Furina',
          saleStatus: 'available',
        },
        'en',
      );

      assert.equal(created.ok, true);
      assert.ok(created.listing);
      assert.equal(created.listing.moderationStatus, 'pending');
      assert.equal(created.listing.images.length, 2);
      assert.deepEqual(
        created.listing.images.map((im) => im.url),
        ['https://cdn.example.com/one.png', 'https://cdn.example.com/two.webp'],
      );
      store = created.nextStore;
      const listingId = created.listing.id;

      // Non-owner viewer cannot edit or delete
      const hijackedEdit = await updateListingInRepo(
        store,
        otherViewerActor,
        listingId,
        {
          category: 'account',
          title: 'Hijacked Title',
          description: 'Should fail for unrelated viewer.',
          gameName: 'Genshin Impact',
          price: 1,
          currency: 'MNT',
          imageUrls: [],
          contactMethod: 'Discord @attacker',
          expiresAt: futureDateString(14),
          serverRegion: 'Asia',
          accountLevel: 'AR 59',
        },
        'en',
      );
      assert.equal(hijackedEdit.ok, false);

      const hijackedToggle = await toggleListingActiveInRepo(store, otherViewerActor, listingId);
      assert.equal(hijackedToggle.ok, false);

      const hijackedDelete = await deleteListingInRepo(store, otherViewerActor, listingId);
      assert.equal(hijackedDelete.ok, false);

      // Owner edits listing and synchronizes image list
      const ownerEdit = await updateListingInRepo(
        store,
        sellerActor,
        listingId,
        {
          category: 'account',
          title: 'Genshin Asia AR60 Updated',
          description: 'Updated AR60 description with new screenshots.',
          gameName: 'Genshin Impact',
          price: 420000,
          currency: 'MNT',
          imageUrls: ['https://cdn.example.com/three.jpg'],
          contactMethod: 'Discord @tengis',
          expiresAt: futureDateString(20),
          serverRegion: 'Asia',
          accountLevel: 'AR 60',
          saleStatus: 'reserved',
        },
        'en',
      );
      assert.equal(ownerEdit.ok, true);
      store = ownerEdit.nextStore;
      const edited = store.listings.find((l) => l.id === listingId)!;
      assert.equal(edited.title, 'Genshin Asia AR60 Updated');
      assert.equal(edited.price, 420000);
      assert.equal(edited.images.length, 1);
      assert.equal(edited.images[0].url, 'https://cdn.example.com/three.jpg');

      // Owner toggles inactive then active
      const toggled = await toggleListingActiveInRepo(store, sellerActor, listingId);
      assert.equal(toggled.ok, true);
      store = toggled.nextStore;
      assert.equal(store.listings.find((l) => l.id === listingId)!.isActive, false);

      // Staff (editor) can moderate & feature listing
      store = moderateListingInRepo(store, editorActor, listingId, {
        moderationStatus: 'approved',
        isFeatured: true,
        isActive: true,
      });
      const moderated = store.listings.find((l) => l.id === listingId)!;
      assert.equal(moderated.moderationStatus, 'approved');
      assert.equal(moderated.isFeatured, true);

      // Viewer cannot moderate
      const viewerModAttempt = moderateListingInRepo(store, otherViewerActor, listingId, {
        moderationStatus: 'rejected',
      });
      assert.equal(
        viewerModAttempt.listings.find((l) => l.id === listingId)!.moderationStatus,
        'approved',
      );

      // Send offer -> delete listing cascades offers for that listing
      const offerRes = await sendMarketplaceOfferInRepo(
        store,
        otherViewerActor,
        {
          targetType: 'listing',
          targetId: listingId,
          priceOffer: 400000,
          currency: 'MNT',
          message: 'Interested in buying this AR60 account.',
          contactMethod: 'Telegram @bataa',
        },
        'en',
      );
      assert.equal(offerRes.ok, true);
      store = offerRes.nextStore;
      assert.ok(store.offers.some((o) => o.targetId === listingId));

      const deleted = await deleteListingInRepo(store, sellerActor, listingId);
      assert.equal(deleted.ok, true);
      store = deleted.nextStore;
      assert.equal(store.listings.some((l) => l.id === listingId), false);
      assert.equal(store.offers.some((o) => o.targetId === listingId), false);
    });

    it('enforces marketplace requests CRUD, offer responses, report resolution, and user restrictions across roles', async () => {
      let store: MarketplaceStoreState = structuredClone(initialMarketplaceStore);

      const reqRes = await createRequestInRepo(
        store,
        otherViewerActor,
        {
          category: 'account_search',
          title: 'WTB EU Honkai Star Rail Account',
          gameName: 'Honkai: Star Rail',
          description: 'Looking for Firefly E2 + Ruan Mei on Europe server.',
          budgetMin: 150000,
          budgetMax: 250000,
          currency: 'MNT',
          contactMethod: 'Discord @bataa',
          expiresAt: futureDateString(10),
        },
        'en',
      );
      assert.equal(reqRes.ok, true);
      assert.ok(reqRes.request);
      store = reqRes.nextStore;
      const requestId = reqRes.request.id;

      // Non-owner edit rejected; owner edit succeeds
      const badReqEdit = await updateRequestInRepo(
        store,
        sellerActor,
        requestId,
        {
          category: 'account_search',
          title: 'Tampered',
          gameName: 'Honkai: Star Rail',
          description: 'Unauthorized request modification.',
          budgetMin: 1,
          budgetMax: 2,
          currency: 'MNT',
          contactMethod: 'Discord @x',
          expiresAt: futureDateString(10),
        },
        'en',
      );
      assert.equal(badReqEdit.ok, false);

      const goodReqEdit = await updateRequestInRepo(
        store,
        otherViewerActor,
        requestId,
        {
          category: 'account_search',
          title: 'WTB EU HSR Firefly E2+',
          gameName: 'Honkai: Star Rail',
          description: 'Looking for Firefly E2 + Ruan Mei + Gallagher on EU.',
          budgetMin: 180000,
          budgetMax: 280000,
          currency: 'MNT',
          contactMethod: 'Discord @bataa',
          expiresAt: futureDateString(12),
        },
        'en',
      );
      assert.equal(goodReqEdit.ok, true);
      store = goodReqEdit.nextStore;

      // Approve via moderator, toggle via owner
      store = moderateRequestInRepo(store, moderatorActor, requestId, {
        moderationStatus: 'approved',
      });
      assert.equal(
        store.requests.find((r) => r.id === requestId)!.moderationStatus,
        'approved',
      );

      const reqToggled = await toggleRequestActiveInRepo(store, otherViewerActor, requestId);
      assert.equal(reqToggled.ok, true);
      store = await toggleRequestActiveInRepo(reqToggled.nextStore, otherViewerActor, requestId).then(
        (r) => r.nextStore,
      );

      // Seller makes an offer on the request
      const offerRes = await sendMarketplaceOfferInRepo(
        store,
        sellerActor,
        {
          targetType: 'request',
          targetId: requestId,
          priceOffer: 240000,
          currency: 'MNT',
          message: 'Have EU account with E2 Firefly & signature LC.',
          contactMethod: 'Discord @tengis',
        },
        'en',
      );
      assert.equal(offerRes.ok, true);
      store = offerRes.nextStore;
      const offerId = store.offers[0].id;

      // Sender (non-target owner) cannot self-accept the offer
      store = respondToOfferInRepo(store, sellerActor, offerId, 'accepted');
      assert.equal(store.offers.find((o) => o.id === offerId)!.status, 'pending');

      // Request owner accepts the offer
      store = respondToOfferInRepo(store, otherViewerActor, offerId, 'accepted');
      assert.equal(store.offers.find((o) => o.id === offerId)!.status, 'accepted');

      // Report target and test moderator flagging vs viewer block
      const repRes = await reportMarketplaceTargetInRepo(
        store,
        sellerActor,
        {
          targetType: 'request',
          targetId: requestId,
          targetTitle: 'WTB EU HSR Firefly E2+',
          reason: 'Suspicious verification request',
          details: 'Asked for private login recovery details off-platform.',
        },
        'en',
      );
      assert.equal(repRes.ok, true);
      store = repRes.nextStore;
      const reportId = store.reports[0].id;

      // Viewer cannot resolve report
      store = resolveReportInRepo(store, otherViewerActor, reportId, 'reviewed', true);
      assert.equal(store.reports.find((r) => r.id === reportId)!.status, 'open');

      // Moderator resolves report and flags target
      store = resolveReportInRepo(store, moderatorActor, reportId, 'reviewed', true);
      assert.equal(store.reports.find((r) => r.id === reportId)!.status, 'reviewed');
      const flaggedReq = store.requests.find((r) => r.id === requestId)!;
      assert.equal(flaggedReq.moderationStatus, 'flagged');
      assert.equal(flaggedReq.isActive, false);

      // Viewer cannot restrict user; Admin restricts user -> blocked from listing/request/offer
      store = toggleUserRestrictionInRepo(
        store,
        otherViewerActor,
        sellerActor.userId,
        sellerActor.username,
        'Unauthorized',
      );
      assert.equal(store.restrictions.length, 0);

      store = toggleUserRestrictionInRepo(
        store,
        adminActor,
        sellerActor.userId,
        sellerActor.username,
        'Repeated off-platform credential request',
      );
      assert.equal(store.restrictions.find((r) => r.userId === sellerActor.userId)!.active, true);

      const blockedListing = await createListingInRepo(
        store,
        sellerActor,
        {
          category: 'item',
          title: 'Gaming Mouse',
          description: 'Good condition wireless mouse.',
          gameName: 'Hardware',
          price: 90000,
          currency: 'MNT',
          imageUrls: [],
          contactMethod: 'Discord @tengis',
          expiresAt: futureDateString(7),
        },
        'en',
      );
      assert.equal(blockedListing.ok, false);

      const blockedOffer = await sendMarketplaceOfferInRepo(
        store,
        sellerActor,
        {
          targetType: 'request',
          targetId: requestId,
          priceOffer: 100000,
          currency: 'MNT',
          message: 'Trying while restricted',
          contactMethod: 'Discord @tengis',
        },
        'en',
      );
      assert.equal(blockedOffer.ok, false);

      // Owner unrestricts user and cleans up request
      store = toggleUserRestrictionInRepo(
        store,
        ownerActor,
        sellerActor.userId,
        sellerActor.username,
        'Appeal approved',
      );
      assert.equal(store.restrictions.find((r) => r.userId === sellerActor.userId)!.active, false);

      const deletedReq = await deleteRequestInRepo(store, ownerActor, requestId);
      assert.equal(deletedReq.ok, true);
      assert.equal(deletedReq.nextStore.requests.some((r) => r.id === requestId), false);
    });
  });

  describe('RBAC Matrix & AI Services (Lore AI & Admin AI)', () => {
    it('uses only the server-verified staff role when Supabase live auth is active', () => {
      const mockModUser = {
        id: '11111111-1111-4111-8111-111111111111',
        app_metadata: { role: 'moderator' },
      } as unknown as User;
      const mockPlainUser = {
        id: '22222222-2222-4222-8222-222222222222',
        app_metadata: {},
      } as unknown as User;

      assert.equal(resolveEffectiveRole(mockModUser, 'owner', true, 'moderator'), 'moderator');
      assert.equal(resolveEffectiveRole(mockModUser, 'admin', true), 'user');
      assert.equal(resolveEffectiveRole(mockPlainUser, 'admin', true), 'user');
      assert.equal(resolveEffectiveRole(null, 'viewer', false), 'guest');
      assert.equal(resolveEffectiveRole(null, 'owner', false), 'owner');
    });

    it('enforces granular permissions across all 6 roles', () => {
      const ownerPerms = getRolePermissions('owner');
      const adminPerms = getRolePermissions('admin');
      const editorPerms = getRolePermissions('editor');
      const modPerms = getRolePermissions('moderator');
      const userPerms = getRolePermissions('user');
      const guestPerms = getRolePermissions('guest');

      assert.equal(ownerPerms.canManageRolesAndSettings, true);
      assert.equal(adminPerms.canManageRolesAndSettings, true);
      assert.equal(editorPerms.canManageRolesAndSettings, false);
      assert.equal(editorPerms.canModerateListingsAndAccounts, true);
      assert.equal(editorPerms.canViewPrivateContactInfo, false);
      assert.equal(modPerms.canModerateRequestsAndReports, true);
      assert.equal(modPerms.canManageUsersAndRestrictions, true);
      assert.equal(userPerms.canCreateMarketplaceContent, true);
      assert.equal(userPerms.canUseAdminAi, false);
      assert.equal(guestPerms.canCreateMarketplaceContent, false);
      assert.equal(guestPerms.canAccessAdminDashboard, false);
    });

    it('enforces guest daily quota, credential filtering, and Admin AI role locks', async () => {
      const ctx = {
        games: initialGames,
        builds: initialGenshinBuilds,
        listings: initialMarketplaceStore.listings,
        requests: initialMarketplaceStore.requests,
        news: initialNews,
      };

      // Credential block does not consume quota
      const credAttempt = await askMongolAi({
        query: 'Give me password: test123',
        language: 'en',
        isAuthenticated: false,
        userId: 'guest-1',
        actorRole: 'guest',
        context: ctx,
      });
      assert.equal(credAttempt.ok, false);
      assert.equal(loadGuestQuota().remaining, GUEST_DAILY_AI_LIMIT);

      // 5 grounded guest calls succeed, 6th hits quota
      for (let i = 0; i < GUEST_DAILY_AI_LIMIT; i += 1) {
        const res = await askMongolAi({
          query: 'Genshin Impact Arlecchino build',
          language: 'en',
          isAuthenticated: false,
          userId: 'guest-1',
          actorRole: 'guest',
          context: ctx,
        });
        assert.equal(res.ok, true);
        assert.ok(res.sources.some((s) => s.type === 'build'));
      }
      assert.equal(loadGuestQuota().remaining, 0);

      const overQuota = await askMongolAi({
        query: 'Genshin Impact',
        language: 'en',
        isAuthenticated: false,
        userId: 'guest-1',
        actorRole: 'guest',
        context: ctx,
      });
      assert.equal(overQuota.ok, false);

      // Admin AI rejects non-staff roles and logs warning alert
      const snapshot = buildRealAdminSnapshot({
        totalUsers: null,
        activeUsers7d: null,
        gamesCount: initialGames.length,
        listings: initialMarketplaceStore.listings,
        requests: initialMarketplaceStore.requests,
        reports: initialMarketplaceStore.reports,
        telemetry: loadAiTelemetry(),
        dataSource: 'local-store',
      });

      for (const deniedRole of ['guest', 'user'] as AccessRole[]) {
        const denied = await askAdminAi({
          question: 'How many pending listings?',
          language: 'en',
          actorRole: deniedRole,
          isAuthenticated: deniedRole === 'user',
          snapshot,
          alerts: loadAiTelemetry().systemAlerts,
        });
        assert.equal(denied.ok, false);
      }

      for (const staffRole of ['moderator', 'editor', 'admin', 'owner'] as AccessRole[]) {
        const allowed = await askAdminAi({
          question: 'How many pending listings?',
          language: 'mn',
          actorRole: staffRole,
          isAuthenticated: true,
          snapshot,
          alerts: loadAiTelemetry().systemAlerts,
        });
        assert.equal(allowed.ok, true);
        assert.ok(allowed.answer && allowed.answer.length > 10);
      }
    });

    it('creates, reloads, and removes AI conversations cleanly without leaking across users', async () => {
      const conv: AiConversation = {
        id: '11111111-2222-4333-8444-555555555555',
        userId: 'user-a',
        title: 'Arlecchino Rotation',
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: 'm1',
            role: 'user',
            content: 'Best Arlecchino artifact set?',
            sources: [],
            createdAt: new Date().toISOString(),
          },
        ],
      };

      saveUserConversations('user-a', [conv]);
      assert.equal(loadUserConversations('user-a').length, 1);
      assert.equal(loadUserConversations('user-b').length, 0);

      // Without live Supabase client, syncUserConversationsFromSupabase preserves local history safely
      const synced = await syncUserConversationsFromSupabase('user-a', null);
      assert.equal(synced.length, 1);

      // Deleting from list persists empty array
      saveUserConversations('user-a', []);
      assert.equal(loadUserConversations('user-a').length, 0);
    });
  });

  describe('Supabase Migrations & Edge Functions Security Invariants', () => {
    it('has ordered forward-only migrations and non-destructive hardening migration', () => {
      const migDir = join(process.cwd(), 'supabase', 'migrations');
      const files = readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();

      assert.ok(files.includes('20261213_ai_and_rbac_system.sql'));
      assert.ok(files.includes('20261213_marketplace_system.sql'));
      assert.ok(files.includes('20261214000000_security_hardening.sql'));
      assert.ok(files.includes('20261215000000_connected_accounts_steam.sql'));

      // Verify security hardening precedes later additive migrations.
      assert.ok(files.indexOf('20261214000000_security_hardening.sql') < files.indexOf('20261214000001_site_ai_contact_center.sql'));
      assert.ok(files.indexOf('20261214000001_site_ai_contact_center.sql') < files.indexOf('20261215000000_connected_accounts_steam.sql'));

      const hardeningSql = readFileSync(
        join(migDir, '20261214000000_security_hardening.sql'),
        'utf8',
      );
      assert.equal(/\bDROP\s+TABLE\b|\bTRUNCATE\b/i.test(hardeningSql), false);
      assert.ok(hardeningSql.includes("('owner', 'admin', 'editor', 'moderator')"));
      assert.ok(hardeningSql.includes('public.get_my_app_role()'));
      assert.ok(hardeningSql.includes('guard_marketplace_listing_update'));
      assert.ok(hardeningSql.includes('guard_marketplace_request_update'));
      assert.ok(hardeningSql.includes('guard_marketplace_offer_update'));
      assert.ok(hardeningSql.includes('guard_profile_role_update'));
      assert.ok(hardeningSql.includes('Authenticated send offer'));
      assert.ok(hardeningSql.includes("moderation_status = 'approved'"));
    });

    it('enforces strict CORS, JWT/role checks, JSON 400 validation, timeouts, and ownership checks in Edge Functions', () => {
      const adminAiSrc = readFileSync(
        join(process.cwd(), 'supabase', 'functions', 'admin-ai', 'index.ts'),
        'utf8',
      );
      const loreAiSrc = readFileSync(
        join(process.cwd(), 'supabase', 'functions', 'lore-ai', 'index.ts'),
        'utf8',
      );
      const steamSrc = readFileSync(
        join(process.cwd(), 'supabase', 'functions', 'steam-integration', 'index.ts'),
        'utf8',
      );

      for (const src of [adminAiSrc, loreAiSrc, steamSrc]) {
        assert.equal(src.includes("origin.startsWith('https://')"), false);
        assert.equal(src.includes("'Access-Control-Allow-Origin': '*'"), false);
        assert.ok(src.includes('isAllowedOrigin(origin)'));
        assert.ok(src.includes('AbortSignal.timeout'));
      }

      for (const src of [adminAiSrc, loreAiSrc]) {
        assert.ok(src.includes("from('profiles')"));
        assert.ok(src.includes('Invalid JSON request body'));
        assert.ok(src.includes('status: 400'));
      }

      assert.ok(adminAiSrc.includes('ALLOWED_STAFF_ROLES'));
      assert.ok(adminAiSrc.includes('status: 401'));
      assert.ok(adminAiSrc.includes('status: 403'));
      assert.ok(loreAiSrc.includes('ownedConv'));
      assert.ok(loreAiSrc.includes('Conversation not found'));
      assert.ok(steamSrc.includes('check_authentication'));
      assert.ok(steamSrc.includes('steam_already_linked'));
    });
  });
});
