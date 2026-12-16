import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  EyeOff,
  Lock,
  Scale,
  ShieldCheck,
  Trophy,
  User,
} from 'lucide-react';
import {
  PlayerAvatar,
  RankComparisonModal,
  RankTierLabel,
} from '../components/rank/RankVisuals';
import { EmptyState, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import {
  buildGlobalLeaderboard,
  evaluateAccountXp,
  RANK_TIERS,
  RankedLeaderboardEntry,
  XP_ACTION_RULES,
} from '../lib/rankSystem';
import { AccountRankTier, LeaderboardTimeframe } from '../types/loreverse';

export function LeaderboardPage() {
  const {
    globalAccounts,
    currentUserId,
    currentAccount,
    currentXpSummary,
    myPrivacy,
    openPublicProfile,
    setPage,
    language,
    t,
  } = useApp();

  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('allTime');
  const [rankFilter, setRankFilter] = useState<'all' | AccountRankTier>('all');
  const [query, setQuery] = useState('');
  const [compareTarget, setCompareTarget] = useState<RankedLeaderboardEntry | null>(null);

  const fullLeaderboard = useMemo(
    () => buildGlobalLeaderboard(globalAccounts, timeframe, currentUserId),
    [globalAccounts, timeframe, currentUserId],
  );

  const myEntry = useMemo(
    () => fullLeaderboard.find((entry) => entry.isCurrentUser) ?? null,
    [fullLeaderboard],
  );

  const filteredLeaderboard = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fullLeaderboard.filter((entry) => {
      const matchesTier = rankFilter === 'all' || entry.summary.rank.tier === rankFilter;
      const matchesQuery =
        !q ||
        entry.account.username.toLowerCase().includes(q) ||
        entry.account.handle.toLowerCase().includes(q);
      return matchesTier && matchesQuery;
    });
  }, [fullLeaderboard, rankFilter, query]);

  const integrityMetrics = useMemo(() => {
    let blockedEvents = 0;
    let blockedXp = 0;
    for (const acc of globalAccounts) {
      const evaluated = evaluateAccountXp(acc.xpEvents);
      blockedEvents += evaluated.rejectedEvents.length;
      blockedXp += evaluated.blockedFakeXpTotal;
    }
    return { blockedEvents, blockedXp };
  }, [globalAccounts]);

  const visibleXpRules = useMemo(
    () => Object.values(XP_ACTION_RULES).filter((r) => r.xpPerAction > 0),
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.leaderboard.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.leaderboard.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setPage('profile')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
        >
          <User className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.nav.profile}</span>
        </button>
      </div>

      {/* Current User Position Banner */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        {myPrivacy.showOnLeaderboard && myEntry ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                #{myEntry.position}
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.leaderboard.yourPosition} ·{' '}
                  <span className="font-mono-num">
                    #{myEntry.position} / {fullLeaderboard.length}
                  </span>
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-base font-bold text-[var(--text-primary)]">
                    {currentAccount.username}
                  </span>
                  <RankTierLabel tier={currentXpSummary.rank.tier} />
                  <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                    Lv. {currentXpSummary.level}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-left sm:text-right">
                <p className="text-xs text-[var(--text-secondary)]">{t.leaderboard.colXp}</p>
                <p className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                  {myPrivacy.showTotalXp
                    ? `${myEntry.periodXp.toLocaleString()} XP`
                    : t.profile.xpHiddenByPrivacy}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPage('profile')}
                className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
              >
                {t.leaderboard.enableVisibility}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.leaderboard.hiddenFromBoard}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {t.leaderboard.hiddenFromBoardDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPage('profile')}
              className="min-h-[38px] rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              {t.leaderboard.enableVisibility}
            </button>
          </div>
        )}
      </section>

      {/* Timeframe Tabs */}
      <Tabs
        activeId={timeframe}
        onChange={(id) => setTimeframe(id as LeaderboardTimeframe)}
        items={[
          { id: 'daily', label: t.leaderboard.timeDaily },
          { id: 'weekly', label: t.leaderboard.timeWeekly },
          { id: 'monthly', label: t.leaderboard.timeMonthly },
          { id: 'allTime', label: t.leaderboard.timeAllTime },
        ]}
      />

      {/* Search & Rank Tier Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={t.leaderboard.searchPlaceholder}
          className="lg:max-w-md lg:flex-1"
        />

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.leaderboard.rankFilterLabel}>
          <button
            type="button"
            onClick={() => setRankFilter('all')}
            className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
              rankFilter === 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.leaderboard.allRanks}
          </button>
          {RANK_TIERS.slice()
            .reverse()
            .map((tier) => {
              const active = rankFilter === tier.tier;
              return (
                <button
                  key={tier.tier}
                  type="button"
                  onClick={() => setRankFilter(tier.tier)}
                  className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier.tier}
                </button>
              );
            })}
        </div>
      </div>

      {/* Leaderboard Table */}
      {filteredLeaderboard.length === 0 ? (
        <EmptyState
          actionLabel={t.controls.resetFilters}
          onAction={() => {
            setRankFilter('all');
            setQuery('');
          }}
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">{t.leaderboard.colPosition}</th>
                  <th className="px-4 py-3 font-medium">{t.leaderboard.colPlayer}</th>
                  <th className="px-4 py-3 font-medium">{t.leaderboard.colRank}</th>
                  <th className="px-4 py-3 font-medium text-right">{t.leaderboard.colLevel}</th>
                  <th className="px-4 py-3 font-medium text-right">{t.leaderboard.colXp}</th>
                  <th className="px-4 py-3 font-medium text-right hidden md:table-cell">
                    {t.leaderboard.colStats}
                  </th>
                  <th className="px-4 py-3 font-medium text-right">{t.leaderboard.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredLeaderboard.map((entry) => {
                  const { account, summary, position, periodXp, isCurrentUser } = entry;
                  const showXp = account.privacy.showTotalXp;

                  return (
                    <tr
                      key={account.id}
                      className={`transition-colors duration-150 ${
                        isCurrentUser
                          ? 'bg-[var(--accent-soft)]/50 hover:bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-elevated)]/60'
                      }`}
                    >
                      <td className="font-mono-num px-4 py-3.5 text-sm font-bold text-[var(--text-primary)]">
                        <span className="inline-flex items-center gap-1.5">
                          {position <= 3 && (
                            <Trophy
                              className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                          )}
                          #{position}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => openPublicProfile(account.id)}
                          className="flex items-center gap-3 text-left group"
                        >
                          <PlayerAvatar
                            initials={account.avatarInitials}
                            tone={account.avatarTone}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                              {account.username}
                              {isCurrentUser && (
                                <span className="ml-2 text-xs font-medium text-[var(--accent-primary)]">
                                  ({t.leaderboard.youTag})
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-[var(--text-muted)]">
                              {account.handle}
                            </p>
                          </div>
                        </button>
                      </td>

                      <td className="px-4 py-3.5">
                        <RankTierLabel tier={summary.rank.tier} />
                      </td>

                      <td className="font-mono-num px-4 py-3.5 text-right text-xs font-semibold text-[var(--text-primary)]">
                        Lv. {summary.level}
                      </td>

                      <td className="font-mono-num px-4 py-3.5 text-right text-xs font-semibold text-[var(--text-primary)]">
                        {showXp ? (
                          <span>{periodXp.toLocaleString()} XP</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-sans font-normal">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>{t.profile.xpHiddenByPrivacy}</span>
                          </span>
                        )}
                      </td>

                      <td className="font-mono-num hidden px-4 py-3.5 text-right text-xs text-[var(--text-secondary)] md:table-cell">
                        {account.achievementsUnlocked}/{account.achievementsTotal}{' '}
                        {t.leaderboard.achievementsShort} · {account.postsPublished}{' '}
                        {t.leaderboard.postsShort}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPublicProfile(account.id)}
                            className="min-h-[34px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap"
                          >
                            {t.leaderboard.viewProfile}
                          </button>
                          {!isCurrentUser && (
                            <button
                              type="button"
                              onClick={() => setCompareTarget(entry)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] whitespace-nowrap"
                            >
                              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                              <span>{t.leaderboard.compare}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Fairness, XP Rules & Anti-Fraud Integrity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
          <div className="flex items-start gap-3">
            <Scale className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {t.leaderboard.xpRulesTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.leaderboard.xpRulesSubtitle}
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {visibleXpRules.map((rule) => (
              <div
                key={rule.source}
                className="flex items-center justify-between gap-4 py-2.5 text-xs"
              >
                <span className="text-[var(--text-primary)]">{rule.label[language]}</span>
                <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                  +{rule.xpPerAction} XP
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
            <p>{t.leaderboard.startsAtRookie}</p>
            <p className="font-medium text-[var(--text-primary)]">{t.leaderboard.noAdminBonus}</p>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {t.leaderboard.integrityTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.leaderboard.integrityDesc}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <p className="text-xs text-[var(--text-secondary)]">
                {t.leaderboard.blockedEventsLabel}
              </p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[var(--text-primary)]">
                {integrityMetrics.blockedEvents}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <p className="text-xs text-[var(--text-secondary)]">{t.leaderboard.blockedXpLabel}</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[var(--accent-primary)]">
                {integrityMetrics.blockedXp.toLocaleString()} XP
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-[var(--text-muted)]">{t.leaderboard.privacySafeLabel}</p>
        </section>
      </div>

      <RankComparisonModal
        open={Boolean(compareTarget)}
        onClose={() => setCompareTarget(null)}
        meEntry={myEntry}
        otherEntry={compareTarget}
        myFallbackSummary={currentXpSummary}
        myAccount={currentAccount}
      />
    </div>
  );
}
