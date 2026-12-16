import { generateGroundedLocalUniversalReply } from './ai/localUniversalResponder';
import { buildAiRoutingPlan } from './ai/router';
import { isPubliclyVisibleListing, isPubliclyVisibleRequest } from './marketplaceRepo';
import { formatMarketplacePrice, validateNoSensitiveCredentials } from './marketplaceSecurity';
import { isStaffAccessRole } from './rbac';
import { supabase } from './supabase';
import {
  AccessRole,
  AdminAiSnapshot,
  AiAttachment,
  AiChatMessage,
  AiConversation,
  AiGuestQuota,
  AiProviderDiagnostics,
  AiRouteStrategy,
  AiSourceRef,
  AiUsageLogEntry,
  AiVerificationStatus,
  GameItem,
  GenshinBuild,
  Language,
  MarketplaceListing,
  MarketplaceReport,
  MarketplaceRequest,
  NewsItem,
  QuestionCategory,
  SystemAlertEntry,
} from '../types/loreverse';

export const GUEST_DAILY_AI_LIMIT = 5;

const GUEST_SESSION_KEY = 'loreverse_guest_ai_session_v1';
const GUEST_QUOTA_KEY = 'loreverse_guest_ai_quota_v1';
const CONVERSATIONS_KEY_PREFIX = 'loreverse_ai_conversations_v1_';
const TELEMETRY_KEY = 'loreverse_ai_telemetry_v1';

interface StoredTelemetry {
  usageLogs: AiUsageLogEntry[];
  systemAlerts: SystemAlertEntry[];
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getOrCreateGuestSessionId(): string {
  if (typeof window === 'undefined') return 'guest-server';
  try {
    const existing = window.localStorage.getItem(GUEST_SESSION_KEY);
    if (existing) return existing;
    const generated = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(GUEST_SESSION_KEY, generated);
    return generated;
  } catch {
    return 'guest-local';
  }
}

export function loadGuestQuota(): AiGuestQuota {
  const today = getTodayKey();
  const base: AiGuestQuota = {
    limit: GUEST_DAILY_AI_LIMIT,
    used: 0,
    remaining: GUEST_DAILY_AI_LIMIT,
    dateKey: today,
  };
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(GUEST_QUOTA_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AiGuestQuota>;
    if (parsed.dateKey !== today) return base;
    const limit = Math.max(0, Math.min(100, Number(parsed.limit ?? GUEST_DAILY_AI_LIMIT)));
    const used = Math.max(0, Math.min(limit, Number(parsed.used ?? 0)));
    return {
      limit,
      used,
      remaining: Math.max(0, limit - used),
      dateKey: today,
    };
  } catch {
    return base;
  }
}

export function saveGuestQuota(quota: AiGuestQuota): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_QUOTA_KEY, JSON.stringify(quota));
  } catch {
    // Ignore storage failures
  }
}

export function loadUserConversations(userId: string): AiConversation[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`${CONVERSATIONS_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AiConversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserConversations(userId: string, list: AiConversation[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${CONVERSATIONS_KEY_PREFIX}${userId}`, JSON.stringify(list));
  } catch {
    // Ignore storage failures
  }
}

export async function syncUserConversationsFromSupabase(
  userId: string,
  authUuid: string | null,
): Promise<AiConversation[]> {
  const local = loadUserConversations(userId);
  if (!supabase || !authUuid) return local;

  try {
    const { data: convs, error: convErr } = await supabase
      .from('ai_conversations')
      .select('id, title, updated_at')
      .eq('user_id', authUuid)
      .order('updated_at', { ascending: false })
      .limit(20);

    if (convErr || !convs) return local;
    if (convs.length === 0) {
      const localOnly = local.filter(
        (c) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c.id),
      );
      saveUserConversations(userId, localOnly);
      return localOnly;
    }

    const convIds = convs.map((c) => c.id);
    const { data: msgs } = await supabase
      .from('ai_messages')
      .select('id, conversation_id, role, content, sources, created_at')
      .in('conversation_id', convIds)
      .order('created_at', { ascending: true });

    const mapped: AiConversation[] = convs.map((c) => ({
      id: String(c.id),
      userId,
      title: String(c.title),
      updatedAt: String(c.updated_at),
      messages: (msgs ?? [])
        .filter((m) => String(m.conversation_id) === String(c.id))
        .map((m) => ({
          id: String(m.id),
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.content),
          sources: Array.isArray(m.sources) ? (m.sources as AiSourceRef[]) : [],
          createdAt: String(m.created_at),
          mode: 'live-edge',
        })),
    }));

    saveUserConversations(userId, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function deleteUserConversationInSupabase(
  conversationId: string,
  authUuid: string | null,
): Promise<void> {
  if (!supabase || !authUuid) return;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)) {
    return;
  }
  try {
    await supabase
      .from('ai_conversations')
      .delete()
      .eq('id', conversationId)
      .eq('user_id', authUuid);
  } catch {
    // Keep local deletion state on network fallback
  }
}

