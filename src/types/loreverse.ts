export type PageId =
  | 'home'
  | 'games'
  | 'game-details'
  | 'genshin-builds'
  | 'profile'
  | 'public-profile'
  | 'leaderboard'
  | 'statistics'
  | 'community'
  | 'marketplace'
  | 'post-listing'
  | 'marketplace-requests'
  | 'account-marketplace'
  | 'mongol-ai'
  | 'news'
  | 'search'
  | 'achievements'
  | 'friends'
  | 'notifications'
  | 'admin';

export type ThemeMode = 'dark' | 'light' | 'system';
export type Language = 'en' | 'mn';
export type UserRole = 'owner' | 'admin' | 'editor' | 'moderator' | 'viewer';
export type AccessRole = 'owner' | 'admin' | 'editor' | 'moderator' | 'user' | 'guest';

export type BuildReviewStatus =
  | 'Draft'
  | 'Pending Review'
  | 'In Review'
  | 'Published'
  | 'Changes Requested'
  | 'Rejected'
  | 'Outdated';

export type GenshinElement =
  | 'Pyro'
  | 'Hydro'
  | 'Electro'
  | 'Dendro'
  | 'Cryo'
  | 'Anemo'
  | 'Geo';

export type GenshinRole =
  | 'Main DPS'
  | 'Sub-DPS'
  | 'Support'
  | 'Healer'
  | 'Driver';

export interface LocalizedText {
  en: string;
  mn: string;
}

export interface GameItem {
  id: string;
  title: string;
  genre: LocalizedText;
  platforms: string[];
  releaseYear: number;
  rating: number;
  activePlayers: string;
  patchVersion: string;
  developer: string;
  image?: string;
  visualTone: 'crimson' | 'slate' | 'amber' | 'emerald';
  summary: LocalizedText;
  overview: LocalizedText;
  featuredBuildsCount: number;
  highlights: LocalizedText[];
  sourceUrl?: string;
  officialUrl?: string;
  storeUrl?: string;
  releaseDate?: string;
}

export interface BuildWeaponRec {
  name: string;
  rarity: 4 | 5;
  refinement: string;
  note: LocalizedText;
}

export interface BuildArtifactRec {
  setName: string;
  pieces: '4-Piece' | '2-Piece + 2-Piece';
  note: LocalizedText;
}

export interface BuildTeamMember {
  name: string;
  element: GenshinElement;
  role: GenshinRole;
}

export interface BuildRevision {
  id: string;
  version: string;
  patch: string;
  date: string;
  author: string;
  summary: LocalizedText;
}

export interface BuildComment {
  id: string;
  author: string;
  role: UserRole;
  timestamp: string;
  body: string;
}

export interface GenshinBuild {
  id: string;
  characterName: string;
  title: LocalizedText;
  element: GenshinElement;
  role: GenshinRole;
  weaponType: string;
  rarity: 4 | 5;
  patchVersion: string;
  status: BuildReviewStatus;
  contributor: string;
  reviewer: string;
  updatedAt: string;
  views: number;
  saves: number;
  image?: string;
  weapons: BuildWeaponRec[];
  artifacts: BuildArtifactRec[];
  mainStats: {
    sands: LocalizedText;
    goblet: LocalizedText;
    circlet: LocalizedText;
  };
  substats: LocalizedText[];
  talentPriority: LocalizedText[];
  teamComp: BuildTeamMember[];
  rotation: LocalizedText[];
  summary: LocalizedText;
  revisions: BuildRevision[];
  comments: BuildComment[];
  sourceUrl?: string;
  sourceName?: string;
}

export interface NewsItem {
  id: string;
  category: LocalizedText;
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText;
  author: string;
  publishedAt: string;
  readTime: string;
  gameTag: string;
  image?: string;
  sourceUrl?: string;
}

export interface CommunityPost {
  id: string;
  category: 'Strategy' | 'Showcase' | 'Theorycraft' | 'LFG';
  author: string;
  authorTag: string;
  timestamp: string;
  title: LocalizedText;
  body: LocalizedText;
  gameTitle: string;
  upvotes: number;
  replies: number;
  upvoted?: boolean;
}

export interface MarketplaceItem {
  id: string;
  category: 'Hardware' | 'Digital' | 'Collectibles';
  name: LocalizedText;
  seller: string;
  priceUsd: number;
  rating: number;
  stockStatus: LocalizedText;
  image?: string;
  description: LocalizedText;
}

