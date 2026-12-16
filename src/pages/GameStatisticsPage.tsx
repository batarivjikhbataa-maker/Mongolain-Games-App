import { StatisticsCard } from '../components/cards/DomainCards';
import { useApp } from '../context/AppContext';

export function GameStatisticsPage() {
  const { t, userGames, language } = useApp();
  const statuses = ['Playing', 'Active', 'Paused', 'Completed', 'Planning', 'Dropped'] as const;
  const labels: Record<(typeof statuses)[number], string> = {
    Playing: language === 'mn' ? 'Тоглож байгаа' : 'Playing',
    Active: language === 'mn' ? 'Идэвхтэй' : 'Active',
    Paused: language === 'mn' ? 'Түр зогсоосон' : 'Paused',
    Completed: language === 'mn' ? 'Дуусгасан' : 'Completed',
    Planning: language === 'mn' ? 'Төлөвлөсөн' : 'Planning',
    Dropped: language === 'mn' ? 'Орхисон' : 'Dropped',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">{t.stats.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {language === 'mn'
            ? 'Таны бүртгэсэн тоглоомуудаас тооцсон хувийн статистик. Нийтийн тоглогчдын тоо болон зохиомол үзүүлэлт ашиглахгүй.'
            : 'Personal statistics calculated from games you have saved. No estimated global player counts or fabricated metrics.'}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatisticsCard label={language === 'mn' ? 'Бүртгэсэн тоглоом' : 'Games saved'} value={String(userGames.length)} />
        {statuses.map((status) => (
          <StatisticsCard key={status} label={labels[status]} value={String(userGames.filter((game) => game.status === status).length)} />
        ))}
      </div>
    </div>
  );
}