export function loadAiTelemetry(): StoredTelemetry {
  if (typeof window === 'undefined') {
    return { usageLogs: [], systemAlerts: [] };
  }
  try {
    const raw = window.localStorage.getItem(TELEMETRY_KEY);
    if (!raw) return { usageLogs: [], systemAlerts: [] };
    const parsed = JSON.parse(raw) as Partial<StoredTelemetry>;
    return {
      usageLogs: Array.isArray(parsed.usageLogs) ? parsed.usageLogs : [],
      systemAlerts: Array.isArray(parsed.systemAlerts) ? parsed.systemAlerts : [],
    };
  } catch {
    return { usageLogs: [], systemAlerts: [] };
  }
}

export function recordAiTelemetry(
  entry: Omit<AiUsageLogEntry, 'id' | 'createdAt'>,
  alert?: Omit<SystemAlertEntry, 'id' | 'createdAt' | 'resolved'>,
): StoredTelemetry {
  const prev = loadAiTelemetry();
  const nextLog: AiUsageLogEntry = {
    ...entry,
    id: `ai-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const nextAlerts = alert
    ? [
        {
          ...alert,
          id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          resolved: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.systemAlerts,
      ].slice(0, 50)
    : prev.systemAlerts;

  const next: StoredTelemetry = {
    usageLogs: [nextLog, ...prev.usageLogs].slice(0, 120),
    systemAlerts: nextAlerts,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function resolveLocalSystemAlert(alertId: string): StoredTelemetry {
  const prev = loadAiTelemetry();
  const next: StoredTelemetry = {
    ...prev,
    systemAlerts: prev.systemAlerts.map((a) =>
      a.id === alertId ? { ...a, resolved: true } : a,
    ),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export interface LoreAiContext {
  games: GameItem[];
  builds: GenshinBuild[];
  listings: MarketplaceListing[];
  requests: MarketplaceRequest[];
  news: NewsItem[];
}

export function runGroundedLocalLoreAi(
  query: string,
  language: Language,
  ctx: LoreAiContext,
  history: AiChatMessage[] = [],
  attachments: AiAttachment[] = [],
): {
  reply: string;
  sources: AiSourceRef[];
  category: QuestionCategory;
  routeStrategy: AiRouteStrategy;
  verificationStatus: AiVerificationStatus;
  diagnostics: AiProviderDiagnostics;
} {
  const plan = buildAiRoutingPlan({
    query,
    uiLanguage: language,
    history,
    attachments,
  });
  const res = generateGroundedLocalUniversalReply({
    plan,
    context: ctx,
  });
  return {
    ...res,
    category: plan.classification.primaryCategory,
    routeStrategy: plan.strategy,
  };
}

async function extractEdgeHttpError(error: unknown): Promise<{
  status?: number;
  message?: string;
  guestQuota?: { limit: number; used: number; remaining: number };
  isNetworkOrMissingFn: boolean;
}> {
  if (!error || typeof error !== 'object') {
    return { isNetworkOrMissingFn: true };
  }
  const errObj = error as { name?: string; message?: string; context?: Response };
  const errName = errObj.name ?? '';
  if (errName === 'FunctionsFetchError' || errName === 'FunctionsRelayError') {
    return { message: errObj.message, isNetworkOrMissingFn: true };
  }
  const res = errObj.context;
  if (!res || typeof res.status !== 'number') {
    return { message: errObj.message, isNetworkOrMissingFn: true };
  }
  const status = res.status;
  // HTTP 404 without JSON error from Supabase gateway means the function isn't deployed
  if (status === 404) {
    try {
      const cloned = res.clone();
      const body = (await cloned.json()) as { error?: string };
      if (body?.error && body.error.toLowerCase().includes('conversation')) {
        return { status, message: body.error, isNetworkOrMissingFn: false };
      }
    } catch {
      // Not our JSON 404
    }
    return { status, isNetworkOrMissingFn: true };
  }

  try {
    const cloned = res.clone();
    const body = (await cloned.json()) as {
      error?: string;
      guestQuota?: { limit: number; used: number; remaining: number };
    };
    return {
      status,
      message: body?.error || errObj.message,
      guestQuota: body?.guestQuota,
      isNetworkOrMissingFn: status >= 500,
    };
  } catch {
    return { status, message: errObj.message, isNetworkOrMissingFn: status >= 500 };
  }
}

export async function askMongolAi(params: {
  query: string;
  language: Language;
  isAuthenticated: boolean;
  userId: string;
  actorRole: AccessRole;
  conversationId?: string;
  history?: AiChatMessage[];
  attachments?: AiAttachment[];
  context: LoreAiContext;
}): Promise<{
  ok: boolean;
  reply?: string;
  sources: AiSourceRef[];
  error?: string;
  guestQuota?: AiGuestQuota;
  conversationId?: string;
  mode: 'live-edge' | 'grounded-local';
  category?: QuestionCategory;
  routeStrategy?: AiRouteStrategy;
  verificationStatus?: AiVerificationStatus;
  diagnostics?: AiProviderDiagnostics;
}> {
  const {
    query,
    language,
    isAuthenticated,
    actorRole,
    conversationId,
    history = [],
    attachments = [],
    context,
  } = params;

  const attachmentTexts = attachments
    .filter((a) => a.kind === 'document' && a.textContent)
    .map((a) => a.textContent);
  const credError = validateNoSensitiveCredentials([query, ...attachmentTexts], language);
  if (credError) {
    return { ok: false, error: credError, sources: [], mode: 'grounded-local' };
  }

  const guestSessionId = getOrCreateGuestSessionId();
  let currentQuota = loadGuestQuota();

  if (!isAuthenticated && !supabase && currentQuota.remaining <= 0) {
    recordAiTelemetry({
      endpoint: 'lore-ai',
      actorRole: 'guest',
      status: 'quota_exceeded',
      tokensUsed: 0,
    });
    return {
      ok: false,
      error:
        language === 'mn'
          ? `Guest хэрэглэгчийн өдрийн хязгаар (${currentQuota.limit}/${currentQuota.limit}) дууссан байна. Нэвтэрч ярианы түүхээ хадгалаарай.`
          : `Guest daily quota (${currentQuota.limit}/${currentQuota.limit}) reached. Sign in to continue and save chat history.`,
      sources: [],
      guestQuota: currentQuota,
      mode: 'grounded-local',
    };
  }

  // Run universal pre-analysis, context compression, math & verification planning on client as well
  const plan = buildAiRoutingPlan({
    query,
    uiLanguage: language,
    history,
    attachments,
  });

  // Only pass UUID conversationIds to server; temporary local `conv-*` ids mean new server conversation
  const serverConversationId =
    conversationId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
      ? conversationId
      : undefined;

  // Attempt live Supabase Edge Function `lore-ai` with full universal context & attachments
  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('lore-ai', {
        body: {
          message: query,
          language,
          conversationId: serverConversationId,
          guestSessionId,
          history: plan.memoryContext.recentTurns,
          compressedSummary: plan.memoryContext.compressedSummary,
          userPreferences: plan.memoryContext.userPreferences,
          routingHints: {
            category: plan.classification.primaryCategory,
            strategy: plan.strategy,
            complexity: plan.complexity,
            needsWebSearch: plan.needsWebSearch,
            preferredLanguage: plan.analysis.preferredResponseLanguage,
            preservedIdentifiers: plan.analysis.preservedIdentifiers,
            mathResult: plan.mathResult.matched ? plan.mathResult : undefined,
          },
          documents: attachments
            .filter((a) => a.kind === 'document' && a.textContent)
            .slice(0, 3)
            .map((a) => ({
              name: a.name,
              textContent: a.textContent!.slice(0, 12000),
            })),
          images: attachments
            .filter((a) => a.kind === 'image' && a.dataUrl)
            .slice(0, 3)
            .map((a) => ({
              name: a.name,
              dataUrl: a.dataUrl!,
            })),
        },
        headers: !isAuthenticated ? { 'x-guest-session-id': guestSessionId } : undefined,
      });

      if (error) {
        const parsedErr = await extractEdgeHttpError(error);
        if (!parsedErr.isNetworkOrMissingFn) {
          // Do not mask explicit server validation/auth/quota errors with fake local success
          if (!isAuthenticated && parsedErr.guestQuota) {
            currentQuota = { ...parsedErr.guestQuota, dateKey: getTodayKey() };
            saveGuestQuota(currentQuota);
          }
          recordAiTelemetry({
            endpoint: 'lore-ai',
            actorRole,
            status: parsedErr.status === 429 ? 'quota_exceeded' : 'error',
            tokensUsed: 0,
            errorCode: parsedErr.status ? String(parsedErr.status) : undefined,
          });
          return {
            ok: false,
            error: parsedErr.message || 'Server request failed.',
            sources: [],
            guestQuota: !isAuthenticated ? currentQuota : undefined,
            mode: 'live-edge',
          };
        }
      } else if (data && typeof data === 'object' && 'reply' in data) {
        const payload = data as {
          reply: string;
          sources?: AiSourceRef[];
          conversationId?: string;
          guestQuota?: { limit: number; used: number; remaining: number } | null;
          category?: QuestionCategory;
          routeStrategy?: AiRouteStrategy;
          verificationStatus?: AiVerificationStatus;
          diagnostics?: AiProviderDiagnostics;
        };

        if (!isAuthenticated && payload.guestQuota) {
          currentQuota = {
            ...payload.guestQuota,
            dateKey: getTodayKey(),
          };
          saveGuestQuota(currentQuota);
        }

        recordAiTelemetry({
          endpoint: 'lore-ai',
          actorRole,
          status: 'success',
          tokensUsed:
            payload.diagnostics?.totalTokens ??
            Math.ceil((query.length + payload.reply.length) / 4),
        });

        return {
          ok: true,
          reply: payload.reply,
          sources: Array.isArray(payload.sources) ? payload.sources : [],
          conversationId: payload.conversationId,
          guestQuota: !isAuthenticated ? currentQuota : undefined,
          mode: 'live-edge',
          category: payload.category ?? plan.classification.primaryCategory,
          routeStrategy: payload.routeStrategy ?? plan.strategy,
          verificationStatus: payload.verificationStatus ?? plan.verification.verificationStatus,
          diagnostics: payload.diagnostics,
        };
      }
    } catch {
      // Fall back to grounded local engine only when Edge Function is unreachable/unconfigured
    }
  }

  // Universal local grounded & deterministic tool engine fallback
  const local = generateGroundedLocalUniversalReply({ plan, context });

  if (!isAuthenticated) {
    const nextUsed = Math.min(currentQuota.limit, currentQuota.used + 1);
    currentQuota = {
      limit: currentQuota.limit,
      used: nextUsed,
      remaining: Math.max(0, currentQuota.limit - nextUsed),
      dateKey: getTodayKey(),
    };
    saveGuestQuota(currentQuota);
  }

  recordAiTelemetry({
    endpoint: 'lore-ai',
    actorRole,
    status: 'success',
    tokensUsed: Math.ceil((query.length + local.reply.length) / 4),
  });

  return {
    ok: true,
    reply: local.reply,
    sources: local.sources,
    conversationId,
    guestQuota: !isAuthenticated ? currentQuota : undefined,
    mode: 'grounded-local',
    category: plan.classification.primaryCategory,
    routeStrategy: plan.strategy,
    verificationStatus: local.verificationStatus,
    diagnostics: local.diagnostics,
  };
}

export function buildRealAdminSnapshot(params: {
  totalUsers: number | null;
  activeUsers7d: number | null;
  gamesCount: number;
  listings: MarketplaceListing[];
  requests: MarketplaceRequest[];
  reports: MarketplaceReport[];
  telemetry: StoredTelemetry;
  dataSource: 'supabase-live' | 'local-store';
}): AdminAiSnapshot {
  const {
    totalUsers,
    activeUsers7d,
    gamesCount,
    listings,
    requests,
    reports,
    telemetry,
    dataSource,
  } = params;

  const todayPrefix = getTodayKey();
  const listingsToday = listings.filter((l) => l.createdAt.startsWith(todayPrefix)).length;
  const pendingListings = listings.filter((l) => l.moderationStatus === 'pending').length;
  const accountListings = listings.filter((l) => l.category === 'account').length;
  const newRequestsToday = requests.filter((r) => r.createdAt.startsWith(todayPrefix)).length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const gameMap = new Map<string, number>();
  for (const l of listings) {
    gameMap.set(l.gameName, (gameMap.get(l.gameName) ?? 0) + 1);
  }
  const topGamesByListings = Array.from(gameMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([game, count]) => ({ game, count }));

  const reportMap = new Map<string, { targetId: string; title: string; count: number }>();
  for (const rep of reports) {
    const existing = reportMap.get(rep.targetId) ?? {
      targetId: rep.targetId,
      title: rep.targetTitle,
      count: 0,
    };
    existing.count += 1;
    reportMap.set(rep.targetId, existing);
  }
  const mostReportedTargets = Array.from(reportMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    dataSource,
    totalUsers,
    activeUsers7d,
    totalGames: gamesCount,
    totalListings: listings.length,
    listingsToday,
    pendingListings,
    accountListings,
    totalRequests: requests.length,
    newRequestsToday,
    openReportsCount,
    totalReportsCount: reports.length,
    topGamesByListings,
    mostReportedTargets,
    aiTotalCalls: telemetry.usageLogs.length,
    aiQuotaHits: telemetry.usageLogs.filter((l) => l.status === 'quota_exceeded').length,
    aiErrors: telemetry.usageLogs.filter(
      (l) => l.status === 'error' || l.status === 'unauthorized',
    ).length,
    unresolvedAlertsCount: telemetry.systemAlerts.filter((a) => !a.resolved).length,
  };
}

export function runGroundedLocalAdminAi(
  question: string,
  language: Language,
  actorRole: AccessRole,
  snapshot: AdminAiSnapshot,
  alerts: SystemAlertEntry[],
): string {
  const q = question.trim().toLowerCase();
  const isMn = language === 'mn';

  const topGamesText =
    snapshot.topGamesByListings.length > 0
      ? snapshot.topGamesByListings.map((g) => `${g.game} (${g.count})`).join(', ')
      : isMn
        ? 'Тоглоомын зар бүртгэгдээгүй байна'
        : 'No listings recorded';

  const reportedText =
    snapshot.mostReportedTargets.length > 0
      ? snapshot.mostReportedTargets.map((r) => `${r.title} (${r.count})`).join(', ')
      : isMn
        ? 'Гомдол бүртгэгдсэн зар байхгүй байна'
        : 'No reported items';

  const unresolvedAlerts = alerts.filter((a) => !a.resolved);
  const alertsText =
    unresolvedAlerts.length > 0
      ? unresolvedAlerts
          .slice(0, 3)
          .map((a) => `[${a.severity.toUpperCase()}] ${a.source}: ${a.message}`)
          .join(' | ')
      : isMn
        ? 'Шийдвэрлээгүй системийн алдаа бүртгэгдээгүй байна.'
        : 'No unresolved system errors recorded.';

  const lines: string[] = [];

  if (q.includes('өнөөдөр') || q.includes('today') || q.includes('шинэ зар') || q.includes('new listing')) {
    lines.push(
      isMn
        ? `• Өнөөдөр нэмэгдсэн шинэ зар: ${snapshot.listingsToday} (Нийт зар: ${snapshot.totalListings}).`
        : `• New listings created today: ${snapshot.listingsToday} (Total listings: ${snapshot.totalListings}).`,
    );
  }
  if (q.includes('батлах') || q.includes('pending') || q.includes('хүлээгд')) {
    lines.push(
      isMn
        ? `• Баталгаажуулалт хүлээж буй зар: ${snapshot.pendingListings}.`
        : `• Listings pending verification: ${snapshot.pendingListings}.`,
    );
  }
  if (q.includes('хүсэлт') || q.includes('request')) {
    lines.push(
      isMn
        ? `• Нийт хэрэглэгчийн хүсэлт: ${snapshot.totalRequests} (Өнөөдөр шинэ: ${snapshot.newRequestsToday}).`
        : `• Total player requests: ${snapshot.totalRequests} (New today: ${snapshot.newRequestsToday}).`,
    );
  }
  if (q.includes('account') || q.includes('аккаунт')) {
    lines.push(
      isMn
        ? `• Account худалдах зар: ${snapshot.accountListings}.`
        : `• Game account sales listings: ${snapshot.accountListings}.`,
    );
  }
  if (q.includes('аль тоглоом') || q.includes('хамгийн их') || q.includes('which game') || q.includes('top game')) {
    lines.push(
      isMn
        ? `• Хамгийн их зартай тоглоомууд: ${topGamesText}.`
        : `• Top games by listing count: ${topGamesText}.`,
    );
  }
  if (q.includes('гомдол') || q.includes('report')) {
    lines.push(
      isMn
        ? `• Гомдлын байдал: Нийт ${snapshot.totalReportsCount}, Нээлттэй ${snapshot.openReportsCount}. Хамгийн их гомдолтой: ${reportedText}.`
        : `• Reports: ${snapshot.totalReportsCount} total, ${snapshot.openReportsCount} open. Most reported: ${reportedText}.`,
    );
  }
  if (q.includes('алдаа') || q.includes('анхааруулга') || q.includes('error') || q.includes('alert') || q.includes('quota') || q.includes('ai')) {
    lines.push(
      isMn
        ? `• AI & Системийн төлөв: Нийт AI дуудалт ${snapshot.aiTotalCalls}, Guest quota тулсан ${snapshot.aiQuotaHits}, Алдаа/зөвшөөрөлгүй ${snapshot.aiErrors}. Системийн анхааруулга: ${alertsText}`
        : `• AI & System Status: ${snapshot.aiTotalCalls} AI calls, ${snapshot.aiQuotaHits} guest quota hits, ${snapshot.aiErrors} errors/unauthorized. Alerts: ${alertsText}`,
    );
  }

  if (lines.length === 0) {
    return isMn
      ? [
          `Бодит статистикийн тойм (Эрх: ${actorRole} · Эх сурвалж: ${snapshot.dataSource}):`,
          `• Хэрэглэгч: Нийт ${snapshot.totalUsers ?? 'Мэдээлэл байхгүй'} · Идэвхтэй (7 хоног) ${snapshot.activeUsers7d ?? 'Мэдээлэл байхгүй'}`,
          `• Тоглоом: ${snapshot.totalGames}`,
          `• Marketplace зар: Нийт ${snapshot.totalListings} · Өнөөдөр ${snapshot.listingsToday} · Батлах хүлээгдэж буй ${snapshot.pendingListings} · Account зар ${snapshot.accountListings}`,
          `• Хүсэлтүүд: Нийт ${snapshot.totalRequests} · Өнөөдөр шинэ ${snapshot.newRequestsToday}`,
          `• Гомдол: Нээлттэй ${snapshot.openReportsCount} / Нийт ${snapshot.totalReportsCount} (${reportedText})`,
          `• Хамгийн их зартай тоглоом: ${topGamesText}`,
          `• AI хэрэглээ: ${snapshot.aiTotalCalls} дуудалт · Quota тулсан ${snapshot.aiQuotaHits} · Системийн алдаа: ${alertsText}`,
        ].join('\n')
      : [
          `Verified Platform Snapshot (Role: ${actorRole} · Source: ${snapshot.dataSource}):`,
          `• Users: ${snapshot.totalUsers ?? 'Unavailable'} total · ${snapshot.activeUsers7d ?? 'Unavailable'} active (7d)`,
          `• Games in catalog: ${snapshot.totalGames}`,
          `• Marketplace Listings: ${snapshot.totalListings} total · ${snapshot.listingsToday} today · ${snapshot.pendingListings} pending · ${snapshot.accountListings} account sales`,
          `• Player Requests: ${snapshot.totalRequests} total · ${snapshot.newRequestsToday} new today`,
          `• Reports: ${snapshot.openReportsCount} open / ${snapshot.totalReportsCount} total (${reportedText})`,
          `• Top games by listings: ${topGamesText}`,
          `• AI Usage: ${snapshot.aiTotalCalls} calls · ${snapshot.aiQuotaHits} quota hits · Alerts: ${alertsText}`,
        ].join('\n');
  }

  return lines.join('\n');
}

export async function askAdminAi(params: {
  question: string;
  language: Language;
  actorRole: AccessRole;
  isAuthenticated: boolean;
  snapshot: AdminAiSnapshot;
  alerts: SystemAlertEntry[];
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{
  ok: boolean;
  answer?: string;
  citations?: Array<{ title: string; url: string }>;
  error?: string;
  mode: 'live-edge' | 'grounded-local';
}> {
  const { question, language, actorRole, isAuthenticated, snapshot, alerts, history = [] } = params;

  if (!isStaffAccessRole(actorRole)) {
    recordAiTelemetry(
      {
        endpoint: 'admin-ai',
        actorRole,
        status: 'unauthorized',
        tokensUsed: 0,
      },
      {
        source: 'admin-ai',
        severity: 'warning',
        message: `Blocked unauthorized Admin AI access attempt from role: ${actorRole}`,
      },
    );
    return {
      ok: false,
      error:
        language === 'mn'
          ? 'Хандах эрхгүй: Admin AI зөвхөн Owner, Admin, Editor, Moderator эрхтэй ажилтнуудад нээлттэй.'
          : 'Forbidden: Admin AI is restricted to Owner, Admin, Editor, and Moderator roles.',
      mode: 'grounded-local',
    };
  }

  if (supabase && isAuthenticated) {
    try {
      const { data, error } = await supabase.functions.invoke('admin-ai', {
        body: {
          question,
          language,
          history: history.slice(-8).map((turn) => ({
            role: turn.role,
            content: turn.content.slice(0, 2500),
          })),
        },
      });

      if (error) {
        const parsed = await extractEdgeHttpError(error);
        const message = parsed.message || (
          parsed.isNetworkOrMissingFn
            ? (language === 'mn' ? 'Admin AI серверт холбогдож чадсангүй. Серверийн deployment болон холболтыг шалгана уу.' : 'Could not reach the Admin AI server. Check its deployment and connection.')
            : (language === 'mn' ? 'Admin AI хүсэлтийг боловсруулж чадсангүй.' : 'The Admin AI request could not be processed.')
        );
        recordAiTelemetry({
          endpoint: 'admin-ai',
          actorRole,
          status: 'error',
          tokensUsed: 0,
          errorCode: parsed.status ? String(parsed.status) : 'edge_request_failed',
        });
        return { ok: false, error: message, mode: 'live-edge' };
      }

      if (!data || typeof data !== 'object' || !('answer' in data) || typeof data.answer !== 'string') {
        return {
          ok: false,
          error: language === 'mn' ? 'Admin AI серверээс зөв хариу ирсэнгүй.' : 'Admin AI returned an invalid response.',
          mode: 'live-edge',
        };
      }

      const answer = data.answer;
      const citations = Array.isArray((data as { citations?: unknown }).citations)
        ? (data as { citations: Array<{ title: string; url: string }> }).citations
            .filter((item) => item && typeof item.title === 'string' && typeof item.url === 'string')
            .slice(0, 12)
        : [];
      recordAiTelemetry({
        endpoint: 'admin-ai',
        actorRole,
        status: 'success',
        tokensUsed: Math.ceil((question.length + answer.length) / 4),
      });
      return { ok: true, answer, citations, mode: 'live-edge' };
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : (
        language === 'mn' ? 'Admin AI серверт холбогдох үед алдаа гарлаа.' : 'An error occurred while contacting the Admin AI server.'
      );
      recordAiTelemetry({
        endpoint: 'admin-ai',
        actorRole,
        status: 'error',
        tokensUsed: 0,
        errorCode: 'edge_request_exception',
      });
      return { ok: false, error: message, mode: 'live-edge' };
    }
  }

  const answer = runGroundedLocalAdminAi(question, language, actorRole, snapshot, alerts);
  recordAiTelemetry({
    endpoint: 'admin-ai',
    actorRole,
    status: 'success',
    tokensUsed: Math.ceil((question.length + answer.length) / 4),
  });
  return { ok: true, answer, mode: 'grounded-local' };
}

// Keep unused-import-clean re-export check for marketplace helpers used elsewhere
export { isPubliclyVisibleListing, isPubliclyVisibleRequest, formatMarketplacePrice };
