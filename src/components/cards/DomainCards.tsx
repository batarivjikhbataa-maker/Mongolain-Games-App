import {
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  ShoppingBag,
  Snowflake,
  Star,
  TrendingUp,
  UserCheck,
  X,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AchievementItem,
  BuildReviewStatus,
  GameItem,
  GenshinBuild,
  MarketplaceItem,
  NewsItem,
  NotificationItemData,
  UserProfile,
} from '../../types/loreverse';
import { ElementIcon, MediaVisual } from '../ui/MediaVisual';
import { RankTierLabel } from '../rank/RankVisuals';

export function StatusIndicator({ status }: { status: BuildReviewStatus }) {
  const { t } = useApp();
  const label = t.statuses[status];

  const iconMap: Record<BuildReviewStatus, typeof CheckCircle2> = {
    Published: CheckCircle2,
    'In Review': Eye,
    'Pending Review': Clock,
    Draft: FileEdit,
    'Changes Requested': AlertCircle,
    Rejected: XCircle,
    Outdated: AlertCircle,
  };
  const colorMap: Record<BuildReviewStatus, string> = {
    Published: 'text-[var(--status-success)]',
    'In Review': 'text-[var(--status-info)]',
    'Pending Review': 'text-[var(--status-warning)]',
    Draft: 'text-[var(--text-secondary)]',
    'Changes Requested': 'text-[var(--status-warning)]',
    Rejected: 'text-[var(--status-danger)]',
    Outdated: 'text-[var(--text-muted)]',
  };

  const Icon = iconMap[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${colorMap[status]}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/* 5. GameCard */
export function GameCard({
  game,
  onSelect,
}: {
  game: GameItem;
  onSelect: (id: string) => void;
}) {
  const { language, isSeasonalActive, t } = useApp();
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-transform duration-150 hover:-translate-y-0.5 ${
        isSeasonalActive ? 'winter-card-frame' : ''
      }`}
    >
      <div className="relative">
        <MediaVisual
          src={game.image}
          alt={game.title}
          title={game.title}
          tone={game.visualTone}
          aspectClass="aspect-[4/3]"
        />
        {isSeasonalActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--winter-gold-border)] bg-black/55 text-[var(--winter-gold)] backdrop-blur-xs"
          >
            <Snowflake className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span>{game.genre[language]}</span>
          {game.releaseYear > 0 && <><span aria-hidden="true">·</span><span>{game.releaseYear}</span></>}
        </div>

        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--text-primary)] break-words sm:text-base sm:font-semibold">
          {game.title}
        </h3>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3 sm:line-clamp-2">
          {game.summary[language]}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <span className="font-mono-num min-w-0 break-words text-xs text-[var(--text-muted)]">
            {game.platforms.slice(0, 3).join(' / ')}
          </span>
          <button
            type="button"
            onClick={() => onSelect(game.id)}
            className="min-h-[42px] rounded-md px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] whitespace-nowrap shrink-0 transition-colors duration-150 sm:min-h-[36px] sm:px-3 sm:py-1.5"
          >
            {t.games.openDetails}
          </button>
        </div>
      </div>
    </article>
  );
}

/* 6. BuildCard */
export function BuildCard({
  build,
  onSelect,
  saved,
  onToggleSave,
}: {
  build: GenshinBuild;
  onSelect: (id: string) => void;
  saved: boolean;
  onToggleSave: (id: string) => void;
}) {
  const { language, isSeasonalActive, t } = useApp();
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-transform duration-150 hover:-translate-y-0.5 ${
        isSeasonalActive ? 'winter-card-frame' : ''
      }`}
    >
      <div className="relative">
        <MediaVisual
          src={build.image}
          alt={`${build.characterName} — ${build.title[language]}`}
          title={build.characterName}
          subtitle={`Patch ${build.patchVersion}`}
          element={build.element}
          objectPosition="top"
          aspectClass="aspect-[4/3]"
        />
        {isSeasonalActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--winter-gold-border)] bg-black/55 text-[var(--winter-gold)] backdrop-blur-xs"
          >
            <Snowflake className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <ElementIcon element={build.element} className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {build.element} · {build.role}
          </span>
          <StatusIndicator status={build.status} />
        </div>

        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--text-primary)] break-words sm:text-base sm:font-semibold">
          {build.characterName}: {build.title[language]}
        </h3>

        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3 sm:line-clamp-2">
          {build.summary[language]}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>{build.sourceName || build.contributor}</span>
          {build.patchVersion && <><span aria-hidden="true">·</span><span className="font-mono-num">v{build.patchVersion}</span></>}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            onClick={() => onSelect(build.id)}
            className="min-h-[42px] rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150 sm:min-h-[38px]"
          >
            {t.controls.readMore}
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(build.id)}
            aria-pressed={saved}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 sm:min-h-[38px] ${
              saved
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saved ? t.controls.saved : t.controls.save}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* 7. NewsCard */
export function NewsCard({
  item,
  onOpen,
}: {
  item: NewsItem;
  onOpen: (item: NewsItem) => void;
}) {
  const { language, t } = useApp();
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <MediaVisual
        src={item.image}
        alt={item.title[language]}
        title={item.gameTag}
        subtitle={item.publishedAt}
        aspectClass="aspect-[16/9]"
      />
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span>{item.category[language]}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{item.publishedAt}</span>
          <span aria-hidden="true">·</span>
          <span>{item.readTime}</span>
        </div>

        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--text-primary)] break-words sm:text-base sm:font-semibold">
          {item.title[language]}
        </h3>
        <p className="mt-1.5 flex-1 text-sm text-[var(--text-secondary)] line-clamp-3 sm:line-clamp-2">
          {item.excerpt[language]}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <span className="min-w-0 break-words text-xs text-[var(--text-muted)]">{item.author}</span>
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="min-h-[42px] rounded-md px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] whitespace-nowrap shrink-0 sm:min-h-[36px] sm:px-3 sm:py-1.5"
          >
            {t.controls.readMore}
          </button>
        </div>
      </div>
    </article>
  );
}