export interface AchievementItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  game: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Crimson';
  progress: number;
  target: number;
  unlockedAt?: string;
}

export interface FriendItem {
  id: string;
  username: string;
  handle: string;
  status: 'Online' | 'In Game' | 'Offline';
  currentActivity: LocalizedText;
  mutualFriends: number;
  rank: string;
  pendingRequest?: boolean;
}

export interface NotificationItemData {
  id: string;
  type: 'build' | 'friend' | 'moderation' | 'system';
  title: LocalizedText;
  message: LocalizedText;
  timestamp: string;
  read: boolean;
  targetPage?: PageId;
}

export interface ModeratorMember {
  id: string;
  username: string;
  email: string;
  role: 'owner' | 'admin' | 'editor' | 'moderator';
  appointedBy: string;
  appointedAt: string;
  reviewsCompleted: number;
  active: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: 'owner' | 'admin' | 'editor' | 'moderator';
  category: 'Role Change' | 'Moderation';
  target: string;
  action: LocalizedText;
  note: LocalizedText;
}

export type AccountRankTier =
  | 'Rookie'
  | 'Explorer'
  | 'Vanguard'
  | 'Master'
  | 'Grandmaster'
  | 'Legend';

export type LeaderboardTimeframe = 'daily' | 'weekly' | 'monthly' | 'allTime';

export type XpEventSource =
  | 'account_init'
  | 'community_post'
  | 'build_guide'
  | 'helpful_vote'
  | 'achievement_unlock'
  | 'build_comment'
  | 'daily_session'
  | 'suspicious_injection';

export interface XpEvent {
  id: string;
  userId: string;
  dedupeKey: string;
  source: XpEventSource;
  rawXp: number;
  timestamp: string;
  periodBuckets: LeaderboardTimeframe[];
  description: LocalizedText;
}

export interface RejectedXpEvent {
  event: XpEvent;
  reason: 'duplicate' | 'invalid_amount' | 'unverified_source';
}

export interface RankHistoryEntry {
  id: string;
  previousRank: AccountRankTier;
  newRank: AccountRankTier;
  levelReached: number;
  totalXpAtPromotion: number;
  achievedAt: string;
  reason: LocalizedText;
}

export interface UserPrivacySettings {
  showTotalXp: boolean;
  showOnLeaderboard: boolean;
}

export interface PublicPlayerAccount {
  id: string;
  username: string;
  handle: string;
  avatarInitials: string;
  avatarTone: 'crimson' | 'slate' | 'amber' | 'emerald' | 'indigo';
  role: UserRole;
  region: string;
  joinedDate: string;
  bio: LocalizedText;
  privacy: UserPrivacySettings;
  guidesPublished: number;
  postsPublished: number;
  helpfulVotes: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  hoursTracked: number;
  xpEvents: XpEvent[];
  rankHistory: RankHistoryEntry[];
}

export interface UserProfile {
  id: string;
  username: string;
  handle: string;
  email: string;
  bio: LocalizedText;
  region: string;
  joinedDate: string;
  level: number;
  rank: AccountRankTier;
  totalXp: number;
  guidesPublished: number;
  postsPublished: number;
  helpfulVotes: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  hoursTracked: number;
}

export type UserGameStatus =
  | 'Playing'
  | 'Active'
  | 'Paused'
  | 'Completed'
  | 'Planning'
  | 'Dropped';

export interface UserSavedGame {
  id: string;
  userId: string;
  gameId: string;
  title: string;
  image?: string;
  visualTone: GameItem['visualTone'];
  status: UserGameStatus;
  addedAt: string;
  updatedAt: string;
}

export type MarketplaceListingCategory =
  | 'account'
  | 'item'
  | 'currency'
  | 'service'
  | 'other';

export type MarketplaceModerationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'flagged';

export type AccountSaleStatus = 'available' | 'reserved' | 'sold';

export type MarketplaceRequestCategory =
  | 'account_search'
  | 'item_buy'
  | 'currency_buy'
  | 'service_order'
  | 'other';

export type MarketplaceCurrency = 'MNT' | 'USD';

export interface MarketplaceListingImage {
  id: string;
  listingId: string;
  url: string;
  sortOrder: number;
}

