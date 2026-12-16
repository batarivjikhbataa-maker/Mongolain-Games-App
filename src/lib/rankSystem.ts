import {
  AccountRankTier,
  LeaderboardTimeframe,
  LocalizedText,
  PublicPlayerAccount,
  RankHistoryEntry,
  RejectedXpEvent,
  UserRole,
  XpEvent,
  XpEventSource,
} from '../types/loreverse';

export interface RankTierMeta {
  tier: AccountRankTier;
  minXp: number;
  maxXp: number | null;
  label: LocalizedText;
  accentColor: string;
}

export const RANK_TIERS: RankTierMeta[] = [
  {
    tier: 'Rookie',
    minXp: 0,
    maxXp: 499,
    label: { en: 'Rookie', mn: 'Rookie · Шинэ тоглогч' },
    accentColor: '#71717A',
  },
  {
    tier: 'Explorer',
    minXp: 500,
    maxXp: 1499,
    label: { en: 'Explorer', mn: 'Explorer · Хайгуулч' },
    accentColor: '#22C55E',
  },
  {
    tier: 'Vanguard',
    minXp: 1500,
    maxXp: 3499,
    label: { en: 'Vanguard', mn: 'Vanguard · Түрүүлэгч' },
    accentColor: '#3B82F6',
  },
  {
    tier: 'Master',
    minXp: 3500,
    maxXp: 6999,
    label: { en: 'Master', mn: 'Master · Мастер' },
    accentColor: '#A855F7',
  },
  {
    tier: 'Grandmaster',
    minXp: 7000,
    maxXp: 11999,
    label: { en: 'Grandmaster', mn: 'Grandmaster · Их Мастер' },
    accentColor: '#F59E0B',
  },
  {
    tier: 'Legend',
    minXp: 12000,
    maxXp: null,
    label: { en: 'Legend', mn: 'Legend · Домог' },
    accentColor: '#DC2626',
  },
];

export interface XpActionRule {
  source: XpEventSource;
  xpPerAction: number;
  maxSingleAward: number;
  label: LocalizedText;
}

/**
 * Uniform XP rules applied equally across ALL roles (viewer, moderator, admin).
 * Neither ADMIN nor MODERATOR receives any bonus multiplier or rank override.
 */
export const XP_ACTION_RULES: Record<XpEventSource, XpActionRule> = {
  account_init: {
    source: 'account_init',
    xpPerAction: 0,
    maxSingleAward: 0,
    label: { en: 'New Account Baseline (Rookie)', mn: 'Шинэ бүртгэлийн эхлэл (Rookie)' },
  },
  community_post: {
    source: 'community_post',
    xpPerAction: 40,
    maxSingleAward: 40,
    label: { en: 'Publish Community Post', mn: 'Нийгэмлэгийн пост нийтлэх' },
  },
  build_guide: {
    source: 'build_guide',
    xpPerAction: 120,
    maxSingleAward: 120,
    label: { en: 'Verified Build Guide', mn: 'Баталгаажсан билд заавар' },
  },
  helpful_vote: {
    source: 'helpful_vote',
    xpPerAction: 25,
    maxSingleAward: 25,
    label: { en: 'Helpful Vote / Build Save', mn: 'Тустай үнэлгээ / Хадгалалт' },
  },
  achievement_unlock: {
    source: 'achievement_unlock',
    xpPerAction: 150,
    maxSingleAward: 150,
    label: { en: 'Achievement Milestone', mn: 'Амжилтын шат нээх' },
  },
  build_comment: {
    source: 'build_comment',
    xpPerAction: 15,
    maxSingleAward: 15,
    label: { en: 'Verified Build Note', mn: 'Билд дээрх тэмдэглэл' },
  },
  daily_session: {
    source: 'daily_session',
    xpPerAction: 30,
    maxSingleAward: 30,
    label: { en: 'Active Match Telemetry', mn: 'Тоглолтын идэвх бүртгэл' },
  },
  suspicious_injection: {
    source: 'suspicious_injection',
    xpPerAction: 0,
    maxSingleAward: 0,
    label: { en: 'Unverified / Spoofed XP', mn: 'Баталгаагүй / Хуурамч XP' },
  },
};

/**
 * Role multiplier is strictly 1.0 for every role — fairness guarantee.
 */
export function getRoleXpMultiplier(_role: UserRole): 1 {
  return 1;
}

