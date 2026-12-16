import { ArrowRight, Calendar, ShoppingBag, Snowflake, Trophy } from 'lucide-react';
import { WINTER_FESTIVAL_IMAGE } from '../../data/prototypeData';
import { useApp } from '../../context/AppContext';
import { formatScheduleDateLabel } from '../../lib/seasonalTheme';
import { GameCard } from '../cards/DomainCards';
import { WinterCrestIcon } from './SeasonalEffects';

export function WinterFestivalSection() {
  const {
    isSeasonalActive,
    seasonalCampaign,
    games,
    openGameDetails,
    setPage,
    language,
    t,
  } = useApp();

  if (!isSeasonalActive) {
    return null;
  }

  const featuredWinterGames = games.filter((g) =>
    seasonalCampaign.featuredGameIds.includes(g.id),
  );

  const formattedStart = seasonalCampaign.autoSchedule
    ? formatScheduleDateLabel(seasonalCampaign.startAt, language)
    : null;
  const formattedEnd = seasonalCampaign.autoSchedule
    ? formatScheduleDateLabel(seasonalCampaign.endAt, language)
    : null;

  const bannerNote = seasonalCampaign.bannerNote[language]?.trim();

  const marketCatLabel =
    seasonalCampaign.marketplaceCategoryHighlight === 'all'
      ? t.marketSystem.allTypes
      : t.marketSystem.categories[seasonalCampaign.marketplaceCategoryHighlight];

  return (
    <section
      id="winter-festival-hub"
      aria-label={t.seasonal.festivalTitle}
      className="scroll-mt-20 space-y-6 rounded-2xl border border-[var(--winter-gold-border)] bg-[var(--bg-surface)] p-4 sm:p-6"
    >
      {/* Winter Festival Event Banner */}
      <div className="overflow-hidden rounded-xl border border-[var(--winter-pine-border)] bg-[var(--bg-elevated)]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-5 sm:p-7 lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--winter-gold)]">
              <WinterCrestIcon className="h-4 w-4 shrink-0" />
              <span>{t.seasonal.festivalKicker}</span>
            </div>

            <h2 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              {seasonalCampaign.eventTitle[language]}
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {seasonalCampaign.eventSubtitle[language]}
            </p>

            {bannerNote && (
              <p className="mt-3 rounded-lg border border-[var(--winter-gold-border)] bg-[var(--winter-gold-soft)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
                {bannerNote}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[var(--winter-gold)]" aria-hidden="true" />
                {formattedEnd ? (
                  <span className="font-mono-num">
                    {formattedStart ? `${formattedStart} — ${formattedEnd}` : `${t.seasonal.scheduleEndsAt}: ${formattedEnd}`}
                  </span>
                ) : (
                  <span>{t.seasonal.scheduleNoEndDate}</span>
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--text-muted)]">{t.seasonal.scheduleManagedByAdmin}</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setPage(
                    seasonalCampaign.marketplaceCategoryHighlight === 'account'
                      ? 'account-marketplace'
                      : 'marketplace',
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.seasonal.marketplaceCta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPage('community')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--winter-gold-border)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--winter-gold)] whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <Trophy className="h-3.5 w-3.5 text-[var(--winter-gold)]" aria-hidden="true" />
                <span>{t.nav.community}</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[200px] lg:col-span-5 lg:min-h-[260px]">
            <img
              src={WINTER_FESTIVAL_IMAGE}
              alt={seasonalCampaign.eventTitle[language]}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent lg:bg-gradient-to-r lg:from-[var(--bg-elevated)]/40 lg:via-transparent lg:to-transparent"
            />
          </div>
        </div>
      </div>

      {/* Featured Winter Games */}
      {featuredWinterGames.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
              <Snowflake className="h-4 w-4 text-[var(--winter-gold)]" aria-hidden="true" />
              <span>{t.seasonal.featuredGamesTitle}</span>
            </h3>
            <button
              type="button"
              onClick={() => setPage('games')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              {t.controls.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredWinterGames.slice(0, 3).map((game) => (
              <GameCard key={game.id} game={game} onSelect={openGameDetails} />
            ))}
          </div>
        </div>
      )}

      {/* Holiday Challenges + Seasonal Marketplace Highlight */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 lg:col-span-8">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--text-primary)]">
            <Trophy className="h-4 w-4 text-[var(--winter-gold)]" aria-hidden="true" />
            <span>{t.seasonal.challengesTitle}</span>
          </h3>

          {seasonalCampaign.challenges.length === 0 ? (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.seasonal.challengesEmpty}
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {seasonalCampaign.challenges.map((ch) => {
                const statusLabel =
                  ch.status === 'open'
                    ? t.seasonal.challengeOpen
                    : ch.status === 'upcoming'
                      ? t.seasonal.challengeUpcoming
                      : t.seasonal.challengeEnded;
                return (
                  <div key={ch.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {ch.title[language]}
                      </p>
                      <span className="text-xs font-medium text-[var(--winter-gold)]">
                        {ch.gameName} · {statusLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {ch.objective[language]}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-3 rounded-xl border border-[var(--winter-pine-border)] bg-[var(--winter-pine-soft)] p-4 lg:col-span-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--winter-gold)]">
              {t.seasonal.marketplaceTitle}
            </p>
            <p className="font-display text-base font-bold text-[var(--text-primary)]">
              {marketCatLabel}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.seasonal.marketplaceDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setPage(
                seasonalCampaign.marketplaceCategoryHighlight === 'account'
                  ? 'account-marketplace'
                  : 'marketplace',
              )
            }
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--winter-gold-border)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--winter-gold)] whitespace-nowrap transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.seasonal.marketplaceCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
