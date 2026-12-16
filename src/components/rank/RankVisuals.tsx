import {
  ArrowUpRight,
  Award,
  Compass,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EvaluatedXpSummary, getRankTierMeta, RankedLeaderboardEntry } from '../../lib/rankSystem';
import { AccountRankTier, PublicPlayerAccount, RankHistoryEntry } from '../../types/loreverse';
import { Modal } from '../ui/Primitives';

const RANK_ICON_MAP: Record<AccountRankTier, typeof Shield> = {
  Rookie: Compass,
  Explorer: Sparkles,
  Vanguard: Swords,
  Master: Award,
  Grandmaster: Crown,
  Legend: Flame,
};

export function RankTierLabel({
  tier,
  showIcon = true,
  className = '',
}: {
  tier: AccountRankTier;
  showIcon?: boolean;
  className?: string;
}) {
  const { language } = useApp();
  const meta = getRankTierMeta(tier);
  const Icon = RANK_ICON_MAP[tier];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${className}`}
      style={{ color: meta.accentColor }}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{meta.label[language]}</span>
    </span>
  );
}

export function PlayerAvatar({
  initials,
  tone,
  size = 'md',
}: {
  initials: string;
  tone: PublicPlayerAccount['avatarTone'];
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
        ? 'h-16 w-16 text-xl'
        : 'h-11 w-11 text-sm';

  const toneClass =
    tone === 'crimson'
      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
      : tone === 'amber'
        ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--status-warning)]'
        : tone === 'emerald'
          ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--status-success)]'
          : tone === 'indigo'
            ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--status-info)]'
            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl border font-display font-bold ${sizeClass} ${toneClass}`}
    >
      {initials}
    </div>
  );
}

export function RankProgressPanel({
  summary,
  showTotalXp,
}: {
  summary: EvaluatedXpSummary;
  showTotalXp: boolean;
}) {
  const { language, t } = useApp();

  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.rankTier}</p>
            <div className="mt-1">
              <RankTierLabel tier={summary.rank.tier} className="text-sm" />
            </div>
          </div>

          <span className="hidden h-8 w-px bg-[var(--border-hairline)] sm:inline-block" aria-hidden="true" />

          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.level}</p>
            <p className="font-mono-num mt-0.5 text-lg font-bold text-[var(--text-primary)]">
              Lv. {summary.level}
            </p>
          </div>

          <span className="hidden h-8 w-px bg-[var(--border-hairline)] sm:inline-block" aria-hidden="true" />

          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.totalXp}</p>
            {showTotalXp ? (
              <p className="font-mono-num mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                {summary.totalXp.toLocaleString()} XP
              </p>
            ) : (
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.profile.xpHiddenByPrivacy}</span>
              </p>
            )}
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)]">{t.profile.fairnessBadge}</p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-4 md:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {t.profile.nextRankProgress}
            </span>
            <span className="font-mono-num text-[var(--text-primary)]">
              {summary.nextRank
                ? `${summary.rank.tier} → ${summary.nextRank.tier} (${summary.rankProgressPct}%)`
                : t.profile.maxRankReached}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${summary.rankProgressPct}%`,
                backgroundColor: summary.rank.accentColor,
              }}
            />
          </div>
          {summary.nextRank && (
            <p className="mt-1.5 font-mono-num text-[11px] text-[var(--text-muted)]">
              {showTotalXp
                ? `${summary.xpToNextRank.toLocaleString()} ${t.profile.xpToGo} · ${summary.nextRank.label[language]}`
                : `${summary.rankProgressPct}% · ${summary.nextRank.label[language]}`}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {t.profile.nextLevelProgress}
            </span>
            <span className="font-mono-num text-[var(--text-primary)]">
              Lv. {summary.level} → Lv. {summary.level + 1} ({summary.levelProgressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all duration-200"
              style={{ width: `${summary.levelProgressPct}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono-num text-[11px] text-[var(--text-muted)]">
            {showTotalXp
              ? `${summary.xpToNextLevel.toLocaleString()} ${t.profile.xpToGo}`
              : `${summary.levelProgressPct}%`}
          </p>
        </div>
      </div>
    </section>
  );
}

