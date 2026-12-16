import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  initialAchievements,
  initialAuditLogs,
  initialFriends,
  initialMarketplaceItems,
  initialModerators,
  initialNotifications,
  initialPosts,
  sampleProfile,
} from '../data/prototypeData';
import { translations, TranslationDictionary } from '../i18n/translations';
import {
  getAuthRedirectUrl,
  isSupabaseConfigured,
  mapSupabaseAuthError,
  supabase,
} from '../lib/supabase';
import { initialGlobalAccounts } from '../data/globalAccountsData';
import {
  evaluateAccountXp,
  EvaluatedXpSummary,
  syncRankHistory,
  XP_ACTION_RULES,
} from '../lib/rankSystem';
import {
  deleteUserGame,
  fetchUserGames,
  insertUserGame,
  loadLocalUserGames,
  patchUserGameStatus,
} from '../lib/userGamesRepo';
import type { MarketplaceStoreState } from '../data/marketplaceSeed';
import {
  createListingInRepo,
  createRequestInRepo,
  deleteListingInRepo,
  deleteRequestInRepo,
  loadMarketplaceStore,
  moderateListingInRepo,
  moderateRequestInRepo,
  reportMarketplaceTargetInRepo,
  RepoActor,
  resolveReportInRepo,
  respondToOfferInRepo,
  sendMarketplaceOfferInRepo,
  syncMarketplaceFromSupabase,
  toggleListingActiveInRepo,
  toggleRequestActiveInRepo,
  toggleUserRestrictionInRepo,
  updateListingInRepo,
  updateRequestInRepo,
} from '../lib/marketplaceRepo';
import type { ListingDraftInput, RequestDraftInput } from '../lib/marketplaceSecurity';
import {
  loadAiTelemetry,
  resolveLocalSystemAlert,
} from '../lib/aiService';
import {
  getRolePermissions,
  isStaffAccessRole,
  resolveEffectiveRole,
  RolePermissions,
} from '../lib/rbac';
import {
  computeSeasonalRuntimeState,
  createDefaultSeasonalCampaign,
  loadSeasonalCampaign,
  loadSeasonalPreferences,
  saveSeasonalCampaign,
  saveSeasonalPreferences,
} from '../lib/seasonalTheme';
import {
  AccessRole,
  AccountRankTier,
  AccountSaleStatus,
  AchievementItem,
  AiUsageLogEntry,
  AuditLogEntry,
  BuildReviewStatus,
  CommunityPost,
  FriendItem,
  GameItem,
  GenshinBuild,
  Language,
  MarketplaceCurrency,
  MarketplaceItem,
  MarketplaceListing,
  MarketplaceModerationStatus,
  MarketplaceOffer,
  MarketplaceReport,
  MarketplaceRequest,
  MarketplaceUserRestriction,
  ModeratorMember,
  NewsItem,
  NotificationItemData,
  PageId,
  PublicPlayerAccount,
  SeasonalCampaignConfig,
  SeasonalUserPreferences,
  SystemAlertEntry,
  ThemeMode,
  UserGameStatus,
  UserPrivacySettings,
  UserProfile,
  UserRole,
  UserSavedGame,
  XpEvent,
  XpEventSource,
} from '../types/loreverse';

interface AppContextValue {
  page: PageId;
  setPage: (page: PageId) => void;
  selectedGameId: string;
  setSelectedGameId: (id: string) => void;
  selectedBuildId: string;
  setSelectedBuildId: (id: string) => void;
  openGameDetails: (gameId: string) => void;
  openBuildDetails: (buildId: string) => void;
  selectedPublicUserId: string;
  openPublicProfile: (userIdOrName: string) => void;
  globalAccounts: PublicPlayerAccount[];
  currentUserId: string;
  currentAccount: PublicPlayerAccount;
  currentXpSummary: EvaluatedXpSummary;
  myPrivacy: UserPrivacySettings;
  updateMyPrivacy: (partial: Partial<UserPrivacySettings>) => void;

  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  resolvedTheme: 'dark' | 'light';

  seasonalCampaign: SeasonalCampaignConfig;
  updateSeasonalCampaign: (next: Partial<SeasonalCampaignConfig>) => void;
  resetSeasonalCampaign: () => void;
  seasonalPreferences: SeasonalUserPreferences;
  updateSeasonalPreferences: (next: Partial<SeasonalUserPreferences>) => void;
  seasonalSettingsOpen: boolean;
  setSeasonalSettingsOpen: (open: boolean) => void;
  campaignScheduleActive: boolean;
  isSeasonalActive: boolean;
  isSnowVisible: boolean;
  prefersReducedMotion: boolean;
  isMobileViewport: boolean;

  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDictionary;

  previewRole: UserRole;
  setPreviewRole: (role: UserRole) => void;
  effectiveRole: AccessRole;
  rolePermissions: RolePermissions;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (open: boolean) => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  openSearchWithQuery: (q: string) => void;

  profile: UserProfile;
  games: GameItem[];
  userGames: UserSavedGame[];
  addUserGame: (
    game: GameItem,
    status?: UserGameStatus,
  ) => Promise<{ ok: boolean; duplicate?: boolean; error?: string }>;
  updateUserGameStatus: (gameId: string, status: UserGameStatus) => Promise<void>;
  removeUserGame: (gameId: string) => Promise<void>;
  builds: GenshinBuild[];
  savedBuildIds: string[];
  toggleSaveBuild: (buildId: string) => void;
  addBuildComment: (buildId: string, body: string) => void;
  reportBuild: (buildId: string, reason: string) => void;

  news: NewsItem[];
  posts: CommunityPost[];
  toggleUpvotePost: (postId: string) => void;
  createCommunityPost: (
    category: CommunityPost['category'],
    title: string,
    body: string,
    gameTitle: string,
  ) => Promise<{ ok: boolean; error?: string; requiresAuth?: boolean }>;

  marketplace: MarketplaceItem[];
  cart: { itemId: string; qty: number }[];
  addToCart: (itemId: string) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  clearCart: () => void;