export function getRankTierMeta(tier: AccountRankTier): RankTierMeta {
  return RANK_TIERS.find((t) => t.tier === tier) ?? RANK_TIERS[0];
}

export function getRankForXp(xp: number): RankTierMeta {
  const safeXp = Math.max(0, Math.floor(xp));
  let matched = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (safeXp >= tier.minXp) {
      matched = tier;
    }
  }
  return matched;
}

export function getNextRankMeta(tier: AccountRankTier): RankTierMeta | null {
  const idx = RANK_TIERS.findIndex((t) => t.tier === tier);
  if (idx < 0 || idx >= RANK_TIERS.length - 1) return null;
  return RANK_TIERS[idx + 1];
}

export function getLevelMinXp(level: number): number {
  if (level <= 1) return 0;
  return 50 * (level - 1) * level;
}

export function calculateLevelProgress(xp: number): {
  level: number;
  currentLevelMinXp: number;
  nextLevelMinXp: number;
  levelProgressPct: number;
  xpToNextLevel: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (safeXp >= getLevelMinXp(level + 1)) {
    level += 1;
  }
  const currentLevelMinXp = getLevelMinXp(level);
  const nextLevelMinXp = getLevelMinXp(level + 1);
  const span = Math.max(1, nextLevelMinXp - currentLevelMinXp);
  const levelProgressPct = Math.min(100, Math.round(((safeXp - currentLevelMinXp) / span) * 100));
  return {
    level,
    currentLevelMinXp,
    nextLevelMinXp,
    levelProgressPct,
    xpToNextLevel: Math.max(0, nextLevelMinXp - safeXp),
  };
}

export interface EvaluatedXpSummary {
  totalXp: number;
  xpByPeriod: Record<LeaderboardTimeframe, number>;
  level: number;
  levelProgressPct: number;
  xpToNextLevel: number;
  rank: RankTierMeta;
  nextRank: RankTierMeta | null;
  rankProgressPct: number;
  xpToNextRank: number;
  acceptedEvents: XpEvent[];
  rejectedEvents: RejectedXpEvent[];
  blockedDuplicateCount: number;
  blockedFakeXpTotal: number;
}

/**
 * Deterministic XP evaluation + Anti-Fraud & Deduplication Engine:
 * - Rejects negative, NaN, or zero-value spoofed entries (except account_init baseline)
 * - Rejects unverified / suspicious_injection or over-cap XP awards
 * - Deduplicates by `dedupeKey` so repeated actions cannot inflate XP
 * - Never grants role-based bonuses (Admin/Mod/Viewer share exact rules)
 */
export function evaluateAccountXp(events: XpEvent[]): EvaluatedXpSummary {
  const seenKeys = new Set<string>();
  const acceptedEvents: XpEvent[] = [];
  const rejectedEvents: RejectedXpEvent[] = [];

  let totalXp = 0;
  const xpByPeriod: Record<LeaderboardTimeframe, number> = {
    daily: 0,
    weekly: 0,
    monthly: 0,
    allTime: 0,
  };
  let blockedDuplicateCount = 0;
  let blockedFakeXpTotal = 0;

  for (const ev of events) {
    if (ev.source === 'account_init') {
      if (!seenKeys.has(ev.dedupeKey)) {
        seenKeys.add(ev.dedupeKey);
        acceptedEvents.push(ev);
      }
      continue;
    }

    const rule = XP_ACTION_RULES[ev.source];
    if (!rule || ev.source === 'suspicious_injection' || ev.rawXp > rule.maxSingleAward) {
      rejectedEvents.push({ event: ev, reason: 'unverified_source' });
      blockedFakeXpTotal += Math.max(0, Number.isFinite(ev.rawXp) ? ev.rawXp : 0);
      continue;
    }

    if (!Number.isFinite(ev.rawXp) || ev.rawXp <= 0) {
      rejectedEvents.push({ event: ev, reason: 'invalid_amount' });
      continue;
    }

    if (seenKeys.has(ev.dedupeKey)) {
      rejectedEvents.push({ event: ev, reason: 'duplicate' });
      blockedDuplicateCount += 1;
      blockedFakeXpTotal += ev.rawXp;
      continue;
    }

    seenKeys.add(ev.dedupeKey);
    const awardedXp = Math.min(ev.rawXp, rule.maxSingleAward) * getRoleXpMultiplier('viewer');
    acceptedEvents.push(ev);
    totalXp += awardedXp;
    xpByPeriod.allTime += awardedXp;

    if (ev.periodBuckets.includes('daily')) xpByPeriod.daily += awardedXp;
    if (ev.periodBuckets.includes('weekly')) xpByPeriod.weekly += awardedXp;
    if (ev.periodBuckets.includes('monthly')) xpByPeriod.monthly += awardedXp;
  }

  const rank = getRankForXp(totalXp);
  const nextRank = getNextRankMeta(rank.tier);
  const rankProgressPct = nextRank
    ? Math.min(
        100,
        Math.round(((totalXp - rank.minXp) / Math.max(1, nextRank.minXp - rank.minXp)) * 100),
      )
    : 100;
  const xpToNextRank = nextRank ? Math.max(0, nextRank.minXp - totalXp) : 0;

  const levelInfo = calculateLevelProgress(totalXp);

  return {
    totalXp,
    xpByPeriod,
    level: levelInfo.level,
    levelProgressPct: levelInfo.levelProgressPct,
    xpToNextLevel: levelInfo.xpToNextLevel,
    rank,
    nextRank,
    rankProgressPct,
    xpToNextRank,
    acceptedEvents,
    rejectedEvents,
    blockedDuplicateCount,
    blockedFakeXpTotal,
  };
}

