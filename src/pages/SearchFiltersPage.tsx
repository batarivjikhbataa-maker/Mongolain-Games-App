import { useMemo, useState } from 'react';
import { BuildCard, GameCard, NewsCard, ProductCard } from '../components/cards/DomainCards';
import { EmptyState, FilterPanel, SearchBar } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function SearchFiltersPage() {
  const {
    games,
    builds,
    news,
    posts,
    marketplace,
    savedBuildIds,
    toggleSaveBuild,
    openGameDetails,
    openBuildDetails,
    addToCart,
    setPage,
    globalSearchQuery,
    setGlobalSearchQuery,
    language,
    t,
  } = useApp();

  const [scope, setScope] = useState('all');

  const q = globalSearchQuery.trim().toLowerCase();

  const matchedGames = useMemo(
    () =>
      scope === 'all' || scope === 'games'
        ? games.filter(
            (g) =>
              !q ||
              g.title.toLowerCase().includes(q) ||
              g.summary[language].toLowerCase().includes(q),
          )
        : [],
    [games, scope, q, language],
  );

  const matchedBuilds = useMemo(
    () =>
      scope === 'all' || scope === 'builds'
        ? builds.filter(
            (b) =>
              !q ||
              b.characterName.toLowerCase().includes(q) ||
              b.title[language].toLowerCase().includes(q) ||
              b.element.toLowerCase().includes(q),
          )
        : [],
    [builds, scope, q, language],
  );

  const matchedNews = useMemo(
    () =>
      scope === 'all' || scope === 'news'
        ? news.filter(
            (n) =>
              !q ||
              n.title[language].toLowerCase().includes(q) ||
              n.excerpt[language].toLowerCase().includes(q),
          )
        : [],
    [news, scope, q, language],
  );

  const matchedPosts = useMemo(
    () =>
      scope === 'all' || scope === 'community'
        ? posts.filter(
            (p) =>
              !q ||
              p.title[language].toLowerCase().includes(q) ||
              p.body[language].toLowerCase().includes(q),
          )
        : [],
    [posts, scope, q, language],
  );

  const matchedMarket = useMemo(
    () =>
      scope === 'all' || scope === 'market'
        ? marketplace.filter(
            (m) =>
              !q ||
              m.name[language].toLowerCase().includes(q) ||
              m.description[language].toLowerCase().includes(q),
          )
        : [],
    [marketplace, scope, q, language],
  );

  const totalMatches =
    matchedGames.length +
    matchedBuilds.length +
    matchedNews.length +
    matchedPosts.length +
    matchedMarket.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.search.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.search.subtitle}</p>
      </div>

      <SearchBar value={globalSearchQuery} onChange={setGlobalSearchQuery} />

      <FilterPanel
        onReset={() => {
          setGlobalSearchQuery('');
          setScope('all');
        }}
        groups={[
          {
            id: 'scope',
            label: t.search.title,
            value: scope,
            options: [
              { value: 'all', label: t.search.scopeAll },
              { value: 'games', label: t.search.scopeGames },
              { value: 'builds', label: t.search.scopeBuilds },
              { value: 'news', label: t.search.scopeNews },
              { value: 'community', label: t.search.scopeCommunity },
              { value: 'market', label: t.search.scopeMarket },
            ],
            onChange: setScope,
          },
        ]}
      />

      <p className="font-mono-num text-xs text-[var(--text-secondary)]">
        {totalMatches} {t.search.resultsCount}
      </p>

      {totalMatches === 0 ? (
        <EmptyState
          actionLabel={t.controls.resetFilters}
          onAction={() => {
            setGlobalSearchQuery('');
            setScope('all');
          }}
        />
      ) : (
        <div className="space-y-8">
          {matchedBuilds.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.search.scopeBuilds} ({matchedBuilds.length})
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {matchedBuilds.map((b) => (
                  <BuildCard
                    key={b.id}
                    build={b}
                    saved={savedBuildIds.includes(b.id)}
                    onToggleSave={toggleSaveBuild}
                    onSelect={openBuildDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {matchedGames.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.search.scopeGames} ({matchedGames.length})
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {matchedGames.map((g) => (
                  <GameCard key={g.id} game={g} onSelect={openGameDetails} />
                ))}
              </div>
            </section>
          )}

          {matchedNews.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.search.scopeNews} ({matchedNews.length})
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {matchedNews.map((n) => (
                  <NewsCard key={n.id} item={n} onOpen={() => setPage('news')} />
                ))}
              </div>
            </section>
          )}

          {matchedPosts.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.search.scopeCommunity} ({matchedPosts.length})
              </h2>
              <div className="space-y-3">
                {matchedPosts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPage('community')}
                    className="block w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left hover:border-[var(--accent-border)]"
                  >
                    <p className="text-xs text-[var(--text-secondary)]">
                      {p.author} · {p.gameTitle} · {p.category}
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-[var(--text-primary)]">
                      {p.title[language]}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {matchedMarket.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.search.scopeMarket} ({matchedMarket.length})
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {matchedMarket.map((m) => (
                  <ProductCard
                    key={m.id}
                    item={m}
                    onAdd={addToCart}
                    onInspect={() => setPage('marketplace')}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
