import { useMemo, useState } from 'react';
import { NewsCard } from '../components/cards/DomainCards';
import { EmptyState, Modal, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { NewsItem } from '../types/loreverse';

export function NewsUpdatesPage() {
  const { news, language, t } = useApp();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(news.map((n) => n.category[language]))),
    [news, language],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return news.filter((item) => {
      const matchesCat = category === 'all' || item.category[language] === category;
      const matchesQ =
        !q ||
        item.title[language].toLowerCase().includes(q) ||
        item.excerpt[language].toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [news, category, query, language]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.news.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.news.subtitle}</p>
      </div>

      <SearchBar value={query} onChange={setQuery} />

      <Tabs
        activeId={category}
        onChange={setCategory}
        items={[
          { id: 'all', label: t.news.allCategories, count: news.length },
          ...categories.map((c) => ({ id: c, label: c })),
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          actionLabel={t.controls.resetFilters}
          onAction={() => {
            setCategory('all');
            setQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <NewsCard key={item.id} item={item} onOpen={setSelectedArticle} />
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedArticle)}
        onClose={() => setSelectedArticle(null)}
        title={selectedArticle ? selectedArticle.title[language] : ''}
      >
        {selectedArticle && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>{selectedArticle.category[language]}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedArticle.gameTag}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{selectedArticle.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedArticle.author}</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {selectedArticle.body[language]}
            </p>
            {selectedArticle.sourceUrl && (
              <a href={selectedArticle.sourceUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]">
                Мэдээний эх сурвалжийг нээх ↗
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
