import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Gamepad2,
  LogIn,
  LogOut,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { ConnectedAccountsSection } from '../components/auth/ConnectedAccountsSection';
import { GooglePlayLibraryImport } from '../components/profile/GooglePlayLibraryImport';
import {
  AchievementCard,
  BuildCard,
  UserProfileCard,
} from '../components/cards/DomainCards';
import { RankHistoryList, RankProgressPanel } from '../components/rank/RankVisuals';
import { MediaVisual } from '../components/ui/MediaVisual';
import { EmptyState, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { USER_GAME_STATUSES } from '../lib/userGamesRepo';
import { GameItem, UserGameStatus } from '../types/loreverse';

export function PlayerProfilePage() {
  const {
    profile,
    currentAccount,
    currentXpSummary,
    myPrivacy,
    updateMyPrivacy,
    games,
    userGames,
    addUserGame,
    updateUserGameStatus,
    removeUserGame,
    builds,
    savedBuildIds,
    toggleSaveBuild,
    openBuildDetails,
    achievements,
    auditLogs,
    language,
    setPage,
    isAuthenticated,
    authUser,
    authLoading,
    oauthLoading,
    openAuthModal,
    signInWithGoogle,
    signOut,
    t,
  } = useApp();

  const [tab, setTab] = useState('saved');
  const [gameSearchQuery, setGameSearchQuery] = useState('');
  const [showCatalogPicker, setShowCatalogPicker] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, UserGameStatus>>({});
  const [duplicateNotice, setDuplicateNotice] = useState(false);

  const savedBuilds = builds.filter((b) => savedBuildIds.includes(b.id));
  const savedGameIds = useMemo(() => new Set(userGames.map((ug) => ug.gameId)), [userGames]);

  const matchingCatalogGames = useMemo(() => {
    const q = gameSearchQuery.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.genre.en.toLowerCase().includes(q) ||
        g.genre.mn.toLowerCase().includes(q),
    );
  }, [games, gameSearchQuery]);

  const handleSaveCatalogGame = async (game: GameItem) => {
    const selectedStatus = draftStatuses[game.id] ?? 'Playing';
    const result = await addUserGame(game, selectedStatus);
    if (result.duplicate) {
      setDuplicateNotice(true);
      return;
    }
    setDuplicateNotice(false);
  };
  const provider =
    typeof authUser?.app_metadata?.provider === 'string'
      ? authUser.app_metadata.provider.toUpperCase()
      : 'EMAIL';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.profile.title}
        </h1>

        <button
          type="button"
          onClick={() => setPage('leaderboard')}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.profile.viewLeaderboard}</span>
        </button>
      </div>

      {isAuthenticated && authUser ? (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {t.auth.signedInBannerTitle}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {authUser.email} · {t.auth.providerLabel}:{' '}
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {provider}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={authLoading}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.auth.signOut}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {t.auth.signedOutBannerTitle}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.auth.signedOutBannerDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
            >
              <LogIn className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t.auth.signIn}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.auth.signUp}</span>
            </button>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={oauthLoading || authLoading}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] disabled:opacity-50"
            >
              <span>{t.auth.googleSignIn}</span>
            </button>
          </div>
        </div>
      )}

      <UserProfileCard profile={profile} />

      <RankProgressPanel summary={currentXpSummary} showTotalXp={true} />

      {/* Connected Accounts (Google, Steam, Future Integrations) */}
      <ConnectedAccountsSection />

      {/* Own Account Privacy Controls */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            {t.profile.privacyTitle}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.profile.privacySubtitle}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <button
            type="button"
            role="switch"
            aria-checked={myPrivacy.showTotalXp}
            onClick={() => updateMyPrivacy({ showTotalXp: !myPrivacy.showTotalXp })}
            className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-left transition-colors duration-150 hover:border-[var(--accent-border)]"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {t.profile.showTotalXpLabel}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {t.profile.showTotalXpDesc}
              </p>
            </div>
            <span
              className={`mt-0.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${
                myPrivacy.showTotalXp
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {myPrivacy.showTotalXp ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{myPrivacy.showTotalXp ? 'ON' : 'OFF'}</span>
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={myPrivacy.showOnLeaderboard}
            onClick={() => updateMyPrivacy({ showOnLeaderboard: !myPrivacy.showOnLeaderboard })}
            className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-left transition-colors duration-150 hover:border-[var(--accent-border)]"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {t.profile.showOnLeaderboardLabel}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {t.profile.showOnLeaderboardDesc}
              </p>
            </div>
            <span
              className={`mt-0.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${
                myPrivacy.showOnLeaderboard
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {myPrivacy.showOnLeaderboard ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{myPrivacy.showOnLeaderboard ? 'ON' : 'OFF'}</span>
            </span>
          </button>
        </div>
      </section>

      <GooglePlayLibraryImport
        language={language}
        existingGameIds={userGames.map((ug) => ug.gameId)}
        onImport={(game) => addUserGame(game, 'Planning')}
      />

      {/* My Games Section */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {t.userGames.sectionTitle}
                </h2>
                <span className="font-mono-num rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                  {userGames.length}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {t.userGames.sectionSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCatalogPicker((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0 sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showCatalogPicker ? t.controls.close : t.userGames.addButton}</span>
          </button>
        </div>

        {/* Search Catalog Games */}
        <div className="space-y-3">
          <SearchBar
            value={gameSearchQuery}
            onChange={(val) => {
              setGameSearchQuery(val);
              setDuplicateNotice(false);
              if (val.trim().length > 0) {
                setShowCatalogPicker(true);
              }
            }}
            placeholder={t.userGames.searchPlaceholder}
          />

          {duplicateNotice && (
            <p className="text-xs font-medium text-[var(--accent-primary)]" role="status">
              {t.userGames.duplicateNotice}
            </p>
          )}

          {(showCatalogPicker || gameSearchQuery.trim().length > 0) && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-medium">
                  {t.userGames.catalogCountLabel}:{' '}
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {matchingCatalogGames.length}
                  </span>
                </span>
              </div>

              {matchingCatalogGames.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                  {t.userGames.noSearchMatches}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {matchingCatalogGames.map((catalogGame) => {
                    const alreadySaved = savedGameIds.has(catalogGame.id);
                    const selectedStatus = draftStatuses[catalogGame.id] ?? 'Playing';
                    return (
                      <div
                        key={catalogGame.id}
                        className="flex flex-col gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="w-16 shrink-0 overflow-hidden rounded-md">
                            <MediaVisual
                              src={catalogGame.image}
                              alt={catalogGame.title}
                              title={catalogGame.title}
                              tone={catalogGame.visualTone}
                              aspectClass="aspect-[4/3]"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {catalogGame.title}
                            </p>
                            <p className="truncate text-xs text-[var(--text-secondary)]">
                              {catalogGame.genre[language]} · {catalogGame.developer}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!alreadySaved && (
                            <select
                              aria-label={`${catalogGame.title} ${t.userGames.statusLabel}`}
                              value={selectedStatus}
                              onChange={(e) =>
                                setDraftStatuses((prev) => ({
                                  ...prev,
                                  [catalogGame.id]: e.target.value as UserGameStatus,
                                }))
                              }
                              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                            >
                              {USER_GAME_STATUSES.map((statusOpt) => (
                                <option key={statusOpt} value={statusOpt}>
                                  {t.userGames.statuses[statusOpt]}
                                </option>
                              ))}
                            </select>
                          )}

                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() => void handleSaveCatalogGame(catalogGame)}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                              alreadySaved
                                ? 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-default'
                                : 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]'
                            }`}
                          >
                            {alreadySaved ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.userGames.alreadySaved}</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.controls.save}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Saved Games List */}
        {userGames.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {t.userGames.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t.userGames.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {userGames.map((saved) => (
              <div
                key={saved.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                <MediaVisual
                  src={saved.image}
                  alt={saved.title}
                  title={saved.title}
                  tone={saved.visualTone}
                  aspectClass="aspect-[16/9]"
                />
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] line-clamp-1">
                      {saved.title}
                    </h3>
                    <span className="shrink-0 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                      {t.userGames.statuses[saved.status]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      aria-label={`${saved.title} ${t.userGames.statusLabel}`}
                      value={saved.status}
                      onChange={(e) =>
                        void updateUserGameStatus(saved.gameId, e.target.value as UserGameStatus)
                      }
                      className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    >
                      {USER_GAME_STATUSES.map((statusOpt) => (
                        <option key={statusOpt} value={statusOpt}>
                          {t.userGames.statuses[statusOpt]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => void removeUserGame(saved.gameId)}
                      aria-label={`${t.userGames.removeButton} ${saved.title}`}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.userGames.removeButton}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'saved', label: t.profile.savedBuildsTab, count: savedBuilds.length },
          {
            id: 'rank-history',
            label: t.profile.rankHistoryTab,
            count: currentAccount.rankHistory.length,
          },
          {
            id: 'xp-ledger',
            label: t.profile.xpLedgerTab,
            count: currentXpSummary.acceptedEvents.length,
          },
          { id: 'achievements', label: t.profile.achievementsTab, count: achievements.length },
          { id: 'activity', label: t.profile.activityTab, count: auditLogs.length },
        ]}
      />

      {tab === 'saved' && (
        savedBuilds.length === 0 ? (
          <EmptyState
            actionLabel={t.home.exploreBuilds}
            onAction={() => setPage('genshin-builds')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {savedBuilds.map((b) => (
              <BuildCard
                key={b.id}
                build={b}
                saved={true}
                onToggleSave={toggleSaveBuild}
                onSelect={openBuildDetails}
              />
            ))}
          </div>
        )
      )}

      {tab === 'rank-history' && <RankHistoryList history={currentAccount.rankHistory} />}

      {tab === 'xp-ledger' && (
        <div className="space-y-4">
          {currentXpSummary.rejectedEvents.length > 0 && (
            <div className="space-y-2">
              {currentXpSummary.rejectedEvents.map((rej) => (
                <div
                  key={rej.event.id}
                  className="flex flex-col gap-1 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>
                      {rej.event.description[language]} ({rej.reason})
                    </span>
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                    +{rej.event.rawXp} XP stripped
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {currentXpSummary.acceptedEvents
              .slice()
              .reverse()
              .slice(0, 15)
              .map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--text-primary)]">
                        {ev.description[language]}
                      </p>
                      <p className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        {ev.timestamp}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 font-semibold text-[var(--text-primary)]">
                    +{ev.rawXp} XP
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {tab === 'achievements' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {achievements.map((ach) => (
            <AchievementCard key={ach.id} item={ach} />
          ))}
        </div>
      )}

      {tab === 'activity' && (
        <div className="space-y-3">
          {auditLogs.slice(0, 5).map((log) => (
            <div
              key={log.id}
              className="flex flex-col gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {log.action[language]} · <span className="text-[var(--text-secondary)]">{log.target}</span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{log.note[language]}</p>
              </div>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                {log.timestamp}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
