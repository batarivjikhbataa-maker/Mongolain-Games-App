import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BuildCard, StatisticsCard } from '../components/cards/DomainCards';
import { MediaVisual } from '../components/ui/MediaVisual';
import { Dropdown, EmptyState, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function GameDetailsPage() {
  const {
    games,
    selectedGameId,
    setSelectedGameId,
    builds,
    news,
    posts,
    savedBuildIds,
    toggleSaveBuild,
    openBuildDetails,
    setPage,
    language,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');

  const game = games.find((g) => g.id === selectedGameId) || games[0];
  if (!game) return <div className="rounded-xl border border-[var(--border-hairline)] p-6 text-sm text-[var(--text-secondary)]">{language === 'mn' ? 'Тоглоомын мэдээлэл ачаалж байна эсвэл одоогоор байхгүй байна.' : 'Game information is loading or currently unavailable.'}</div>;
  const relatedBuilds =
    game.id === 'genshin-impact'
      ? builds.filter((b) => b.status === 'Published' || b.status === 'In Review')
      : [];
  const relatedNews = news.filter((n) =>
    n.gameTag.toLowerCase().includes(game.title.split(':')[0].toLowerCase()),
  );
  const relatedPosts = posts.filter((p) => p.gameTitle === game.title);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPage('games')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.controls.back}</span>
        </button>

        <Dropdown
          label={t.gameDetails.selectGame}
          value={game.id}
          options={games.map((g) => ({ value: g.id, label: g.title }))}
          onChange={(id) => setSelectedGameId(id)}
          align="right"
        />
      </div>

      {/* Title Banner */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MediaVisual
              src={game.image}
              alt={game.title}
              title={game.title}
              tone={game.visualTone}
              aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full"
            />
          </div>
          <div className="flex flex-col justify-center p-6 lg:col-span-7 lg:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>{game.genre[language]}</span>
              <span aria-hidden="true">·</span>
              <span>{game.developer}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{game.releaseYear}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {game.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.summary[language]}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
              <span>{game.platforms.join(' · ')}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatisticsCard label={t.gameDetails.developer} value={game.developer || '—'} />
        <StatisticsCard label={language === 'mn' ? 'Гарсан огноо' : 'Release date'} value={game.releaseDate || String(game.releaseYear || '—')} />
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        {game.officialUrl && <a className="text-[var(--accent-primary)] underline" href={game.officialUrl} target="_blank" rel="noreferrer">{language === 'mn' ? 'Албан ёсны сайт' : 'Official website'}</a>}
        {game.storeUrl && <a className="text-[var(--accent-primary)] underline" href={game.storeUrl} target="_blank" rel="noreferrer">{language === 'mn' ? 'Дэлгүүрийн хуудас' : 'Store page'}</a>}
        {game.sourceUrl && <a className="text-[var(--accent-primary)] underline" href={game.sourceUrl} target="_blank" rel="noreferrer">{language === 'mn' ? 'Мэдээллийн эх сурвалж' : 'Information source'}</a>}
      </div>

      <Tabs
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'overview', label: t.gameDetails.overview },
          { id: 'builds', label: t.gameDetails.builds, count: relatedBuilds.length },
          { id: 'patches', label: t.gameDetails.patches, count: relatedNews.length },
          { id: 'community', label: t.gameDetails.community, count: relatedPosts.length },
          { id: 'stats', label: t.gameDetails.stats },
        ]}
      />

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {t.gameDetails.overview}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.overview[language]}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {t.gameDetails.highlights}
            </h2>
            <ul className="mt-3 space-y-3">
              {game.highlights.map((hl, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{hl[language]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'builds' && (
        relatedBuilds.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {relatedBuilds.map((b) => (
              <BuildCard
                key={b.id}
                build={b}
                saved={savedBuildIds.includes(b.id)}
                onToggleSave={toggleSaveBuild}
                onSelect={openBuildDetails}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t.states.emptyTitle}
            description={t.genshin.subtitle}
            actionLabel={t.home.exploreBuilds}
            onAction={() => setPage('genshin-builds')}
          />
        )
      )}

      {activeTab === 'patches' && (
        relatedNews.length > 0 ? (
          <div className="space-y-4">
            {relatedNews.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span>{item.category[language]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{item.publishedAt}</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-[var(--text-primary)]">
                  {item.title[language]}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {item.body[language]}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState />
        )
      )}

      {activeTab === 'community' && (
        relatedPosts.length > 0 ? (
          <div className="space-y-4">
            {relatedPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text-primary)]">{post.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{post.timestamp}</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-[var(--text-primary)]">
                  {post.title[language]}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {post.body[language]}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState />
        )
      )}

      {activeTab === 'stats' && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatisticsCard label="Build Guides Indexed" value={String(game.featuredBuildsCount)} />
            <StatisticsCard label="Patch Stability" value="99.4%" delta="+1.2%" />
            <StatisticsCard label="Avg Session Length" value="68 min" />
          </div>
        </div>
      )}
    </div>
  );
}
