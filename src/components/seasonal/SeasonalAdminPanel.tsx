import React, { useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Lock, Plus, RotateCcw, Snowflake, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  MarketplaceListingCategory,
  SeasonalCampaignConfig,
  WinterChallengeItem,
} from '../../types/loreverse';

export function SeasonalAdminPanel() {
  const {
    seasonalCampaign,
    updateSeasonalCampaign,
    resetSeasonalCampaign,
    campaignScheduleActive,
    rolePermissions,
    games,
    language,
    t,
  } = useApp();

  const [draft, setDraft] = useState<SeasonalCampaignConfig>(seasonalCampaign);
  const [savedNotice, setSavedNotice] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Add-challenge mini form
  const [chTitleEn, setChTitleEn] = useState('');
  const [chTitleMn, setChTitleMn] = useState('');
  const [chGame, setChGame] = useState(games[0]?.title ?? 'Genshin Impact');
  const [chGoalEn, setChGoalEn] = useState('');
  const [chGoalMn, setChGoalMn] = useState('');

  useEffect(() => {
    setDraft(seasonalCampaign);
  }, [seasonalCampaign]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const canEdit = rolePermissions.canManageRolesAndSettings;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    if (draft.autoSchedule && draft.startAt && draft.endAt) {
      const startMs = Date.parse(draft.startAt);
      const endMs = Date.parse(draft.endAt);
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs < startMs) {
        setScheduleError(
          language === 'mn'
            ? 'Дуусах огноо нь эхлэх огнооноос өмнө байж болохгүй.'
            : 'End date/time must be after start date/time.',
        );
        return;
      }
    }
    setScheduleError(null);
    updateSeasonalCampaign(draft);
    setSavedNotice(true);
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const toggleFeaturedGame = (gameId: string) => {
    if (!canEdit) return;
    setDraft((prev) => {
      const exists = prev.featuredGameIds.includes(gameId);
      return {
        ...prev,
        featuredGameIds: exists
          ? prev.featuredGameIds.filter((id) => id !== gameId)
          : [...prev.featuredGameIds, gameId],
      };
    });
  };

  const handleAddChallenge = () => {
    if (!canEdit) return;
    const tEn = chTitleEn.trim();
    const tMn = chTitleMn.trim() || tEn;
    const gEn = chGoalEn.trim();
    const gMn = chGoalMn.trim() || gEn;
    if (!tEn || !gEn) return;

    const newItem: WinterChallengeItem = {
      id: `winter-ch-${Date.now()}`,
      title: { en: tEn, mn: tMn },
      gameName: chGame.trim() || 'Genshin Impact',
      objective: { en: gEn, mn: gMn },
      status: 'open',
    };

    const nextChallenges = [...draft.challenges, newItem];
    setDraft((prev) => ({ ...prev, challenges: nextChallenges }));
    updateSeasonalCampaign({ challenges: nextChallenges });
    setChTitleEn('');
    setChTitleMn('');
    setChGoalEn('');
    setChGoalMn('');
  };

  const handleRemoveChallenge = (id: string) => {
    if (!canEdit) return;
    const nextChallenges = draft.challenges.filter((c) => c.id !== id);
    setDraft((prev) => ({ ...prev, challenges: nextChallenges }));
    updateSeasonalCampaign({ challenges: nextChallenges });
  };

  const categoryOptions: Array<{ value: MarketplaceListingCategory | 'all'; label: string }> = [
    { value: 'all', label: t.marketSystem.allTypes },
    { value: 'account', label: t.marketSystem.categories.account },
    { value: 'item', label: t.marketSystem.categories.item },
    { value: 'currency', label: t.marketSystem.categories.currency },
    { value: 'service', label: t.marketSystem.categories.service },
    { value: 'other', label: t.marketSystem.categories.other },
  ];

  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--text-primary)]">
            <Snowflake className="h-4 w-4 text-[var(--winter-gold,var(--accent-primary))]" aria-hidden="true" />
            <span>{t.seasonal.adminTitle}</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.seasonal.adminSubtitle}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 self-start rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
            campaignScheduleActive
              ? 'border-[var(--winter-pine-border,var(--border-hairline))] bg-[var(--winter-pine-soft,var(--bg-elevated))] text-[var(--status-success)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {campaignScheduleActive
              ? t.seasonal.adminScheduleStatusActive
              : t.seasonal.adminScheduleStatusInactive}
          </span>
        </span>
      </div>

      {!canEdit && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]">
          <Lock className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Owner / Admin role required to edit seasonal event configuration.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            role="switch"
            aria-checked={draft.enabled}
            disabled={!canEdit}
            onClick={() => {
              const next = { ...draft, enabled: !draft.enabled };
              setDraft(next);
              updateSeasonalCampaign({ enabled: next.enabled });
            }}
            className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              draft.enabled
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{t.seasonal.adminEnableTheme}</span>
            <span className="font-mono-num">
              {draft.enabled ? t.seasonal.statusOn : t.seasonal.statusOff}
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={draft.autoSchedule}
            disabled={!canEdit}
            onClick={() => {
              const next = { ...draft, autoSchedule: !draft.autoSchedule };
              setDraft(next);
              updateSeasonalCampaign({ autoSchedule: next.autoSchedule });
            }}
            className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              draft.autoSchedule
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{t.seasonal.adminAutoSchedule}</span>
            <span className="font-mono-num">
              {draft.autoSchedule ? t.seasonal.statusOn : t.seasonal.statusOff}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminStartDate}
            </label>
            <input
              type="datetime-local"
              value={draft.startAt}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, startAt: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminEndDate}
            </label>
            <input
              type="datetime-local"
              value={draft.endAt}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, endAt: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
        </div>
        {scheduleError && (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {scheduleError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminEventTitleEn}
            </label>
            <input
              type="text"
              value={draft.eventTitle.en}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  eventTitle: { ...prev.eventTitle, en: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminEventTitleMn}
            </label>
            <input
              type="text"
              value={draft.eventTitle.mn}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  eventTitle: { ...prev.eventTitle, mn: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminEventSubEn}
            </label>
            <input
              type="text"
              value={draft.eventSubtitle.en}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  eventSubtitle: { ...prev.eventSubtitle, en: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminEventSubMn}
            </label>
            <input
              type="text"
              value={draft.eventSubtitle.mn}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  eventSubtitle: { ...prev.eventSubtitle, mn: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminBannerNoteEn}
            </label>
            <input
              type="text"
              value={draft.bannerNote.en}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  bannerNote: { ...prev.bannerNote, en: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminBannerNoteMn}
            </label>
            <input
              type="text"
              value={draft.bannerNote.mn}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  bannerNote: { ...prev.bannerNote, mn: e.target.value },
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminFeaturedGames}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {games.map((g) => {
                const active = draft.featuredGameIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleFeaturedGame(g.id)}
                    className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-60 ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {g.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {t.seasonal.adminMarketCategory}
            </label>
            <select
              value={draft.marketplaceCategoryHighlight}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  marketplaceCategoryHighlight: e.target.value as MarketplaceListingCategory | 'all',
                }))
              }
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] disabled:opacity-60"
            >
              {categoryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Manage Challenges */}
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {t.seasonal.adminChallengesLabel} ({draft.challenges.length})
          </p>

          {draft.challenges.length > 0 && (
            <ul className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3">
              {draft.challenges.map((ch) => (
                <li key={ch.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {ch.title[language]} · <span className="text-[var(--text-muted)]">{ch.gameName}</span>
                    </p>
                    <p className="truncate text-[var(--text-secondary)]">{ch.objective[language]}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleRemoveChallenge(ch.id)}
                    aria-label={t.marketSystem.deleteBtn}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger)] disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {canEdit && (
            <div className="grid grid-cols-1 gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                value={chTitleEn}
                onChange={(e) => setChTitleEn(e.target.value)}
                placeholder={t.seasonal.adminChallengeTitleEn}
                className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={chTitleMn}
                onChange={(e) => setChTitleMn(e.target.value)}
                placeholder={t.seasonal.adminChallengeTitleMn}
                className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={chGame}
                onChange={(e) => setChGame(e.target.value)}
                placeholder={t.seasonal.adminChallengeGame}
                className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={chGoalEn}
                onChange={(e) => setChGoalEn(e.target.value)}
                placeholder={t.seasonal.adminChallengeGoalEn}
                className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={chGoalMn}
                onChange={(e) => setChGoalMn(e.target.value)}
                placeholder={t.seasonal.adminChallengeGoalMn}
                className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddChallenge}
                disabled={!chTitleEn.trim() || !chGoalEn.trim()}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.seasonal.adminAddChallenge}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={!canEdit}
              className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {t.controls.save}
            </button>
            <button
              type="button"
              disabled={!canEdit}
              onClick={resetSeasonalCampaign}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.seasonal.adminResetDefault}</span>
            </button>
          </div>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--status-success)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.seasonal.adminSavedToast}</span>
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
