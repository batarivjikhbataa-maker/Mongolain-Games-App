import { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { NotificationItem } from '../components/cards/DomainCards';
import { EmptyState, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    setPage,
    t,
  } = useApp();

  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => {
    if (tab === 'unread') return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.notifications.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.notifications.subtitle}</p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.controls.markAllRead}</span>
          </button>
        )}
      </div>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'all', label: t.notifications.all, count: notifications.length },
          { id: 'unread', label: t.notifications.unread, count: unreadCount },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <NotificationItem
              key={item.id}
              item={item}
              onRead={markNotificationRead}
              onDismiss={dismissNotification}
              onNavigate={item.targetPage ? () => setPage(item.targetPage!) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
