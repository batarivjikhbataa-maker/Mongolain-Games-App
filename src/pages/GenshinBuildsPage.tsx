import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Flag,
  History,
  MessageSquare,
  Share2,
  Shield,
  Swords,
  Users,
} from 'lucide-react';
import { BuildCard, StatusIndicator } from '../components/cards/DomainCards';
import { ElementIcon, MediaVisual } from '../components/ui/MediaVisual';
import { EmptyState, FilterPanel, Modal, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { GenshinElement, GenshinRole } from '../types/loreverse';

export function GenshinBuildsPage() {
  const {
    builds,
    selectedBuildId,
    setSelectedBuildId,
    savedBuildIds,
    toggleSaveBuild,
    addBuildComment,
    reportBuild,
    language,
    t,
  } = useApp();

  const [query, setQuery] = useState('');
  const [elementFilter, setElementFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [detailTab, setDetailTab] = useState('loadout');
  const [commentInput, setCommentInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const reportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (reportTimerRef.current !== null) window.clearTimeout(reportTimerRef.current);
    };
  }, []);

  const elements: GenshinElement[] = ['Pyro', 'Hydro', 'Electro', 'Dendro', 'Anemo', 'Cryo', 'Geo'];
  const roles: GenshinRole[] = ['Main DPS', 'Sub-DPS', 'Support', 'Driver'];

  const filteredBuilds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return builds.filter((b) => {
      const matchesQ =
        !q ||
        b.characterName.toLowerCase().includes(q) ||
        b.title[language].toLowerCase().includes(q) ||
        b.summary[language].toLowerCase().includes(q);
      const matchesEl = elementFilter === 'all' || b.element === elementFilter;
      const matchesRole = roleFilter === 'all' || b.role === roleFilter;
      return matchesQ && matchesEl && matchesRole;
    });
  }, [builds, query, elementFilter, roleFilter, language]);

  const activeBuild =
    builds.find((b) => b.id === selectedBuildId) || filteredBuilds[0] || builds[0];
  if (!activeBuild) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">{t.genshin.title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {language === 'mn' ? 'Одоогоор эх сурвалжаар баталгаажсан билд алга. Шалгасан заавар нэмэгдэхэд энд харагдана.' : 'No source-verified builds are published yet. Verified guides will appear here when available.'}
        </p>
      </div>
    );
  }
  const isSaved = savedBuildIds.includes(activeBuild.id);

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/#genshin/${activeBuild.id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedId(activeBuild.id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    addBuildComment(activeBuild.id, commentInput);
    setCommentInput('');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    reportBuild(activeBuild.id, reportReason);
    setReportReason('');
    setReportSubmitted(true);
    if (reportTimerRef.current !== null) window.clearTimeout(reportTimerRef.current);
    reportTimerRef.current = window.setTimeout(() => {
      setReportSubmitted(false);
      setReportModalOpen(false);
    }, 1000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.genshin.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.genshin.subtitle}</p>
      </div>

      {/* Selected Build Full Detail View */}
      <section
        aria-label={activeBuild.characterName}
        className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="lg:col-span-4 xl:col-span-3">
            <MediaVisual
              src={activeBuild.image}
              alt={`${activeBuild.characterName} artwork`}
              title={activeBuild.characterName}
              subtitle={`Patch ${activeBuild.patchVersion}`}
              element={activeBuild.element}
              objectPosition="top"
              aspectClass="aspect-[3/4] max-h-[360px] lg:max-h-none lg:h-full"
            />
          </div>

          <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8 xl:col-span-9 lg:p-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                    <ElementIcon element={activeBuild.element} className="h-4 w-4" />
                    {activeBuild.element}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBuild.role}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBuild.weaponType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{'★'.repeat(activeBuild.rarity)}</span>
                </div>
                <StatusIndicator status={activeBuild.status} />
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
                {activeBuild.characterName} — {activeBuild.title[language]}
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeBuild.summary[language]}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 border-y border-[var(--border-hairline)] py-3.5 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{language === 'mn' ? 'Тоглоомын хувилбар' : 'Game version'}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">{activeBuild.patchVersion || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{language === 'mn' ? 'Эх сурвалж' : 'Source'}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">{activeBuild.sourceName || activeBuild.contributor}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{language === 'mn' ? 'Шалгасан огноо' : 'Verified date'}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">{activeBuild.updatedAt || '—'}</p>
                </div>
              </div>
              {activeBuild.sourceUrl && <a href={activeBuild.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-medium text-[var(--accent-primary)] underline">{language === 'mn' ? 'Эх сурвалжийг нээх' : 'Open source'}</a>}
            </div>

            {/* Action Toolbar: Save, Share, Report */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => toggleSaveBuild(activeBuild.id)}
                aria-pressed={isSaved}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isSaved
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSaved ? t.controls.saved : t.controls.save}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
              >
                {copiedId === activeBuild.id ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === activeBuild.id ? t.controls.copied : t.controls.share}</span>
              </button>

              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.controls.report}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Tabs for Loadout / Team & Rotation / Comments / Revision History */}
        <div className="border-t border-[var(--border-hairline)] px-6 pt-2">
          <Tabs
            activeId={detailTab}
            onChange={setDetailTab}
            items={[
              { id: 'loadout', label: `${t.genshin.weapons} & ${t.genshin.artifacts}` },
              { id: 'rotation', label: `${t.genshin.teamComp} & ${t.genshin.rotationGuide}` },
              { id: 'comments', label: t.genshin.comments, count: activeBuild.comments.length },
              { id: 'history', label: t.genshin.revisionHistory, count: activeBuild.revisions.length },
            ]}
          />
        </div>

        <div className="p-6">
          {detailTab === 'loadout' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Weapons */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
                  <Swords className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t.genshin.weapons}</span>
                </h3>
                <div className="space-y-2.5">
                  {activeBuild.weapons.map((w, idx) => (
                    <div
                      key={w.name}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          <span className="font-mono-num mr-2 text-[var(--accent-primary)]">
                            0{idx + 1}.
                          </span>
                          {w.name}
                        </span>
                        <span className="font-mono-num text-xs text-[var(--text-muted)]">
                          {w.rarity}★ · {w.refinement}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {w.note[language]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Artifacts */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
                  <Shield className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t.genshin.artifacts}</span>
                </h3>
                <div className="space-y-2.5">
                  {activeBuild.artifacts.map((a) => (
                    <div
                      key={a.setName}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {a.setName}
                        </span>
                        <span className="font-mono-num text-xs text-[var(--accent-primary)]">
                          {a.pieces}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {a.note[language]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Stats & Substats */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {t.genshin.mainStats}
                </h3>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t.genshin.sands}</dt>
                    <dd className="text-right font-medium text-[var(--text-primary)]">
                      {activeBuild.mainStats.sands[language]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t.genshin.goblet}</dt>
                    <dd className="text-right font-medium text-[var(--text-primary)]">
                      {activeBuild.mainStats.goblet[language]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t.genshin.circlet}</dt>
                    <dd className="text-right font-medium text-[var(--text-primary)]">
                      {activeBuild.mainStats.circlet[language]}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Substats & Talent Priority */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {t.genshin.substats}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                    {activeBuild.substats.map((sub, i) => (
                      <li key={i}>• {sub[language]}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {t.genshin.talentPriority}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                    {activeBuild.talentPriority.map((tp, i) => (
                      <li key={i}>{tp[language]}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {detailTab === 'rotation' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
                  <Users className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t.genshin.teamComp}</span>
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeBuild.teamComp.map((member) => (
                    <div
                      key={member.name}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
                        <ElementIcon element={member.element} className="h-3.5 w-3.5" />
                        <span>{member.element}</span>
                      </div>
                      <p className="mt-1.5 font-display text-sm font-semibold text-[var(--text-primary)]">
                        {member.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{member.role}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-7">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {t.genshin.rotationGuide}
                </h3>
                <ol className="space-y-2.5">
                  {activeBuild.rotation.map((step, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]"
                    >
                      {step[language]}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {detailTab === 'comments' && (
            <div className="space-y-4">
              <form onSubmit={handleCommentSubmit} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder={t.genshin.addCommentPlaceholder}
                  className="h-11 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.genshin.postComment}</span>
                </button>
              </form>

              {activeBuild.comments.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="space-y-3">
                  {activeBuild.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4"
                    >
                      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">{c.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{c.timestamp}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--text-primary)]">{c.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === 'history' && (
            activeBuild.revisions.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="space-y-3">
                {activeBuild.revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-col gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <History className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {rev.version}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">Patch {rev.patch}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rev.author}</span>
                      </div>
                      <p className="mt-1 text-sm text-[var(--text-primary)]">
                        {rev.summary[language]}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {rev.date}
                    </span>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </section>

      {/* Filter & Switch Between All Genshin Builds */}
      <section className="space-y-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={t.controls.searchPlaceholder}
        />

        <FilterPanel
          onReset={() => {
            setQuery('');
            setElementFilter('all');
            setRoleFilter('all');
          }}
          groups={[
            {
              id: 'element',
              label: t.genshin.roleAndElement,
              value: elementFilter,
              options: [
                { value: 'all', label: t.genshin.allElements },
                ...elements.map((el) => ({ value: el, label: el })),
              ],
              onChange: setElementFilter,
            },
            {
              id: 'role',
              label: t.genshin.characterInfo,
              value: roleFilter,
              options: [
                { value: 'all', label: t.genshin.allRoles },
                ...roles.map((r) => ({ value: r, label: r })),
              ],
              onChange: setRoleFilter,
            },
          ]}
        />

        {filteredBuilds.length === 0 ? (
          <EmptyState
            actionLabel={t.controls.resetFilters}
            onAction={() => {
              setQuery('');
              setElementFilter('all');
              setRoleFilter('all');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBuilds.map((b) => (
              <BuildCard
                key={b.id}
                build={b}
                saved={savedBuildIds.includes(b.id)}
                onToggleSave={toggleSaveBuild}
                onSelect={(id) => {
                  setSelectedBuildId(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        )}
      </section>

      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title={t.genshin.reportTitle}
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            {activeBuild.characterName} — {activeBuild.title[language]}
          </p>
          <textarea
            rows={4}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder={t.genshin.reportReasonPlaceholder}
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {reportSubmitted && (
            <p className="text-xs font-medium text-[var(--status-success)]">
              Report logged in prototype audit trail.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.controls.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t.controls.submit}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