/* 8. UserProfileCard */
export function UserProfileCard({ profile }: { profile: UserProfile }) {
  const { language, t, previewRole, myPrivacy } = useApp();
  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] font-display text-xl font-bold text-[var(--accent-primary)]">
            {profile.username.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {profile.username}
              </h2>
              <RankTierLabel tier={profile.rank} />
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {previewRole.toUpperCase()}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {profile.handle} · {profile.region} · {t.profile.level}{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                Lv. {profile.level}
              </span>
              {myPrivacy.showTotalXp && (
                <>
                  {' '}
                  ·{' '}
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {profile.totalXp.toLocaleString()} XP
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="font-mono-num text-xs text-[var(--text-muted)]">
          Joined {profile.joinedDate}
        </div>
      </div>

      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
        {profile.bio[language]}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">{t.profile.achievementsLabel}</p>
          <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
            {profile.achievementsUnlocked}/{profile.achievementsTotal}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-secondary)]">{t.profile.postsPublished}</p>
          <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
            {profile.postsPublished}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-secondary)]">{t.profile.guidesPublished}</p>
          <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
            {profile.guidesPublished}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-secondary)]">{t.profile.helpfulVotes}</p>
          <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
            {profile.helpfulVotes.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-secondary)]">{t.profile.hoursTracked}</p>
          <p className="font-mono-num mt-1 text-lg font-semibold text-[var(--text-primary)]">
            {profile.hoursTracked.toLocaleString()}h
          </p>
        </div>
      </div>
    </section>
  );
}

/* 9. AchievementCard */
export function AchievementCard({ item }: { item: AchievementItem }) {
  const { language, t } = useApp();
  const unlocked = item.progress >= item.target;
  const pct = Math.min(100, Math.round((item.progress / item.target) * 100));

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
      <div>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)]">
            {item.game} · {item.tier}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              unlocked ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {unlocked ? t.achievements.unlocked : `${pct}%`}
          </span>
        </div>

        <h3 className="mt-2 font-display text-base font-semibold text-[var(--text-primary)]">
          {item.title[language]}
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {item.description[language]}
        </p>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{t.achievements.progressLabel}</span>
          <span className="font-mono-num">
            {item.progress} / {item.target}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${pct}%`,
              backgroundColor: unlocked ? 'var(--status-success)' : 'var(--accent-primary)',
            }}
          />
        </div>
      </div>
    </article>
  );
}

/* 10. ProductCard */
export function ProductCard({
  item,
  onAdd,
  onInspect,
}: {
  item: MarketplaceItem;
  onAdd: (id: string) => void;
  onInspect: (item: MarketplaceItem) => void;
}) {
  const { language, t } = useApp();
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <MediaVisual
        src={item.image}
        alt={item.name[language]}
        title={item.name[language]}
        subtitle={`$${item.priceUsd}`}
        aspectClass="aspect-[4/3]"
      />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>{item.category} · {item.seller}</span>
          <span className="font-mono-num">{item.stockStatus[language]}</span>
        </div>

        <button
          type="button"
          onClick={() => onInspect(item)}
          className="mt-2 text-left font-display text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
        >
          {item.name[language]}
        </button>

        <p className="mt-1.5 flex-1 text-sm text-[var(--text-secondary)] line-clamp-2">
          {item.description[language]}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <span className="font-mono-num text-base font-semibold text-[var(--text-primary)]">
            ${item.priceUsd.toFixed(2)}
          </span>
          <button
            type="button"
            onClick={() => onAdd(item.id)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.controls.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* 11. StatisticsCard */
export function StatisticsCard({
  label,
  value,
  delta,
  context,
}: {
  label: string;
  value: string;
  delta?: string;
  context?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 sm:p-4">
      <p className="break-words text-xs font-medium text-[var(--text-secondary)]">{label}</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono-num text-xl font-bold text-[var(--text-primary)] sm:text-2xl">{value}</p>
        {delta && (
          <span className="font-mono-num inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)]">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {delta}
          </span>
        )}
      </div>
      {context && (
        <p className="mt-1.5 break-words text-xs text-[var(--text-muted)]">{context}</p>
      )}
    </div>
  );
}

/* 17. NotificationItem */
export function NotificationItem({
  item,
  onRead,
  onDismiss,
  onNavigate,
}: {
  item: NotificationItemData;
  onRead: (id: string) => void;
  onDismiss: (id: string) => void;
  onNavigate?: () => void;
}) {
  const { language, t } = useApp();
  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors duration-150 ${
        item.read
          ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
          : 'border-[var(--accent-border)] bg-[var(--bg-elevated)]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">
            {item.title[language]}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{item.timestamp}</span>
          {!item.read && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--accent-primary)]">
                {t.notifications.unread}
              </span>
            </>
          )}
        </div>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {item.message[language]}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          {!item.read && (
            <button
              type="button"
              onClick={() => onRead(item.id)}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              {t.controls.markRead}
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
            >
              {t.controls.viewAll}
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label={t.controls.close}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
