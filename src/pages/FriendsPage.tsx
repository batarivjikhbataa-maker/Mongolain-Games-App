import React, { useMemo, useState } from 'react';
import { UserCheck, UserPlus, X } from 'lucide-react';
import { EmptyState, Modal, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function FriendsPage() {
  const { friends, acceptFriend, declineFriend, addFriendByHandle, openPublicProfile, language, t } =
    useApp();
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [handleInput, setHandleInput] = useState('');

  const requests = friends.filter((f) => f.pendingRequest);
  const connected = friends.filter((f) => !f.pendingRequest);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      tab === 'requests'
        ? requests
        : tab === 'online'
          ? connected.filter((f) => f.status !== 'Offline')
          : connected;

    return base.filter(
      (f) =>
        !q ||
        f.username.toLowerCase().includes(q) ||
        f.handle.toLowerCase().includes(q),
    );
  }, [tab, query, requests, connected]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleInput.trim()) return;
    addFriendByHandle(handleInput);
    setHandleInput('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.friends.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.friends.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>{t.friends.addFriend}</span>
        </button>
      </div>

      <SearchBar value={query} onChange={setQuery} />

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'all', label: t.friends.allFriends, count: connected.length },
          {
            id: 'online',
            label: t.friends.onlineNow,
            count: connected.filter((f) => f.status !== 'Offline').length,
          },
          { id: 'requests', label: t.friends.requests, count: requests.length },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState actionLabel={t.controls.resetFilters} onAction={() => { setTab('all'); setQuery(''); }} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((friend) => (
            <article
              key={friend.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-display text-sm font-bold text-[var(--text-primary)]">
                  {friend.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPublicProfile(friend.username)}
                      className="truncate text-left font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                    >
                      {friend.username}
                    </button>
                    <span
                      className={`text-xs font-medium ${
                        friend.status === 'Offline'
                          ? 'text-[var(--text-muted)]'
                          : 'text-[var(--status-success)]'
                      }`}
                    >
                      {friend.status}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {friend.currentActivity[language]}
                  </p>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[var(--text-muted)]">
                    {friend.rank} · {friend.mutualFriends} {t.friends.mutual}
                  </p>
                </div>
              </div>

              {friend.pendingRequest ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptFriend(friend.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.friends.accept}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => declineFriend(friend.id)}
                    aria-label={t.friends.decline}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[var(--text-muted)] shrink-0">{friend.handle}</span>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t.friends.addFriend}>
        <form onSubmit={handleAdd} className="space-y-4">
          <input
            type="text"
            required
            value={handleInput}
            onChange={(e) => setHandleInput(e.target.value)}
            placeholder="@username"
            className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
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
