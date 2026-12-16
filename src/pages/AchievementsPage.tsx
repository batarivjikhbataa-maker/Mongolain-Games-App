import { useMemo, useState } from 'react';
import { AchievementCard, StatisticsCard } from '../components/cards/DomainCards';
import { EmptyState, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export function AchievementsPage() {
  const { achievements, t } = useApp();
  const [filter, setFilter] = useState('all');

  const unlockedCount = achievements.filter((a) => a.progress >= a.target).length;
  const inProgressCount = achievements.filter((a) => a.progress > 0 && a.progress < a.target).length;

  const filtered = useMemo(() => {
    if (filter === 'unlocked') return achievements.filter((a) => a.progress >= a.target);
    if (filter === 'in-progress') return achievements.filter((a) => a.progress > 0 && a.progress < a.target);
    if (filter === 'locked') return achievements.filter((a) => a.progress === 0);
    return achievements;
  }, [achievements, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.achievements.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.achievements.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatisticsCard label={t.achievements.all} value={String(achievements.length)} />
        <StatisticsCard label={t.achievements.unlocked} value={String(unlockedCount)} />
        <StatisticsCard label={t.achievements.inProgress} value={String(inProgressCount)} />
      </div>

      <Tabs
        activeId={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: t.achievements.all, count: achievements.length },
          { id: 'unlocked', label: t.achievements.unlocked, count: unlockedCount },
          { id: 'in-progress', label: t.achievements.inProgress, count: inProgressCount },
          {
            id: 'locked',
            label: t.achievements.locked,
            count: achievements.filter((a) => a.progress === 0).length,
          },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState actionLabel={t.controls.resetFilters} onAction={() => setFilter('all')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <AchievementCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