/**
 * Generates an updated RankHistory list when a user crosses into a new Rank tier.
 */
export function syncRankHistory(
  existingHistory: RankHistoryEntry[],
  totalXp: number,
  level: number,
  achievedAt: string,
  reason: LocalizedText,
): RankHistoryEntry[] {
  const targetRank = getRankForXp(totalXp).tier;
  const latest = existingHistory[0];

  if (!latest) {
    if (targetRank === 'Rookie') {
      return [
        {
          id: `rh-init-${achievedAt}`,
          previousRank: 'Rookie',
          newRank: 'Rookie',
          levelReached: 1,
          totalXpAtPromotion: 0,
          achievedAt,
          reason: {
            en: 'Joined LOREVERSE at Rookie rank',
            mn: 'LOREVERSE платформд Rookie зэрэгтэй нэгдсэн',
          },
        },
      ];
    }
    return [
      {
        id: `rh-${Date.now()}`,
        previousRank: 'Rookie',
        newRank: targetRank,
        levelReached: level,
        totalXpAtPromotion: totalXp,
        achievedAt,
        reason,
      },
    ];
  }

  const currentIdx = RANK_TIERS.findIndex((t) => t.tier === latest.newRank);
  const targetIdx = RANK_TIERS.findIndex((t) => t.tier === targetRank);

  if (targetIdx > currentIdx) {
    return [
      {
        id: `rh-${Date.now()}`,
        previousRank: latest.newRank,
        newRank: targetRank,
        levelReached: level,
        totalXpAtPromotion: totalXp,
        achievedAt,
        reason,
      },
      ...existingHistory,
    ];
  }

  return existingHistory;
}

export interface RankedLeaderboardEntry {
  position: number;
  account: PublicPlayerAccount;
  summary: EvaluatedXpSummary;
  periodXp: number;
  isCurrentUser: boolean;
}

/**
 * Builds the sanitized public Global Leaderboard for a given timeframe.
 * - Excludes accounts with `privacy.showOnLeaderboard === false`
 * - Sorts strictly by verified deduplicated XP (descending), tie-broken by achievements & username
 * - Never exposes emails or private info
 */
export function buildGlobalLeaderboard(
  accounts: PublicPlayerAccount[],
  timeframe: LeaderboardTimeframe,
  currentUserId: string,
): RankedLeaderboardEntry[] {
  const visible = accounts.filter((acc) => acc.privacy.showOnLeaderboard);

  const enriched = visible.map((account) => {
    const summary = evaluateAccountXp(account.xpEvents);
    return {
      account,
      summary,
      periodXp: summary.xpByPeriod[timeframe],
      isCurrentUser: account.id === currentUserId,
    };
  });

  enriched.sort((a, b) => {
    if (b.periodXp !== a.periodXp) return b.periodXp - a.periodXp;
    if (b.summary.totalXp !== a.summary.totalXp) return b.summary.totalXp - a.summary.totalXp;
    if (b.account.achievementsUnlocked !== a.account.achievementsUnlocked) {
      return b.account.achievementsUnlocked - a.account.achievementsUnlocked;
    }
    return a.account.username.localeCompare(b.account.username);
  });

  return enriched.map((item, idx) => ({
    ...item,
    position: idx + 1,
  }));
}
