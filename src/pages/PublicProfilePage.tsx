import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Lock, Trophy } from 'lucide-react';
import {
  PlayerAvatar,
  RankComparisonModal,
  RankHistoryList,
  RankProgressPanel,
  RankTierLabel,
} from '../components/rank/RankVisuals';
import { EmptyState, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { buildGlobalLeaderboard, evaluateAccountXp } from '../lib/rankSystem';

export function PublicProfilePage() {
  const {
    selectedPublicUserId,
    globalAccounts,
    currentUserId,
    currentAccount,
    currentXpSummary,
    posts,
    setPage,
    language,
    t,
  } = useApp();

  const [tab, setTab] = useState<'history' | 'posts'>('history');
  const [compareOpen, setCompareOpen] = useState(false);

  const targetAccount = useMemo(
    () => globalAccounts.find((a) => a.id === selectedPublicUserId) ?? globalAccounts[0],
    [globalAccounts, selectedPublicUserId],
  );

  const targetSummary = useMemo(
    () => evaluateAccountXp(targetAccount.xpEvents),
    [targetAccount.xpEvents],
  );

  const allTimeLeaderboard = useMemo(
    () => buildGlobalLeaderboard(globalAccounts, 'allTime', currentUserId),
    [globalAccounts, currentUserId],
  );

  const meEntry = useMemo(
    () => allTimeLeaderboard.find((e) => e.isCurrentUser) ?? null,
    [allTimeLeaderboard],
  );

  const targetEntry = useMemo(
    () => allTimeLeaderboard.find((e) => e.account.id === targetAccount.id) ?? null,
    [allTimeLeaderboard, targetAccount.id],
  );

  const authoredPosts = useMemo(
    () =>
      posts.filter(
        (p) => p.author.toLowerCase() === targetAccount.username.toLowerCase(),
      ),
    [posts, targetAccount.username],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPage('leaderboard')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.controls.back}</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {t.profile.publicProfileTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {targetEntry && targetAccount.id !== currentUserId && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.profile.compareWithMe}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPage('leaderboard')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
          >
            <Trophy className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.profile.viewLeaderboard}</span>
          </button>
        </div>
      </div>

      {/* Read-only enforcement & privacy notice */}
      <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.profile.readOnlyOtherNotice}</span>
        </span>
        <span className="text-[var(--text-muted)]">
          {t.profile.publicFieldsNotice} · {t.steam.publicNoticeBanner}
        </span>
      </div>

      {/* Public Profile Card (No email, no sensitive info) */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <PlayerAvatar
              initials={targetAccount.avatarInitials}
              tone={targetAccount.avatarTone}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {targetAccount.username}
                </h2>
                <RankTierLabel tier={targetSummary.rank.tier} />
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {targetAccount.handle} · {targetAccount.region} · {t.profile.level}{' '}
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {targetSummary.level}
                </span>
                {targetEntry && (
                  <>
                    {' '}
                    ·{' '}
                    <span className="font-mono-num text-[var(--accent-primary)]">
                      #{targetEntry.position}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="font-mono-num text-xs text-[var(--text-muted)]">
            Joined {targetAccount.joinedDate}
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          {targetAccount.bio[language]}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.achievementsLabel}</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {targetAccount.achievementsUnlocked}/{targetAccount.achievementsTotal}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.postsPublished}</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {targetAccount.postsPublished}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.guidesPublished}</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {targetAccount.guidesPublished}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">{t.profile.helpfulVotes}</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {targetAccount.helpfulVotes.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      <RankProgressPanel
        summary={targetSummary}
        showTotalXp={targetAccount.privacy.showTotalXp}
      />

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as 'history' | 'posts')}
        items={[
          {
            id: 'history',
            label: t.profile.rankHistoryTab,
            count: targetAccount.rankHistory.length,
          },
          {
            id: 'posts',
            label: t.profile.postsPublished,
            count: authoredPosts.length,
          },
        ]}
      />

      {tab === 'history' ? (
        <RankHistoryList history={targetAccount.rankHistory} />
      ) : authoredPosts.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {authoredPosts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>{post.gameTitle}</span>
                <span aria-hidden="true">·</span>
                <span>{post.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{post.timestamp}</span>
              </div>
              <h3 className="mt-1.5 font-display text-base font-semibold text-[var(--text-primary)]">
                {post.title[language]}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{post.body[language]}</p>
            </article>
          ))}
        </div>
      )}

      <RankComparisonModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        meEntry={meEntry}
        otherEntry={targetEntry}
        myFallbackSummary={currentXpSummary}
        myAccount={currentAccount}
      />
    </div>
  );
}
