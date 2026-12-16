import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
} from 'lucide-react';
import { EmptyState, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { CommunityPost } from '../types/loreverse';

export function CommunityPage() {
  const {
    posts,
    toggleUpvotePost,
    createCommunityPost,
    games,
    language,
    isAuthenticated,
    openAuthModal,
    openPublicProfile,
    t,
  } = useApp();

  const [topic, setTopic] = useState('all');
  const [query, setQuery] = useState('');

  const [newCategory, setNewCategory] = useState<CommunityPost['category']>('Theorycraft');
  const [newGame, setNewGame] = useState(games[0]?.title ?? 'Genshin Impact');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && errorMessage === t.community.signInToPost) {
      setErrorMessage(null);
    }
  }, [isAuthenticated, errorMessage, t.community.signInToPost]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesTopic = topic === 'all' || p.category === topic;
      const matchesQ =
        !q ||
        p.title[language].toLowerCase().includes(q) ||
        p.body[language].toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q);
      return matchesTopic && matchesQ;
    });
  }, [posts, topic, query, language]);

  const handleUnauthenticatedInteract = () => {
    if (!isAuthenticated) {
      setSuccessMessage(null);
      setErrorMessage(t.community.signInToPost);
      openAuthModal('signin');
    }
  };

  const handleResetComposer = () => {
    setNewCategory('Theorycraft');
    setNewGame(games[0]?.title ?? 'Genshin Impact');
    setNewTitle('');
    setNewBody('');
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isAuthenticated) {
      setErrorMessage(t.community.signInToPost);
      openAuthModal('signin');
      return;
    }

    if (!newTitle.trim() || !newBody.trim()) {
      setErrorMessage(t.community.emptyFieldsError);
      return;
    }

    setSubmitting(true);
    try {
      const result = await createCommunityPost(newCategory, newTitle, newBody, newGame);
      if (!result.ok) {
        setErrorMessage(result.error ?? t.community.emptyFieldsError);
        if (result.requiresAuth) {
          openAuthModal('signin');
        }
        return;
      }

      setNewTitle('');
      setNewBody('');
      if (topic !== 'all' && topic !== newCategory) {
        setTopic('all');
      }
      setSuccessMessage(t.community.publishSuccess);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.community.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.community.subtitle}</p>
      </div>

      <SearchBar value={query} onChange={setQuery} />

      <Tabs
        activeId={topic}
        onChange={setTopic}
        items={[
          { id: 'all', label: t.community.allTopics, count: posts.length },
          { id: 'Theorycraft', label: 'Theorycraft' },
          { id: 'Strategy', label: 'Strategy' },
          { id: 'Showcase', label: 'Showcase' },
          { id: 'LFG', label: 'LFG' },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          actionLabel={t.controls.resetFilters}
          onAction={() => {
            setTopic('all');
            setQuery('');
          }}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={() => openPublicProfile(post.author)}
                  className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                >
                  {post.author}
                </button>
                <span aria-hidden="true">·</span>
                <span>{post.authorTag}</span>
                <span aria-hidden="true">·</span>
                <span>{post.gameTitle}</span>
                <span aria-hidden="true">·</span>
                <span>{post.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{post.timestamp}</span>
              </div>

              <h2 className="mt-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                {post.title[language]}
              </h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {post.body[language]}
              </p>

              <div className="mt-4 flex items-center gap-3 border-t border-[var(--border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => toggleUpvotePost(post.id)}
                  aria-pressed={Boolean(post.upvoted)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    post.upvoted
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono-num">{post.upvotes}</span>
                  <span>{t.community.upvote}</span>
                </button>

                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono-num">{post.replies}</span>
                  <span>{t.community.replies}</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Always-visible Inline Post Composer below posts list */}
      <section
        aria-label={t.community.composerTitle}
        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-2 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {t.community.composerTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.community.composerSubtitle}
            </p>
          </div>

          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors duration-150 sm:self-auto"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.auth.signIn}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-[var(--status-success)]/40 bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="community-post-topic"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.community.topicLabel}
              </label>
              <select
                id="community-post-topic"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as CommunityPost['category'])}
                disabled={submitting}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="Theorycraft">Theorycraft</option>
                <option value="Strategy">Strategy</option>
                <option value="Showcase">Showcase</option>
                <option value="LFG">LFG</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="community-post-game"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.community.gameLabel}
              </label>
              <select
                id="community-post-game"
                value={newGame}
                onChange={(e) => setNewGame(e.target.value)}
                disabled={submitting}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.title}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="community-post-title"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.community.postTitleLabel}
            </label>
            <input
              id="community-post-title"
              type="text"
              readOnly={!isAuthenticated}
              value={newTitle}
              onClick={handleUnauthenticatedInteract}
              onChange={(e) => {
                if (!isAuthenticated) {
                  handleUnauthenticatedInteract();
                  return;
                }
                setNewTitle(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t.community.titlePlaceholder}
              disabled={submitting}
              className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="community-post-body"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.community.postBodyLabel}
            </label>
            <textarea
              id="community-post-body"
              rows={5}
              readOnly={!isAuthenticated}
              value={newBody}
              onClick={handleUnauthenticatedInteract}
              onChange={(e) => {
                if (!isAuthenticated) {
                  handleUnauthenticatedInteract();
                  return;
                }
                setNewBody(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t.community.bodyPlaceholder}
              disabled={submitting}
              className="min-h-[132px] w-full resize-y rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleResetComposer}
              disabled={submitting}
              className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 sm:w-auto"
            >
              {t.controls.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:w-auto"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{submitting ? t.community.publishing : t.community.publish}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