export interface MarketplaceListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerHandle: string;
  category: MarketplaceListingCategory;
  title: string;
  description: string;
  gameName: string;
  price: number;
  currency: MarketplaceCurrency;
  images: MarketplaceListingImage[];
  contactMethod: string;
  location?: string;
  expiresAt: string;
  isActive: boolean;
  isFeatured: boolean;
  moderationStatus: MarketplaceModerationStatus;
  moderationNote?: string;
  serverRegion?: string;
  accountLevel?: string;
  accountRank?: string;
  characterSkinDetails?: string;
  saleStatus?: AccountSaleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterHandle: string;
  category: MarketplaceRequestCategory;
  title: string;
  gameName: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  currency: MarketplaceCurrency;
  imageUrl?: string;
  contactMethod: string;
  expiresAt: string;
  isActive: boolean;
  moderationStatus: MarketplaceModerationStatus;
  moderationNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceOffer {
  id: string;
  targetType: 'listing' | 'request';
  targetId: string;
  senderId: string;
  senderName: string;
  senderHandle: string;
  priceOffer: number;
  currency: MarketplaceCurrency;
  message: string;
  contactMethod: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface MarketplaceReport {
  id: string;
  targetType: 'listing' | 'request';
  targetId: string;
  targetTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: string;
}

export interface MarketplaceUserRestriction {
  userId: string;
  username: string;
  reason: string;
  restrictedBy: string;
  restrictedAt: string;
  active: boolean;
}

export type QuestionCategory =
  | 'general_knowledge'
  | 'science_technology'
  | 'mathematics'
  | 'history_geography'
  | 'education_learning'
  | 'programming_engineering'
  | 'business_entrepreneurship'
  | 'finance_economics'
  | 'health_wellness'
  | 'news_current_events'
  | 'anime_manga_entertainment'
  | 'games_guides'
  | 'genshin_builds_analysis'
  | 'game_rankings_comparisons'
  | 'translation_language'
  | 'writing_content'
  | 'logic_reasoning'
  | 'personal_productivity'
  | 'image_document_understanding'
  | 'casual_creative'
  | 'open_ended';

export type AiRouteStrategy =
  | 'direct_llm'
  | 'math_verification'
  | 'programming_reasoning'
  | 'current_info_search'
  | 'game_knowledge'
  | 'document_retrieval'
  | 'multi_step_reasoning'
  | 'clarification'
  | 'uncertainty_honest';

export type AiTaskComplexity = 'fast' | 'standard' | 'complex';

export type AiScriptProfile = 'mn-cyrillic' | 'mn-latin' | 'mn-en-mixed' | 'en' | 'other';

export type AiVerificationStatus =
  | 'verified_math'
  | 'verified_catalog'
  | 'verified_document'
  | 'verified_web'
  | 'false_premise_rejected'
  | 'clarification_needed'
  | 'unverified_uncertainty'
  | 'llm_reasoned';

export interface AiAttachment {
  id: string;
  kind: 'document' | 'image';
  name: string;
  mimeType: string;
  textContent?: string;
  dataUrl?: string;
  sizeBytes: number;
}

export interface AiProviderDiagnostics {
  providerUsed: 'gemini' | 'openai' | 'deterministic-tool' | 'grounded-local' | 'none';
  modelUsed: string;
  fallbackUsed: boolean;
  attempts: number;
  errorClassification?:
    | 'timeout'
    | 'rate_limit'
    | 'auth_error'
    | 'invalid_request'
    | 'model_not_found'
    | 'network_error'
    | 'server_error';
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  latencyMs?: number;
}

export interface AiSourceRef {
  title: string;
  type: 'game' | 'build' | 'listing' | 'request' | 'guide' | 'news' | 'database' | 'document' | 'web' | 'verification';
  refId: string;
  url?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: AiSourceRef[];
  createdAt: string;
  mode?: 'live-edge' | 'grounded-local';
  category?: QuestionCategory;
  routeStrategy?: AiRouteStrategy;
  verificationStatus?: AiVerificationStatus;
  diagnostics?: AiProviderDiagnostics;
  attachments?: Pick<AiAttachment, 'id' | 'kind' | 'name' | 'mimeType' | 'sizeBytes'>[];
}

export interface AiConversation {
  id: string;
  userId: string;
  title: string;
  messages: AiChatMessage[];
  updatedAt: string;
}

export interface AiGuestQuota {
  limit: number;
  used: number;
  remaining: number;
  dateKey: string;
}

export interface AiUsageLogEntry {
  id: string;
  endpoint: 'lore-ai' | 'admin-ai';
  actorRole: AccessRole;
  status: 'success' | 'quota_exceeded' | 'unauthorized' | 'error';
  tokensUsed: number;
  errorCode?: string;
  createdAt: string;
}

export interface SystemAlertEntry {
  id: string;
  source: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
  resolved: boolean;
  createdAt: string;
}

export interface AdminAiSnapshot {
  dataSource: 'supabase-live' | 'local-store';
  totalUsers: number | null;
  activeUsers7d: number | null;
  totalGames: number;
  totalListings: number;
  listingsToday: number;
  pendingListings: number;
  accountListings: number;
  totalRequests: number;
  newRequestsToday: number;
  openReportsCount: number;
  totalReportsCount: number;
  topGamesByListings: { game: string; count: number }[];
  mostReportedTargets: { targetId: string; title: string; count: number }[];
  aiTotalCalls: number;
  aiQuotaHits: number;
  aiErrors: number;
  unresolvedAlertsCount: number;
}

export type SnowIntensity = 'off' | 'gentle' | 'festive';
export type SeasonalDeviceScope = 'all' | 'desktop' | 'mobile';

export interface SeasonalUserPreferences {
  themeEnabled: boolean;
  snowEnabled: boolean;
  intensity: SnowIntensity;
  deviceScope: SeasonalDeviceScope;
}

export interface WinterChallengeItem {
  id: string;
  title: LocalizedText;
  gameName: string;
  objective: LocalizedText;
  status: 'open' | 'upcoming' | 'ended';
}

export interface SeasonalCampaignConfig {
  id: string;
  seasonYear: number;
  enabled: boolean;
  autoSchedule: boolean;
  startAt: string;
  endAt: string;
  eventTitle: LocalizedText;
  eventSubtitle: LocalizedText;
  bannerNote: LocalizedText;
  featuredGameIds: string[];
  marketplaceCategoryHighlight: MarketplaceListingCategory | 'all';
  challenges: WinterChallengeItem[];
}

export type ConnectedProviderId = 'google' | 'steam' | 'discord' | 'twitch';

export type SteamApiSyncStatus =
  | 'verified_openid_only'
  | 'synced'
  | 'private_profile'
  | 'api_unconfigured'
  | 'rate_limited'
  | 'error';

export interface ConnectedAccountSummary {
  id: string;
  provider: ConnectedProviderId;
  providerUserId: string;
  providerUsername?: string | null;
  avatarUrl?: string | null;
  profileUrl?: string | null;
  verified: boolean;
  connectedAt: string;
  updatedAt: string;
}

export interface SteamRecentGameSummary {
  appid: number;
  name: string;
  playtime2WeeksMinutes: number | null;
  playtimeForeverMinutes: number | null;
  imgIconUrl: string | null;
}

export interface SteamGameLibraryItem {
  appid: number;
  name: string;
  playtime_forever_minutes: number | null;
  playtime_2weeks_minutes: number | null;
  img_icon_url: string | null;
  rtime_last_played: string | null;
  is_recently_played: boolean;
  synced_at: string;
}

export interface SteamProfileSummary {
  id: string;
  steamId64: string;
  personaName: string;
  profileUrl: string | null;
  avatarUrl: string | null;
  avatarFullUrl: string | null;
  communityVisibilityState: number | null;
  isProfilePublic: boolean;
  showOnPublicProfile: boolean;
  totalGames: number | null;
  totalPlaytimeMinutes: number | null;
  recentlyPlayed: SteamRecentGameSummary[];
  apiSyncStatus: SteamApiSyncStatus;
  lastSyncError: string | null;
  verifiedAt: string;
  lastSyncedAt: string | null;
}

export interface SteamConnectionStatus {
  linked: boolean;
  apiConfigured: boolean;
  steamId64: string | null;
  account: ConnectedAccountSummary | null;
  profile: SteamProfileSummary | null;
  games: SteamGameLibraryItem[];
  libraryCount: number;
}

export type GooglePlayTakeoutSource = 'installs' | 'library' | 'purchases';

export interface GooglePlayTakeoutApp {
  packageName: string;
  title: string;
  source: GooglePlayTakeoutSource;
  acquiredAt?: string;
  documentType?: string;
}

export interface GooglePlayTakeoutParseResult {
  apps: GooglePlayTakeoutApp[];
  filesProcessed: number;
  skippedNonAppCount: number;
  skippedIncompleteCount: number;
  warnings: string[];
}