  marketplaceListings: MarketplaceListing[];
  marketplaceRequests: MarketplaceRequest[];
  marketplaceOffers: MarketplaceOffer[];
  marketplaceReports: MarketplaceReport[];
  marketplaceRestrictions: MarketplaceUserRestriction[];
  marketplaceLoading: boolean;
  marketplaceError: string | null;
  refreshMarketplace: () => Promise<void>;
  editingListingId: string | null;
  setEditingListingId: (id: string | null) => void;
  openEditListing: (listingId: string) => void;
  createMarketplaceListing: (
    input: ListingDraftInput,
  ) => Promise<{ ok: boolean; error?: string; listing?: MarketplaceListing }>;
  updateMarketplaceListing: (
    listingId: string,
    input: ListingDraftInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleMarketplaceListingActive: (listingId: string) => Promise<void>;
  deleteMarketplaceListing: (listingId: string) => Promise<void>;
  createMarketplaceRequest: (
    input: RequestDraftInput,
  ) => Promise<{ ok: boolean; error?: string; request?: MarketplaceRequest }>;
  updateMarketplaceRequest: (
    requestId: string,
    input: RequestDraftInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleMarketplaceRequestActive: (requestId: string) => Promise<void>;
  deleteMarketplaceRequest: (requestId: string) => Promise<void>;
  sendMarketplaceOffer: (params: {
    targetType: 'listing' | 'request';
    targetId: string;
    priceOffer: number;
    currency: MarketplaceCurrency;
    message: string;
    contactMethod: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  respondToMarketplaceOffer: (offerId: string, decision: 'accepted' | 'declined') => void;
  reportMarketplaceTarget: (params: {
    targetType: 'listing' | 'request';
    targetId: string;
    targetTitle: string;
    reason: string;
    details: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  moderateMarketplaceListing: (
    listingId: string,
    updates: {
      moderationStatus?: MarketplaceModerationStatus;
      isFeatured?: boolean;
      isActive?: boolean;
      saleStatus?: AccountSaleStatus;
      moderationNote?: string;
    },
  ) => void;
  moderateMarketplaceRequest: (
    requestId: string,
    updates: {
      moderationStatus?: MarketplaceModerationStatus;
      isActive?: boolean;
      moderationNote?: string;
    },
  ) => void;
  resolveMarketplaceReport: (
    reportId: string,
    decision: 'reviewed' | 'dismissed',
    flagTarget?: boolean,
  ) => void;
  toggleMarketplaceUserRestriction: (userId: string, username: string, reason: string) => void;

  achievements: AchievementItem[];
  friends: FriendItem[];
  acceptFriend: (id: string) => void;
  declineFriend: (id: string) => void;
  addFriendByHandle: (handle: string) => void;

  notifications: NotificationItemData[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;

  moderators: ModeratorMember[];
  appointModerator: (
    username: string,
    email: string,
    role?: 'admin' | 'editor' | 'moderator',
  ) => void;
  removeModerator: (id: string) => void;
  updateBuildReviewStatus: (buildId: string, status: BuildReviewStatus, note: string) => void;
  auditLogs: AuditLogEntry[];

  aiUsageLogs: AiUsageLogEntry[];
  systemAlerts: SystemAlertEntry[];
  liveUserStats: { totalUsers: number | null; activeUsers7d: number | null; source: 'supabase-live' | 'local-store' };
  refreshAiTelemetry: () => Promise<void>;
  resolveSystemAlertEntry: (alertId: string) => Promise<void>;

  authUser: User | null;
  authSession: Session | null;
  authInitialized: boolean;
  authLoading: boolean;
  oauthLoading: boolean;
  isAuthenticated: boolean;
  authConfigured: boolean;
  authModalOpen: boolean;
  authModalTab: 'signin' | 'signup';
  setAuthModalTab: (tab: 'signin' | 'signup') => void;
  openAuthModal: (tab?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; needsEmailConfirmation?: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  linkGoogleAccount: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<{ ok: boolean; error?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

interface StoredUserRankState {
  privacy?: UserPrivacySettings;
  extraXpEvents?: XpEvent[];
  extraPostsCount?: number;
}

const RANK_STORAGE_KEY = 'loreverse_user_rank_state_v1';

function loadStoredRankState(): Record<string, StoredUserRankState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredUserRankState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const VALID_PAGE_IDS: readonly PageId[] = [
  'home',
  'games',
  'game-details',
  'genshin-builds',
  'profile',
  'public-profile',
  'leaderboard',
  'statistics',
  'community',
  'marketplace',
  'post-listing',
  'marketplace-requests',
  'account-marketplace',
  'mongol-ai',
  'news',
  'search',
  'achievements',
  'friends',
  'notifications',
  'admin',
];

function getInitialPageFromHash(): PageId {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as PageId;
  if ((VALID_PAGE_IDS as readonly string[]).includes(raw)) return raw;
  const search = new URLSearchParams(window.location.search);
  if (search.has('steam')) return 'profile';
  return 'home';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<PageId>(getInitialPageFromHash);
  const [selectedGameId, setSelectedGameId] = useState<string>('');
  const [selectedBuildId, setSelectedBuildId] = useState<string>('');
  const [selectedPublicUserId, setSelectedPublicUserId] = useState<string>(
    initialGlobalAccounts[0].id,
  );
  const [storedRankState, setStoredRankState] = useState<Record<string, StoredUserRankState>>(
    loadStoredRankState,
  );

  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return true;
  });

  const [seasonalCampaign, setSeasonalCampaign] = useState<SeasonalCampaignConfig>(
    loadSeasonalCampaign,
  );
  const [seasonalPreferences, setSeasonalPreferences] = useState<SeasonalUserPreferences>(
    loadSeasonalPreferences,
  );
  const [seasonalSettingsOpen, setSeasonalSettingsOpen] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 640;
    }
    return false;
  });
  const [scheduleTick, setScheduleTick] = useState<number>(() => Date.now());

  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'mn';

    // Start the rebranded MONGOLAIN GAMES experience in Mongolian.
    // Preserve an existing Mongolian choice, but do not carry over the old
    // LOREVERSE English default into the new site's first visit.
    const saved = window.localStorage.getItem('mongolain_games_language');
    if (saved === 'en' || saved === 'mn') return saved;

    const legacyLanguage = window.localStorage.getItem('loreverse_language');
    return legacyLanguage === 'mn' ? 'mn' : 'mn';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mongolain_games_language', language);
    }
  }, [language]);
  const [previewRole, setPreviewRole] = useState<UserRole>('viewer');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');

  const [games, setGames] = useState<GameItem[]>([]);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.from('games')
      .select('id,slug,title,title_mn,summary,summary_mn,platforms,genres,release_date,developer,publisher,official_url,store_url,cover_image_url,source_name,source_url')
      .eq('publication_status', 'published')
      .order('title')
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const mapped: GameItem[] = data.map((row: any) => ({
          id: String(row.slug || row.id),
          title: String(row.title || 'Untitled game'),
          genre: { en: Array.isArray(row.genres) ? row.genres.join(' · ') : '', mn: Array.isArray(row.genres) ? row.genres.join(' · ') : '' },
          platforms: Array.isArray(row.platforms) ? row.platforms : [],
          releaseYear: row.release_date ? Number(String(row.release_date).slice(0, 4)) : 0,
          rating: 0, activePlayers: '', patchVersion: '',
          developer: String(row.developer || row.publisher || ''),
          image: row.cover_image_url || undefined,
          visualTone: 'crimson',
          summary: { en: String(row.summary || ''), mn: String(row.summary_mn || row.summary || '') },
          overview: { en: [row.developer, row.publisher].filter(Boolean).join(' · '), mn: [row.developer, row.publisher].filter(Boolean).join(' · ') },
          featuredBuildsCount: 0, highlights: [],
          sourceUrl: row.source_url || row.official_url || undefined,
          officialUrl: row.official_url || undefined,
          storeUrl: row.store_url || undefined,
          releaseDate: row.release_date || undefined,
        }));
        setGames(mapped);
        if (mapped.length && !mapped.some((game) => game.id === selectedGameId)) setSelectedGameId(mapped[0].id);
      });
    return () => { active = false; };
  }, []);

  const [news, setNews] = useState<NewsItem[]>([]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase
      .from('game_news_items')
      .select('id,game_id,title,category,published_at,summary_mn,source_url,image_url,game_data_sources(source_name)')
      .eq('publication_status', 'published')
      .order('published_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) { setNews([]); return; }
        const mapped: NewsItem[] = data.map((row: any) => {
          const gameTag = String(row.game_id || '').replaceAll('-', ' ').replace(/\\b\\w/g, (c: string) => c.toUpperCase());
          const categoryMn = row.category === 'version_update' ? 'Хувилбарын шинэчлэл' : row.category === 'gameplay_update' ? 'Тоглолтын шинэчлэл' : row.category === 'major_update' ? 'Томоохон шинэчлэл' : 'Албан ёсны мэдээ';
          const published = row.published_at ? new Date(row.published_at) : new Date();
          const excerpt = String(row.summary_mn || '');
          return {
            id: row.id,
            category: { mn: categoryMn, en: row.category.replaceAll('_', ' ') },
            title: { mn: row.title, en: row.title },
            excerpt: { mn: excerpt, en: excerpt },
            body: { mn: excerpt, en: excerpt },
            author: row.game_data_sources?.source_name || 'Official source',
            publishedAt: published.toISOString().slice(0, 10),
            readTime: '2 min',
            gameTag,
            ...(row.image_url ? { image: row.image_url } : {}),
            sourceUrl: row.source_url,
          };
        });
        setNews(mapped);
      });
    return () => { active = false; };
  }, []);

  const [builds, setBuilds] = useState<GenshinBuild[]>([]);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.from('game_builds')
      .select('id,slug,subject_name,subject_type,build_name,role,summary,summary_mn,weapon_options,gear_options,stat_priority,team_compositions,skills_and_rotation,game_version,source_name,source_url,verified_at')
      .eq('publication_status', 'published')
      .order('verified_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const localized = (value: string) => ({ en: value, mn: value });
        const mapped: GenshinBuild[] = data
          .filter((row: any) => String(row.subject_name || '').toLowerCase().includes('kazuha'))
          .map((row: any) => {
            const weapons = Array.isArray(row.weapon_options) ? row.weapon_options : [];
            const gear = Array.isArray(row.gear_options) ? row.gear_options : [];
            const firstGear = gear[0] || {};
            const stats = firstGear.main_stats || {};
            const teams = Array.isArray(row.team_compositions) ? row.team_compositions : [];
            const teamNames = Array.isArray(teams[0]?.characters) ? teams[0].characters : [];
            const notes = Array.isArray(row.skills_and_rotation?.notes) ? row.skills_and_rotation.notes : [];
            const role = String(row.role || 'Support');
            return {
              id: String(row.slug || row.id),
              characterName: String(row.subject_name),
              title: localized(String(row.build_name || 'Support')),
              element: 'Anemo',
              role: role === 'Sub-DPS' ? 'Sub-DPS' : 'Support',
              weaponType: 'Sword',
              rarity: 5,
              patchVersion: String(row.game_version || ''),
              status: 'Published',
              contributor: String(row.source_name || 'Verified source'),
              reviewer: String(row.source_name || 'Verified source'),
              updatedAt: row.verified_at ? String(row.verified_at).slice(0, 10) : '',
              views: 0,
              saves: 0,
              summary: { en: String(row.summary || ''), mn: String(row.summary_mn || row.summary || '') },
              weapons: weapons.map((weapon: any) => ({
                name: String(weapon.name || ''),
                rarity: String(weapon.rarity || '').includes('5') ? 5 : 4,
                refinement: '—',
                note: localized(String(weapon.note || '')),
              })),
              artifacts: gear.map((item: any) => ({
                setName: String(item.set || ''),
                pieces: '4-Piece',
                note: localized('Source-listed artifact set.'),
              })),
              mainStats: {
                sands: localized(String(stats.Sands || 'Not specified')),
                goblet: localized(String(stats.Goblet || 'Not specified')),
                circlet: localized(String(stats.Circlet || 'Not specified')),
              },
              substats: (Array.isArray(row.stat_priority) ? row.stat_priority : []).map((item: string) => localized(String(item))),
              talentPriority: [],
              teamComp: [],
              rotation: notes.map((item: string) => localized(String(item))),
              revisions: [],
              comments: [],
              sourceUrl: row.source_url || undefined,
              sourceName: row.source_name || undefined,
            };
          });
        setBuilds(mapped);
        if (mapped.length && !mapped.some((build) => build.id === selectedBuildId)) setSelectedBuildId(mapped[0].id);
      });
    return () => { active = false; };
  }, []);
  const [savedBuildIds, setSavedBuildIds] = useState<string[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>(() => {
    if (typeof window === 'undefined') return initialPosts;
    try {
      const raw = window.localStorage.getItem('loreverse_community_posts_v1');
      if (!raw) return initialPosts;
      const saved = JSON.parse(raw) as CommunityPost[];
      if (!Array.isArray(saved) || saved.length === 0) return initialPosts;
      const initialIds = new Set(initialPosts.map((p) => p.id));
      const customPosts = saved.filter((p) => p && typeof p.id === 'string' && !initialIds.has(p.id));
      const mergedInitial = initialPosts.map((p) => {
        const match = saved.find((s) => s.id === p.id);
        return match ? { ...p, upvotes: match.upvotes, upvoted: match.upvoted } : p;
      });
      return [...customPosts, ...mergedInitial];
    } catch {
      return initialPosts;
    }
  });
  const [cart, setCart] = useState<{ itemId: string; qty: number }[]>([
    { itemId: 'prod-1', qty: 1 },
  ]);
  const [friends, setFriends] = useState<FriendItem[]>(initialFriends);
  const [notifications, setNotifications] = useState<NotificationItemData[]>(initialNotifications);
  const [moderators, setModerators] = useState<ModeratorMember[]>(initialModerators);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);

  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [serverStaffRole, setServerStaffRole] = useState<AccessRole | null>(null);
  const [authInitialized, setAuthInitialized] = useState<boolean>(!supabase);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [oauthLoading, setOauthLoading] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    if (!supabase) {
      setAuthInitialized(true);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setAuthSession(data.session ?? null);
        setAuthUser(data.session?.user ?? null);
        setAuthInitialized(true);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthInitialized(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      setAuthSession(session ?? null);
      setAuthUser(session?.user ?? null);
      setAuthInitialized(true);
      setOauthLoading(false);
      if (event === 'SIGNED_IN' && session?.user) {
        setAuthModalOpen(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setServerStaffRole(null);

    if (!supabase || !authUser) {
      return () => {
        active = false;
      };
    }

    void supabase
      .from('staff_members')
      .select('role')
      .eq('user_id', authUser.id)
      .eq('active', true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data || !isStaffAccessRole(data.role as AccessRole)) return;
        setServerStaffRole(data.role as AccessRole);
      });

    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    motionMq.addEventListener('change', onMotionChange);

    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });

    const timer = window.setInterval(() => {
      setScheduleTick(Date.now());
    }, 60_000);

    return () => {
      motionMq.removeEventListener('change', onMotionChange);
      window.removeEventListener('resize', onResize);
      window.clearInterval(timer);
    };
  }, []);

  const updateSeasonalPreferences = (next: Partial<SeasonalUserPreferences>) => {
    setSeasonalPreferences((prev) => {
      const merged = { ...prev, ...next };
      saveSeasonalPreferences(merged);
      return merged;
    });
  };

  const updateSeasonalCampaign = (next: Partial<SeasonalCampaignConfig>) => {
    setSeasonalCampaign((prev) => {
      const merged = { ...prev, ...next };
      saveSeasonalCampaign(merged);
      return merged;
    });
  };

  const resetSeasonalCampaign = () => {
    const fresh = createDefaultSeasonalCampaign();
    setSeasonalCampaign(fresh);
    saveSeasonalCampaign(fresh);
  };

  const { campaignScheduleActive, isSeasonalActive, isSnowVisible } = useMemo(
    () =>
      computeSeasonalRuntimeState({
        campaign: seasonalCampaign,
        preferences: seasonalPreferences,
        isMobileViewport,
        prefersReducedMotion,
        now: new Date(scheduleTick),
      }),
    [seasonalCampaign, seasonalPreferences, isMobileViewport, prefersReducedMotion, scheduleTick],
  );

  const resolvedTheme: 'dark' | 'light' =
    themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.classList.toggle('seasonal-winter', isSeasonalActive);
    root.lang = language === 'mn' ? 'mn' : 'en';
  }, [resolvedTheme, language, isSeasonalActive]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const next = getInitialPageFromHash();
      setPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToPage = (target: PageId) => {
    setPage(target);
    setMobileDrawerOpen(false);
    if (typeof window !== 'undefined') {
      const nextHash = `#/${target}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openGameDetails = (gameId: string) => {
    setSelectedGameId(gameId);
    navigateToPage('game-details');
  };

  const openBuildDetails = (buildId: string) => {
    setSelectedBuildId(buildId);
    navigateToPage('genshin-builds');
  };

  const openSearchWithQuery = (q: string) => {
    setGlobalSearchQuery(q);
    setGlobalSearchOpen(false);
    navigateToPage('search');
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify(storedRankState));
    } catch {
      // Ignore storage errors
    }
  }, [storedRankState]);

  const currentUserId = useMemo(() => {
    if (authUser) return `auth-${authUser.id}`;
    return sampleProfile.id;
  }, [authUser]);

  const [userGames, setUserGames] = useState<UserSavedGame[]>(() =>
    loadLocalUserGames(currentUserId),
  );
  const userGamesRef = useRef<UserSavedGame[]>(userGames);
  userGamesRef.current = userGames;

  useEffect(() => {
    let cancelled = false;
    const local = loadLocalUserGames(currentUserId);
    setUserGames(local);
    userGamesRef.current = local;

    void fetchUserGames(currentUserId).then((loaded) => {
      if (!cancelled) {
        setUserGames(loaded);
        userGamesRef.current = loaded;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentUserId]);

  const addUserGame = async (
    game: GameItem,
    status: UserGameStatus = 'Playing',
  ): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> => {
    const result = await insertUserGame(currentUserId, game, status, userGamesRef.current);
    setUserGames(result.games);
    userGamesRef.current = result.games;
    return { ok: result.ok, duplicate: result.duplicate, error: result.error };
  };

  const updateUserGameStatus = async (gameId: string, status: UserGameStatus): Promise<void> => {
    const next = await patchUserGameStatus(currentUserId, gameId, status, userGamesRef.current);
    setUserGames(next);
    userGamesRef.current = next;
  };

  const removeUserGame = async (gameId: string): Promise<void> => {
    const next = await deleteUserGame(currentUserId, gameId, userGamesRef.current);
    setUserGames(next);
    userGamesRef.current = next;
  };

  const authDisplayName = useMemo(() => {
    if (!authUser) return sampleProfile.username;
    const meta = authUser.user_metadata as Record<string, unknown> | undefined;
    return (
      (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta?.name === 'string' && meta.name.trim()) ||
      (typeof meta?.user_name === 'string' && meta.user_name.trim()) ||
      (authUser.email ? authUser.email.split('@')[0] : sampleProfile.username)
    );
  }, [authUser]);

  const effectiveRole = useMemo<AccessRole>(
    () => resolveEffectiveRole(authUser, previewRole, isSupabaseConfigured, serverStaffRole),
    [authUser, previewRole, serverStaffRole],
  );
  const rolePermissions = useMemo(
    () => getRolePermissions(effectiveRole),
    [effectiveRole],
  );

  const globalAccounts = useMemo<PublicPlayerAccount[]>(() => {
    const applyOverride = (acc: PublicPlayerAccount): PublicPlayerAccount => {
      const override = storedRankState[acc.id];
      if (!override) return acc;
      const mergedEvents = [...acc.xpEvents, ...(override.extraXpEvents ?? [])];
      const evaluated = evaluateAccountXp(mergedEvents);
      const updatedHistory = (override.extraXpEvents ?? []).reduce((hist, ev) => {
        const upToHere = evaluated.acceptedEvents.filter((a) => a.timestamp <= ev.timestamp);
        const partial = evaluateAccountXp(upToHere);
        return syncRankHistory(
          hist,
          partial.totalXp,
          partial.level,
          ev.timestamp.slice(0, 10),
          ev.description,
        );
      }, acc.rankHistory);

      return {
        ...acc,
        privacy: override.privacy ?? acc.privacy,
        postsPublished: acc.postsPublished + (override.extraPostsCount ?? 0),
        xpEvents: mergedEvents,
        rankHistory: updatedHistory,
      };
    };

    const baseList = initialGlobalAccounts.map(applyOverride);

    if (authUser && !baseList.some((a) => a.id === currentUserId)) {
      const handleBase = authDisplayName.toLowerCase().replace(/[^a-z0-9_.-]/g, '') || 'player';
      const joinedDate = authUser.created_at
        ? authUser.created_at.slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      const accountRole: UserRole =
        effectiveRole === 'guest' || effectiveRole === 'user' ? 'viewer' : effectiveRole;
      const freshAccount: PublicPlayerAccount = {
        id: currentUserId,
        username: authDisplayName,
        handle: `@${handleBase}`,
        avatarInitials: authDisplayName.slice(0, 2).toUpperCase(),
        avatarTone: 'crimson',
        role: accountRole,
        region: 'Asia Server',
        joinedDate,
        bio: {
          en: 'LOREVERSE member tracking verified builds, community discussions, and Global Rank progression.',
          mn: 'Билд заавар, нийгэмлэгийн хэлэлцүүлэг болон Глобал Rank ахицаа хянаж буй LOREVERSE гишүүн.',
        },
        privacy: {
          showTotalXp: true,
          showOnLeaderboard: true,
        },
        guidesPublished: 0,
        postsPublished: 0,
        helpfulVotes: 0,
        achievementsUnlocked: 0,
        achievementsTotal: initialAchievements.length,
        hoursTracked: 0,
        xpEvents: [
          {
            id: `${currentUserId}-init`,
            userId: currentUserId,
            dedupeKey: `${currentUserId}:init`,
            source: 'account_init',
            rawXp: 0,
            timestamp: `${joinedDate} 09:00`,
            periodBuckets: ['allTime'],
            description: XP_ACTION_RULES.account_init.label,
          },
        ],
        rankHistory: [
          {
            id: `rh-init-${currentUserId}`,
            previousRank: 'Rookie',
            newRank: 'Rookie',
            levelReached: 1,
            totalXpAtPromotion: 0,
            achievedAt: joinedDate,
            reason: {
              en: 'Started at Rookie rank',
              mn: 'Rookie зэрэгтэй бүртгүүлсэн',
            },
          },
        ],
      };
      return [...baseList, applyOverride(freshAccount)];
    }

    return baseList;
  }, [authUser, authDisplayName, currentUserId, effectiveRole, storedRankState]);

  const globalAccountCountRef = useRef(globalAccounts.length);
  globalAccountCountRef.current = globalAccounts.length;

  const currentAccount = useMemo<PublicPlayerAccount>(() => {
    return (
      globalAccounts.find((a) => a.id === currentUserId) ??
      globalAccounts.find((a) => a.id === sampleProfile.id) ??
      globalAccounts[0]
    );
  }, [globalAccounts, currentUserId]);

  const currentXpSummary = useMemo(
    () => evaluateAccountXp(currentAccount.xpEvents),
    [currentAccount.xpEvents],
  );

  const [marketplaceStore, setMarketplaceStore] = useState<MarketplaceStoreState>(
    loadMarketplaceStore,
  );
  const marketplaceStoreRef = useRef<MarketplaceStoreState>(marketplaceStore);
  marketplaceStoreRef.current = marketplaceStore;
  const [marketplaceLoading, setMarketplaceLoading] = useState<boolean>(false);
  const [marketplaceError, setMarketplaceError] = useState<string | null>(null);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);

  const [aiUsageLogs, setAiUsageLogs] = useState<AiUsageLogEntry[]>(() => loadAiTelemetry().usageLogs);
  const [systemAlerts, setSystemAlerts] = useState<SystemAlertEntry[]>(() => loadAiTelemetry().systemAlerts);
  const [liveUserStats, setLiveUserStats] = useState<{
    totalUsers: number | null;
    activeUsers7d: number | null;
    source: 'supabase-live' | 'local-store';
  }>({
    totalUsers: initialGlobalAccounts.length,
    activeUsers7d: initialGlobalAccounts.length,
    source: 'local-store',
  });

  const refreshAiTelemetry = async () => {
    const local = loadAiTelemetry();
    const fallbackCount = globalAccountCountRef.current;
    if (!supabase || !authUser || !isStaffAccessRole(effectiveRole)) {
      setAiUsageLogs(local.usageLogs);
      setSystemAlerts(local.systemAlerts);
      setLiveUserStats({
        totalUsers: fallbackCount,
        activeUsers7d: fallbackCount,
        source: 'local-store',
      });
      return;
    }

    try {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [profilesTotal, profilesActive, logsRes, alertsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('last_active_at', weekAgo),
        supabase.from('ai_usage_logs').select('id, endpoint, actor_role, status, tokens_used, error_code, created_at').order('created_at', { ascending: false }).limit(100),
        supabase.from('system_alerts').select('id, source, severity, message, resolved, created_at').order('created_at', { ascending: false }).limit(40),
      ]);

      if (!profilesTotal.error && !profilesActive.error) {
        setLiveUserStats({
          totalUsers: profilesTotal.count ?? 0,
          activeUsers7d: profilesActive.count ?? 0,
          source: 'supabase-live',
        });
      } else {
        const fallbackCount = globalAccountCountRef.current;
        setLiveUserStats({
          totalUsers: fallbackCount,
          activeUsers7d: fallbackCount,
          source: 'local-store',
        });
      }

      if (!logsRes.error && Array.isArray(logsRes.data)) {
        const mappedLogs: AiUsageLogEntry[] = logsRes.data.map((r) => ({
          id: String(r.id),
          endpoint: r.endpoint === 'admin-ai' ? 'admin-ai' : 'lore-ai',
          actorRole: (r.actor_role as AccessRole) ?? 'guest',
          status: (r.status as AiUsageLogEntry['status']) ?? 'success',
          tokensUsed: Number(r.tokens_used ?? 0),
          errorCode: r.error_code ? String(r.error_code) : undefined,
          createdAt: String(r.created_at),
        }));
        setAiUsageLogs(mappedLogs.length > 0 ? mappedLogs : local.usageLogs);
      } else {
        setAiUsageLogs(local.usageLogs);
      }

      if (!alertsRes.error && Array.isArray(alertsRes.data)) {
        const mappedAlerts: SystemAlertEntry[] = alertsRes.data.map((a) => ({
          id: String(a.id),
          source: String(a.source),
          severity: (a.severity as SystemAlertEntry['severity']) ?? 'info',
          message: String(a.message),
          resolved: Boolean(a.resolved),
          createdAt: String(a.created_at),
        }));
        setSystemAlerts(mappedAlerts.length > 0 ? mappedAlerts : local.systemAlerts);
      } else {
        setSystemAlerts(local.systemAlerts);
      }
    } catch {
      setAiUsageLogs(local.usageLogs);
      setSystemAlerts(local.systemAlerts);
    }
  };

  useEffect(() => {
    void refreshAiTelemetry();
  }, [authUser?.id, effectiveRole]);

  const resolveSystemAlertEntry = async (alertId: string) => {
    const nextLocal = resolveLocalSystemAlert(alertId);
    setSystemAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)));
    if (supabase && authUser && (effectiveRole === 'owner' || effectiveRole === 'admin')) {
      try {
        await supabase.from('system_alerts').update({ resolved: true }).eq('id', alertId);
      } catch {
        setSystemAlerts(nextLocal.systemAlerts);
      }
    }
  };

  const marketplaceActor = useMemo<RepoActor>(
    () => ({
      userId: currentUserId,
      username: currentAccount.username,
      handle: currentAccount.handle,
      role: effectiveRole === 'guest' || effectiveRole === 'user' ? 'viewer' : effectiveRole,
      isAuthenticated: Boolean(authUser),
    }),
    [currentUserId, currentAccount.username, currentAccount.handle, effectiveRole, authUser],
  );

  const refreshMarketplace = async () => {
    setMarketplaceLoading(true);
    setMarketplaceError(null);
    try {
      const synced = await syncMarketplaceFromSupabase(loadMarketplaceStore());
      setMarketplaceStore(synced);
      marketplaceStoreRef.current = synced;
    } catch {
      setMarketplaceError(
        language === 'mn'
          ? 'Зарын мэдээлэл ачаалахад алдаа гарлаа.'
          : 'Unable to load marketplace data.',
      );
    } finally {
      setMarketplaceLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void syncMarketplaceFromSupabase(marketplaceStoreRef.current).then((synced) => {
      if (!cancelled) {
        setMarketplaceStore(synced);
        marketplaceStoreRef.current = synced;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentUserId]);

  const openEditListing = (listingId: string) => {
    setEditingListingId(listingId);
    navigateToPage('post-listing');
  };

  const createMarketplaceListing = async (input: ListingDraftInput) => {
    const res = await createListingInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      input,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error, listing: res.listing };
  };

  const updateMarketplaceListing = async (listingId: string, input: ListingDraftInput) => {
    const res = await updateListingInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      listingId,
      input,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error };
  };

  const toggleMarketplaceListingActive = async (listingId: string) => {
    const res = await toggleListingActiveInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      listingId,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
  };

  const deleteMarketplaceListing = async (listingId: string) => {
    const res = await deleteListingInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      listingId,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
  };

  const createMarketplaceRequest = async (input: RequestDraftInput) => {
    const res = await createRequestInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      input,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error, request: res.request };
  };

  const updateMarketplaceRequest = async (requestId: string, input: RequestDraftInput) => {
    const res = await updateRequestInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      requestId,
      input,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error };
  };

  const toggleMarketplaceRequestActive = async (requestId: string) => {
    const res = await toggleRequestActiveInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      requestId,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
  };

  const deleteMarketplaceRequest = async (requestId: string) => {
    const res = await deleteRequestInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      requestId,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
  };

  const sendMarketplaceOffer = async (params: {
    targetType: 'listing' | 'request';
    targetId: string;
    priceOffer: number;
    currency: MarketplaceCurrency;
    message: string;
    contactMethod: string;
  }) => {
    const res = await sendMarketplaceOfferInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      params,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error };
  };

  const respondToMarketplaceOffer = (offerId: string, decision: 'accepted' | 'declined') => {
    const next = respondToOfferInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      offerId,
      decision,
    );
    setMarketplaceStore(next);
    marketplaceStoreRef.current = next;
  };

  const reportMarketplaceTarget = async (params: {
    targetType: 'listing' | 'request';
    targetId: string;
    targetTitle: string;
    reason: string;
    details: string;
  }) => {
    const res = await reportMarketplaceTargetInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      params,
      language,
    );
    setMarketplaceStore(res.nextStore);
    marketplaceStoreRef.current = res.nextStore;
    return { ok: res.ok, error: res.error };
  };

  const moderateMarketplaceListing = (
    listingId: string,
    updates: {
      moderationStatus?: MarketplaceModerationStatus;
      isFeatured?: boolean;
      isActive?: boolean;
      saleStatus?: AccountSaleStatus;
      moderationNote?: string;
    },
  ) => {
    if (!rolePermissions.canModerateListingsAndAccounts) return;
    const target = marketplaceStoreRef.current.listings.find((l) => l.id === listingId);
    const next = moderateListingInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      listingId,
      updates,
    );
    setMarketplaceStore(next);
    marketplaceStoreRef.current = next;

    if (target && isStaffAccessRole(effectiveRole)) {
      const staffRole = effectiveRole === 'guest' || effectiveRole === 'user' ? 'moderator' : effectiveRole;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          actor: currentAccount.username,
          actorRole: staffRole,
          category: 'Moderation',
          target: target.title,
          action: {
            en: `Marketplace Listing -> ${updates.moderationStatus ?? updates.saleStatus ?? (updates.isActive ? 'active' : 'updated')}`,
            mn: `Зарын төлөв -> ${updates.moderationStatus ?? updates.saleStatus ?? (updates.isActive ? 'идэвхтэй' : 'шинэчилсэн')}`,
          },
          note: {
            en: updates.moderationNote || 'Marketplace moderation updated.',
            mn: updates.moderationNote || 'Зарын хяналт шинэчлэгдсэн.',
          },
        },
        ...prev,
      ]);
    }
  };

  const moderateMarketplaceRequest = (
    requestId: string,
    updates: {
      moderationStatus?: MarketplaceModerationStatus;
      isActive?: boolean;
      moderationNote?: string;
    },
  ) => {
    if (!rolePermissions.canModerateRequestsAndReports) return;
    const target = marketplaceStoreRef.current.requests.find((r) => r.id === requestId);
    const next = moderateRequestInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      requestId,
      updates,
    );
    setMarketplaceStore(next);
    marketplaceStoreRef.current = next;

    if (target && isStaffAccessRole(effectiveRole)) {
      const staffRole = effectiveRole === 'guest' || effectiveRole === 'user' ? 'moderator' : effectiveRole;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          actor: currentAccount.username,
          actorRole: staffRole,
          category: 'Moderation',
          target: target.title,
          action: {
            en: `Marketplace Request -> ${updates.moderationStatus ?? 'updated'}`,
            mn: `Хүсэлтийн төлөв -> ${updates.moderationStatus ?? 'шинэчилсэн'}`,
          },
          note: {
            en: updates.moderationNote || 'Request moderation updated.',
            mn: updates.moderationNote || 'Хүсэлтийн хяналт шинэчлэгдсэн.',
          },
        },
        ...prev,
      ]);
    }
  };

  const resolveMarketplaceReport = (
    reportId: string,
    decision: 'reviewed' | 'dismissed',
    flagTarget?: boolean,
  ) => {
    if (!rolePermissions.canModerateRequestsAndReports) return;
    const next = resolveReportInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      reportId,
      decision,
      flagTarget,
    );
    setMarketplaceStore(next);
    marketplaceStoreRef.current = next;
  };

  const toggleMarketplaceUserRestriction = (
    userId: string,
    username: string,
    reason: string,
  ) => {
    if (!rolePermissions.canManageUsersAndRestrictions) return;
    const next = toggleUserRestrictionInRepo(
      marketplaceStoreRef.current,
      marketplaceActor,
      userId,
      username,
      reason,
    );
    setMarketplaceStore(next);
    marketplaceStoreRef.current = next;

    if (isStaffAccessRole(effectiveRole)) {
      const staffRole = effectiveRole === 'guest' || effectiveRole === 'user' ? 'moderator' : effectiveRole;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          actor: currentAccount.username,
          actorRole: staffRole,
          category: 'Role Change',
          target: username,
          action: {
            en: 'Updated Marketplace Posting Restriction',
            mn: 'Зарын эрхийн хязгаарлалт өөрчилсөн',
          },
          note: {
            en: reason || 'Marketplace restriction toggled.',
            mn: reason || 'Зарын эрхийн хязгаарлалт шинэчлэгдсэн.',
          },
        },
        ...prev,
      ]);
    }
  };

  const myPrivacy = currentAccount.privacy;

  const updateMyPrivacy = (partial: Partial<UserPrivacySettings>) => {
    setStoredRankState((prev) => {
      const existing = prev[currentUserId] ?? {};
      const nextPrivacy: UserPrivacySettings = {
        ...(existing.privacy ?? myPrivacy),
        ...partial,
      };
      return {
        ...prev,
        [currentUserId]: {
          ...existing,
          privacy: nextPrivacy,
        },
      };
    });
  };

  const awardActionXp = (
    source: XpEventSource,
    dedupeKey: string,
    description?: { en: string; mn: string },
    incrementPostCount = false,
  ) => {
    const rule = XP_ACTION_RULES[source];
    if (!rule || rule.xpPerAction <= 0) return;
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const newEvent: XpEvent = {
      id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: currentUserId,
      dedupeKey: `${currentUserId}:${dedupeKey}`,
      source,
      rawXp: rule.xpPerAction,
      timestamp: nowStr,
      periodBuckets: ['daily', 'weekly', 'monthly', 'allTime'],
      description: description ?? rule.label,
    };

    setStoredRankState((prev) => {
      const existing = prev[currentUserId] ?? {};
      return {
        ...prev,
        [currentUserId]: {
          ...existing,
          extraXpEvents: [...(existing.extraXpEvents ?? []), newEvent],
          extraPostsCount: (existing.extraPostsCount ?? 0) + (incrementPostCount ? 1 : 0),
        },
      };
    });
  };

  const openPublicProfile = (userIdOrName: string) => {
    const normalized = userIdOrName.trim().toLowerCase();
    const matched = globalAccounts.find(
      (a) =>
        a.id.toLowerCase() === normalized ||
        a.username.toLowerCase() === normalized ||
        a.handle.toLowerCase() === normalized,
    );
    if (!matched) return;
    if (matched.id === currentUserId) {
      navigateToPage('profile');
      return;
    }
    setSelectedPublicUserId(matched.id);
    navigateToPage('public-profile');
  };

  const toggleSaveBuild = (buildId: string) => {
    const alreadySaved = savedBuildIds.includes(buildId);
    setSavedBuildIds((prev) =>
      prev.includes(buildId) ? prev.filter((id) => id !== buildId) : [...prev, buildId],
    );
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === buildId
          ? { ...b, saves: alreadySaved ? Math.max(0, b.saves - 1) : b.saves + 1 }
          : b,
      ),
    );
    if (!alreadySaved) {
      awardActionXp('helpful_vote', `save_build:${buildId}`, {
        en: `Saved build (${buildId})`,
        mn: `Билд хадгалсан (${buildId})`,
      });
    }
  };

  const addBuildComment = (buildId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === buildId
          ? {
              ...b,
              comments: [
                {
                  id: `c-${Date.now()}`,
                  author: currentAccount.username,
                  role:
                    effectiveRole === 'guest' || effectiveRole === 'user'
                      ? 'viewer'
                      : effectiveRole,
                  timestamp: 'Just now',
                  body: trimmed,
                },
                ...b.comments,
              ],
            }
          : b,
      ),
    );
    awardActionXp('build_comment', `comment:${buildId}:${trimmed.slice(0, 32).toLowerCase()}`, {
      en: `Commented on build (${buildId})`,
      mn: `Билд дээр сэтгэгдэл бичсэн (${buildId})`,
    });
  };

  const reportBuild = (buildId: string, reason: string) => {
    const build = builds.find((b) => b.id === buildId);
    if (!build || !reason.trim()) return;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actor: currentAccount.username,
        actorRole:
          effectiveRole === 'owner' ||
          effectiveRole === 'admin' ||
          effectiveRole === 'editor' ||
          effectiveRole === 'moderator'
            ? effectiveRole
            : 'moderator',
        category: 'Moderation',
        target: `${build.characterName} · ${build.title.en}`,
        action: { en: 'Flagged via User Report', mn: 'Хэрэглэгчийн мэдэгдэл бүртгэсэн' },
        note: { en: reason.trim(), mn: reason.trim() },
      },
      ...prev,
    ]);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('loreverse_community_posts_v1', JSON.stringify(posts));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [posts]);

  const toggleUpvotePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              upvoted: !p.upvoted,
              upvotes: p.upvoted ? p.upvotes - 1 : p.upvotes + 1,
            }
          : p,
      ),
    );
    if (target && !target.upvoted) {
      awardActionXp('helpful_vote', `upvote_post:${postId}`, {
        en: `Upvoted community post`,
        mn: `Нийгэмлэгийн пост дэмжсэн`,
      });
    }
  };

  const createCommunityPost = async (
    category: CommunityPost['category'],
    title: string,
    body: string,
    gameTitle: string,
  ): Promise<{ ok: boolean; error?: string; requiresAuth?: boolean }> => {
    if (!authUser) {
      return {
        ok: false,
        requiresAuth: true,
        error: translations[language].community.signInToPost,
      };
    }

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      return {
        ok: false,
        error: translations[language].community.emptyFieldsError,
      };
    }

    const newPostId = `post-${Date.now()}`;
    const newPost: CommunityPost = {
      id: newPostId,
      category,
      author: currentAccount.username,
      authorTag: `${currentXpSummary.rank.tier} · Lv.${currentXpSummary.level}`,
      timestamp: language === 'mn' ? 'Дөнгөж сая' : 'Just now',
      title: { en: cleanTitle, mn: cleanTitle },
      body: { en: cleanBody, mn: cleanBody },
      gameTitle,
      upvotes: 1,
      replies: 0,
      upvoted: true,
    };

    setPosts((prev) => [newPost, ...prev]);
    awardActionXp(
      'community_post',
      `post:${newPostId}`,
      {
        en: `Published post: ${cleanTitle.slice(0, 40)}`,
        mn: `Нийтлэл бичсэн: ${cleanTitle.slice(0, 40)}`,
      },
      true,
    );
    return { ok: true };
  };

  const addToCart = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        return prev.map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { itemId, qty: 1 }];
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    );
  };

  const clearCart = () => setCart([]);

  const acceptFriend = (id: string) => {
    setFriends((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              pendingRequest: false,
              currentActivity: { en: 'Online · Connected to squad', mn: 'Онлайн · Багт нэгдсэн' },
            }
          : f,
      ),
    );
  };

  const declineFriend = (id: string) => {
    setFriends((prev) => prev.filter((f) => f.id !== id));
  };

  const addFriendByHandle = (handle: string) => {
    const clean = handle.trim().replace(/^@/, '');
    if (!clean) return;
    setFriends((prev) => [
      {
        id: `fr-${Date.now()}`,
        username: clean,
        handle: `@${clean.toLowerCase()}`,
        status: 'Online',
        currentActivity: { en: 'Invitation sent (prototype)', mn: 'Урилга илгээсэн (загвар)' },
        mutualFriends: 1,
        rank: 'Challenger',
      },
      ...prev,
    ]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const appointModerator = (
    username: string,
    email: string,
    role: 'admin' | 'editor' | 'moderator' = 'moderator',
  ) => {
    if (!rolePermissions.canManageRolesAndSettings || !username.trim() || !email.trim()) return;
    const newMod: ModeratorMember = {
      id: `mod-${Date.now()}`,
      username: username.trim(),
      email: email.trim(),
      role,
      appointedBy: currentAccount.username,
      appointedAt: new Date().toISOString().slice(0, 10),
      reviewsCompleted: 0,
      active: true,
    };
    setModerators((prev) => [...prev, newMod]);
    const actorRole = effectiveRole === 'owner' ? 'owner' : 'admin';
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actor: currentAccount.username,
        actorRole,
        category: 'Role Change',
        target: newMod.username,
        action: { en: `Appointed as ${role}`, mn: `${role} эрх олгосон` },
        note: {
          en: `Granted ${role} access (${newMod.email}).`,
          mn: `${role} хандах эрх олгосон (${newMod.email}).`,
        },
      },
      ...prev,
    ]);
  };

  const removeModerator = (id: string) => {
    if (!rolePermissions.canManageRolesAndSettings) return;
    const target = moderators.find((m) => m.id === id);
    if (!target || target.role === 'owner') return;
    setModerators((prev) => prev.filter((m) => m.id !== id));
    const actorRole = effectiveRole === 'owner' ? 'owner' : 'admin';
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actor: currentAccount.username,
        actorRole,
        category: 'Role Change',
        target: target.username,
        action: { en: `Removed ${target.role} Role`, mn: `${target.role} эрхийг хассан` },
        note: {
          en: `Revoked staff privileges for ${target.email}.`,
          mn: `${target.email} хаягийн ажилтны эрхийг цуцалсан.`,
        },
      },
      ...prev,
    ]);
  };

  const updateBuildReviewStatus = (buildId: string, status: BuildReviewStatus, note: string) => {
    if (!rolePermissions.canReviewContentAndBuilds) return;
    const target = builds.find((b) => b.id === buildId);
    if (!target) return;
    const prevStatus = target.status;
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === buildId
          ? {
              ...b,
              status,
              reviewer: currentAccount.username,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : b,
      ),
    );
    const staffRole = effectiveRole === 'guest' || effectiveRole === 'user' ? 'moderator' : effectiveRole;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actor: currentAccount.username,
        actorRole: staffRole,
        category: 'Moderation',
        target: `${target.characterName} · ${target.title.en}`,
        action: {
          en: `Transitioned ${prevStatus} → ${status}`,
          mn: `Төлөв өөрчилсөн: ${prevStatus} → ${status}`,
        },
        note: {
          en: note.trim() || `Status updated to ${status}.`,
          mn: note.trim() || `Төлөв ${status} болж шинэчлэгдсэн.`,
        },
      },
      ...prev,
    ]);
  };

  const openAuthModal = (tab: 'signin' | 'signup' = 'signin') => {
    setAuthModalTab(tab);
    setMobileDrawerOpen(false);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  const signInWithEmail = async (
    email: string,
    password: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: translations[language].auth.notConfiguredDesc };
    }
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { ok: false, error: mapSupabaseAuthError(error, language) };
      }
      setAuthSession(data.session ?? null);
      setAuthUser(data.user ?? null);
      setAuthModalOpen(false);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: mapSupabaseAuthError(
          err instanceof Error ? { message: err.message } : null,
          language,
        ),
      };
    } finally {
      setAuthLoading(false);
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
  ): Promise<{ ok: boolean; needsEmailConfirmation?: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: translations[language].auth.notConfiguredDesc };
    }
    setAuthLoading(true);
    try {
      const emailRedirectTo = getAuthRedirectUrl();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
        },
      });
      if (error) {
        return { ok: false, error: mapSupabaseAuthError(error, language) };
      }
      // Supabase returns empty identities array when email already exists with confirmation enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          error: mapSupabaseAuthError({ code: 'user_already_exists' }, language),
        };
      }
      if (data.session) {
        setAuthSession(data.session);
        setAuthUser(data.user ?? null);
        setAuthModalOpen(false);
        return { ok: true, needsEmailConfirmation: false };
      }
      return { ok: true, needsEmailConfirmation: true };
    } catch (err) {
      return {
        ok: false,
        error: mapSupabaseAuthError(
          err instanceof Error ? { message: err.message } : null,
          language,
        ),
      };
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: translations[language].auth.notConfiguredDesc };
    }
    setOauthLoading(true);
    try {
      const redirectTo = getAuthRedirectUrl();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) {
        setOauthLoading(false);
        return { ok: false, error: mapSupabaseAuthError(error, language) };
      }
      return { ok: true };
    } catch (err) {
      setOauthLoading(false);
      return {
        ok: false,
        error: mapSupabaseAuthError(
          err instanceof Error ? { message: err.message } : null,
          language,
        ),
      };
    }
  };

  const linkGoogleAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase || !authUser) {
      return { ok: false, error: translations[language].auth.notConfiguredDesc };
    }
    setOauthLoading(true);
    try {
      const redirectTo = `${getAuthRedirectUrl()}#/profile`;
      const { error } = await supabase.auth.linkIdentity({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) {
        setOauthLoading(false);
        return { ok: false, error: mapSupabaseAuthError(error, language) };
      }
      return { ok: true };
    } catch (err) {
      setOauthLoading(false);
      return {
        ok: false,
        error: mapSupabaseAuthError(
          err instanceof Error ? { message: err.message } : null,
          language,
        ),
      };
    }
  };

  const signOut = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      setAuthSession(null);
      setAuthUser(null);
      return { ok: true };
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return { ok: false, error: mapSupabaseAuthError(error, language) };
      }
      setAuthSession(null);
      setAuthUser(null);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: mapSupabaseAuthError(
          err instanceof Error ? { message: err.message } : null,
          language,
        ),
      };
    } finally {
      setAuthLoading(false);
    }
  };

  const displayProfile = useMemo<UserProfile>(() => {
    const email = authUser?.email ?? sampleProfile.email;
    return {
      id: currentAccount.id,
      username: currentAccount.username,
      handle: currentAccount.handle,
      email,
      bio: currentAccount.bio,
      region: currentAccount.region,
      joinedDate: currentAccount.joinedDate,
      level: currentXpSummary.level,
      rank: currentXpSummary.rank.tier,
      totalXp: currentXpSummary.totalXp,
      guidesPublished: currentAccount.guidesPublished,
      postsPublished: currentAccount.postsPublished,
      helpfulVotes: currentAccount.helpfulVotes,
      achievementsUnlocked: currentAccount.achievementsUnlocked,
      achievementsTotal: currentAccount.achievementsTotal,
      hoursTracked: currentAccount.hoursTracked,
    };
  }, [authUser, currentAccount, currentXpSummary]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const value: AppContextValue = {
    page,
    setPage: navigateToPage,
    selectedGameId,
    setSelectedGameId,
    selectedBuildId,
    setSelectedBuildId,
    openGameDetails,
    openBuildDetails,
    selectedPublicUserId,
    openPublicProfile,
    globalAccounts,
    currentUserId,
    currentAccount,
    currentXpSummary,
    myPrivacy,
    updateMyPrivacy,
    themeMode,
    setThemeMode,
    resolvedTheme,
    seasonalCampaign,
    updateSeasonalCampaign,
    resetSeasonalCampaign,
    seasonalPreferences,
    updateSeasonalPreferences,
    seasonalSettingsOpen,
    setSeasonalSettingsOpen,
    campaignScheduleActive,
    isSeasonalActive,
    isSnowVisible,
    prefersReducedMotion,
    isMobileViewport,
    language,
    setLanguage,
    t: translations[language],
    previewRole,
    setPreviewRole,
    effectiveRole,
    rolePermissions,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    globalSearchOpen,
    setGlobalSearchOpen,
    globalSearchQuery,
    setGlobalSearchQuery,
    openSearchWithQuery,
    profile: displayProfile,
    games,
    userGames,
    addUserGame,
    updateUserGameStatus,
    removeUserGame,
    builds,
    savedBuildIds,
    toggleSaveBuild,
    addBuildComment,
    reportBuild,
    news,
    posts,
    toggleUpvotePost,
    createCommunityPost,
    marketplace: initialMarketplaceItems,
    cart,
    addToCart,
    updateCartQty,
    clearCart,
    marketplaceListings: marketplaceStore.listings,
    marketplaceRequests: marketplaceStore.requests,
    marketplaceOffers: marketplaceStore.offers,
    marketplaceReports: marketplaceStore.reports,
    marketplaceRestrictions: marketplaceStore.restrictions,
    marketplaceLoading,
    marketplaceError,
    refreshMarketplace,
    editingListingId,
    setEditingListingId,
    openEditListing,
    createMarketplaceListing,
    updateMarketplaceListing,
    toggleMarketplaceListingActive,
    deleteMarketplaceListing,
    createMarketplaceRequest,
    updateMarketplaceRequest,
    toggleMarketplaceRequestActive,
    deleteMarketplaceRequest,
    sendMarketplaceOffer,
    respondToMarketplaceOffer,
    reportMarketplaceTarget,
    moderateMarketplaceListing,
    moderateMarketplaceRequest,
    resolveMarketplaceReport,
    toggleMarketplaceUserRestriction,
    achievements: initialAchievements,
    friends,
    acceptFriend,
    declineFriend,
    addFriendByHandle,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    moderators,
    appointModerator,
    removeModerator,
    updateBuildReviewStatus,
    auditLogs,
    aiUsageLogs,
    systemAlerts,
    liveUserStats,
    refreshAiTelemetry,
    resolveSystemAlertEntry,
    authUser,
    authSession,
    authInitialized,
    authLoading,
    oauthLoading,
    isAuthenticated: Boolean(authUser),
    authConfigured: isSupabaseConfigured,
    authModalOpen,
    authModalTab,
    setAuthModalTab,
    openAuthModal,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    linkGoogleAccount,
    signOut,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
