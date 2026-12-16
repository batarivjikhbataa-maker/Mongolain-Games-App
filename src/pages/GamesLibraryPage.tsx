import { useMemo, useState } from 'react';
import { GameCard } from '../components/cards/DomainCards';
import {
  Dropdown,
  EmptyState,
  FilterPanel,
  Pagination,
  SearchBar,
} from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function GamesLibraryPage() {
  const { games, openGameDetails, language, t } = useApp();
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('all');
  const [platform, setPlatform] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 4;

  const genres = useMemo(() => {
    const uniq = Array.from(new Set(games.map((g) => g.genre[language])));
    return [
      { value: 'all', label: t.games.allGenres },
      ...uniq.map((g) => ({ value: g, label: g })),
    ];
  }, [games, language, t.games.allGenres]);

  const platforms = [
    { value: 'all', label: t.games.allPlatforms },
    { value: 'PC', label: 'PC' },
    { value: 'PS5', label: 'PS5' },
    { value: 'iOS', label: 'iOS' },
    { value: 'Android', label: 'Android' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games
      .filter((g) => {
        const matchesQuery =
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.summary[language].toLowerCase().includes(q) ||
          g.developer.toLowerCase().includes(q);
        const matchesGenre = genre === 'all' || g.genre[language] === genre;
        const matchesPlatform = platform === 'all' || g.platforms.includes(platform);
        return matchesQuery && matchesGenre && matchesPlatform;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return b.releaseYear - a.releaseYear;
        return a.title.localeCompare(b.title);
      });
  }, [games, query, genre, platform, sortBy, language]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedGames = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetAll = () => {
    setQuery('');
    setGenre('all');
    setPlatform('all');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.games.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.games.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            label={t.games.sortBy}
            value={sortBy}
            options={[
              { value: 'newest', label: t.games.sortNewest },
              { value: 'alpha', label: t.games.sortAlpha },
            ]}
            onChange={(v) => setSortBy(v)}
            align="right"
          />
        </div>
      </div>

      <SearchBar
        value={query}
        onChange={(v) => {
          setQuery(v);
          setCurrentPage(1);
        }}
      />

      <FilterPanel
        onReset={resetAll}
        groups={[
          {
            id: 'genre',
            label: t.games.genreFilter,
            value: genre,
            options: genres,
            onChange: (v) => {
              setGenre(v);
              setCurrentPage(1);
            },
          },
          {
            id: 'platform',
            label: t.games.platformFilter,
            value: platform,
            options: platforms,
            onChange: (v) => {
              setPlatform(v);
              setCurrentPage(1);
            },
          },
        ]}
      />

      {pagedGames.length === 0 ? (
        <EmptyState actionLabel={t.controls.resetFilters} onAction={resetAll} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagedGames.map((game) => (
              <GameCard key={game.id} game={game} onSelect={openGameDetails} />
            ))}
          </div>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}