export function RankHistoryList({ history }: { history: RankHistoryEntry[] }) {
  const { language } = useApp();

  return (
    <div className="space-y-3">
      {history.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <RankTierLabel tier={item.previousRank} showIcon={false} />
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <RankTierLabel tier={item.newRank} />
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="font-mono-num text-[var(--text-secondary)]">
                Lv. {item.levelReached}
              </span>
            </div>
            <p className="text-sm text-[var(--text-primary)]">{item.reason[language]}</p>
          </div>
          <span className="font-mono-num text-xs text-[var(--text-muted)] shrink-0">
            {item.achievedAt}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RankComparisonModal({
  open,
  onClose,
  meEntry,
  otherEntry,
  myFallbackSummary,
  myAccount,
}: {
  open: boolean;
  onClose: () => void;
  meEntry: RankedLeaderboardEntry | null;
  otherEntry: RankedLeaderboardEntry | null;
  myFallbackSummary: EvaluatedXpSummary;
  myAccount: PublicPlayerAccount;
}) {
  const { t } = useApp();

  if (!otherEntry) return null;

  const myPos = meEntry?.position ?? null;
  const otherPos = otherEntry.position;
  const mySummary = meEntry?.summary ?? myFallbackSummary;
  const otherSummary = otherEntry.summary;

  const posDelta = myPos !== null ? otherPos - myPos : null;
  const levelDelta = mySummary.level - otherSummary.level;

  const bothXpVisible = myAccount.privacy.showTotalXp && otherEntry.account.privacy.showTotalXp;
  const xpDelta = bothXpVisible ? mySummary.totalXp - otherSummary.totalXp : null;

  return (
    <Modal open={open} onClose={onClose} title={t.leaderboard.compareTitle} maxWidthClass="max-w-2xl">
      <div className="space-y-5">
        <p className="text-xs text-[var(--text-secondary)]">{t.leaderboard.compareSubtitle}</p>

        {/* Position Banner */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <Trophy className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>
                {myPos !== null ? `#${myPos}` : t.leaderboard.hiddenFromBoard} vs #{otherPos}
              </span>
            </div>
            {posDelta !== null && (
              <span
                className={`font-mono-num text-xs font-semibold ${
                  posDelta > 0
                    ? 'text-[var(--status-success)]'
                    : posDelta < 0
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)]'
                }`}
              >
                {posDelta === 0
                  ? t.leaderboard.rankDeltaSame
                  : posDelta > 0
                    ? `+${posDelta} ${t.leaderboard.rankDeltaAhead}`
                    : `${Math.abs(posDelta)} ${t.leaderboard.rankDeltaBehind}`}
              </span>
            )}
          </div>
        </div>

        {/* Two-column player header */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-3">
              <PlayerAvatar initials={myAccount.avatarInitials} tone={myAccount.avatarTone} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                  {myAccount.username} · {t.leaderboard.youTag}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">{myAccount.handle}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
              <RankTierLabel tier={mySummary.rank.tier} />
              <span className="font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                Lv. {mySummary.level}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-3">
              <PlayerAvatar
                initials={otherEntry.account.avatarInitials}
                tone={otherEntry.account.avatarTone}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                  {otherEntry.account.username}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">
                  {otherEntry.account.handle}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
              <RankTierLabel tier={otherSummary.rank.tier} />
              <span className="font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                Lv. {otherSummary.level}
              </span>
            </div>
          </div>
        </div>

        {/* Metrics Comparison Table */}
        <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.leaderboard.colStats}</th>
                <th className="px-4 py-2.5 text-right font-medium">{myAccount.username}</th>
                <th className="px-4 py-2.5 text-right font-medium">{otherEntry.account.username}</th>
                <th className="px-4 py-2.5 text-right font-medium">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              <tr>
                <td className="px-4 py-2.5 text-[var(--text-secondary)]">{t.profile.level}</td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  Lv. {mySummary.level}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  Lv. {otherSummary.level}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right text-[var(--text-muted)]">
                  {levelDelta >= 0 ? `+${levelDelta}` : levelDelta}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--text-secondary)]">{t.profile.totalXp}</td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {myAccount.privacy.showTotalXp
                    ? `${mySummary.totalXp.toLocaleString()} XP`
                    : t.profile.xpHiddenByPrivacy}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {otherEntry.account.privacy.showTotalXp
                    ? `${otherSummary.totalXp.toLocaleString()} XP`
                    : t.profile.xpHiddenByPrivacy}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right text-[var(--text-muted)]">
                  {xpDelta === null
                    ? '—'
                    : xpDelta >= 0
                      ? `+${xpDelta.toLocaleString()}`
                      : xpDelta.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--text-secondary)]">{t.profile.achievementsLabel}</td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {myAccount.achievementsUnlocked}/{myAccount.achievementsTotal}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {otherEntry.account.achievementsUnlocked}/{otherEntry.account.achievementsTotal}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right text-[var(--text-muted)]">
                  {myAccount.achievementsUnlocked - otherEntry.account.achievementsUnlocked >= 0
                    ? `+${myAccount.achievementsUnlocked - otherEntry.account.achievementsUnlocked}`
                    : myAccount.achievementsUnlocked - otherEntry.account.achievementsUnlocked}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--text-secondary)]">{t.profile.postsPublished}</td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {myAccount.postsPublished}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {otherEntry.account.postsPublished}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right text-[var(--text-muted)]">
                  {myAccount.postsPublished - otherEntry.account.postsPublished >= 0
                    ? `+${myAccount.postsPublished - otherEntry.account.postsPublished}`
                    : myAccount.postsPublished - otherEntry.account.postsPublished}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--text-secondary)]">{t.profile.guidesPublished}</td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {myAccount.guidesPublished}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                  {otherEntry.account.guidesPublished}
                </td>
                <td className="font-mono-num px-4 py-2.5 text-right text-[var(--text-muted)]">
                  {myAccount.guidesPublished - otherEntry.account.guidesPublished >= 0
                    ? `+${myAccount.guidesPublished - otherEntry.account.guidesPublished}`
                    : myAccount.guidesPublished - otherEntry.account.guidesPublished}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {!otherEntry.account.privacy.showTotalXp && (
          <p className="text-xs text-[var(--text-muted)]">{t.leaderboard.xpDeltaHidden}</p>
        )}
      </div>
    </Modal>
  );
}
