import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Snowflake, Sparkles } from 'lucide-react';
import { BuildCard, GameCard, NewsCard, StatisticsCard } from '../components/cards/DomainCards';
import { HeroSnowAccent } from '../components/seasonal/SeasonalEffects';
import { Modal } from '../components/ui/Primitives';
import {
  HERO_BANNER_IMAGE,
  HERO_WINTER_IMAGE,
  NEW_YEAR_BANNER_DESKTOP,
  NEW_YEAR_BANNER_MOBILE,
} from '../data/prototypeData';
import { useApp } from '../context/AppContext';
import { NewsItem } from '../types/loreverse';

export function HomePage() {
  const {
    games,
    builds,
    news,
    savedBuildIds,
    toggleSaveBuild,
    openGameDetails,
    openBuildDetails,
    setPage,
    language,
    isSeasonalActive,
    isSnowVisible,
    isMobileViewport,
    prefersReducedMotion,
    t,
  } = useApp();

  const [activeNews, setActiveNews] = useState<NewsItem | null>(null);
  const [bannerFallback, setBannerFallback] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);
  const heroRef = useRef<HTMLElement | null>(null);

  const allowParallax =
    isSeasonalActive && !isMobileViewport && !prefersReducedMotion && isSnowVisible;

  useEffect(() => {
    if (!allowParallax || typeof window === 'undefined') {
      setParallaxY(0);
      return;
    }

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Subtle clamped vertical drift (-16px to +22px)
      const shift = Math.max(-16, Math.min(22, -rect.top * 0.08));
      setParallaxY(shift);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [allowParallax]);

  const featuredBuilds = builds
    .filter((b) => b.status === 'Published' || b.status === 'In Review' || b.status === 'Pending Review')
    .slice(0, 4);
  const featuredGames = games.slice(0, 4);

  return (
    <div className="min-w-0 space-y-7 sm:space-y-10">
      {/* Large Editorial Hero Banner */}
      {isSeasonalActive ? (
        <section
          ref={heroRef}
          className="relative overflow-hidden rounded-2xl border border-[var(--winter-gold-border)] bg-[#0B0B0D] min-h-[300px] sm:min-h-[420px] lg:min-h-[460px] xl:min-h-[500px] flex items-center"
        >
          {/* Panoramic New Year Winter Fantasy Artwork with responsive crop & parallax */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <picture
              className="block h-full w-full"
              style={
                allowParallax
                  ? {
                      transform: `translate3d(0, ${parallaxY}px, 0) scale(1.06)`,
                      transition: 'transform 60ms linear',
                    }
                  : undefined
              }
            >
              {!bannerFallback && (
                <source
                  media="(max-width: 639px)"
                  srcSet={NEW_YEAR_BANNER_MOBILE}
                  type="image/webp"
                />
              )}
              <img
                src={bannerFallback ? HERO_WINTER_IMAGE : NEW_YEAR_BANNER_DESKTOP}
                alt="LOREVERSE New Year winter fantasy citadel and holiday lights"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setBannerFallback(true)}
                className="h-full w-full object-cover object-[78%_center] sm:object-[70%_center] lg:object-right"
              />
            </picture>

            {/* Left-weighted dark gradient scrim for crisp text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/95 via-[#0B0B0D]/78 to-[#0B0B0D]/40 sm:bg-gradient-to-r sm:from-[#0B0B0D]/95 sm:via-[#0B0B0D]/70 sm:to-[#0B0B0D]/15" />

            {/* Subtle warm holiday glow pulse (desktop & motion-safe) */}
            {!isMobileViewport && (
              <div className="lore-banner-glow absolute inset-0 bg-[radial-gradient(ellipse_55%_65%_at_76%_48%,rgba(212,175,55,0.22),transparent_70%)]" />
            )}
          </div>

          <HeroSnowAccent />

          <div className="relative z-10 min-w-0 w-full max-w-2xl p-4 sm:p-9 lg:p-12 xl:p-14">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D4AF37] break-words">
              <Snowflake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.seasonal.heroKicker}</span>
            </p>

            <h1 className="mt-2.5 font-display text-2xl font-bold leading-tight tracking-tight text-[#F5F5F5] break-words sm:mt-3 sm:text-4xl lg:text-[2.75rem]">
              {t.seasonal.heroTitle}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-200 break-words sm:mt-3.5 sm:text-base">
              {t.seasonal.heroSubtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
              <button
                type="button"
                onClick={() => setPage('games')}
                className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-normal sm:px-5 sm:whitespace-nowrap transition-colors duration-150"
              >
                <span>{t.seasonal.heroExploreGames}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>


              <button
                type="button"
                onClick={() => setPage('mongol-ai')}
                className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-black/40 px-4 py-2.5 text-center text-sm font-medium text-zinc-200 backdrop-blur-xs hover:border-[var(--accent-border)] hover:text-white whitespace-normal sm:whitespace-nowrap transition-colors duration-150"
              >
                <Bot className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t.mongolAi.openButton}</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="min-w-0 flex flex-col justify-center p-4 sm:p-8 lg:col-span-7 lg:p-10 xl:p-12">
              <p className="text-xs font-medium tracking-wide text-[var(--accent-primary)] break-words">
                {t.home.heroKicker}
              </p>
              <h1 className="mt-2.5 font-display text-xl font-bold leading-tight tracking-tight text-[var(--text-primary)] break-words sm:mt-3 sm:text-3xl lg:text-4xl xl:text-[2.6rem]">
                {t.home.heroTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] break-words sm:mt-4 sm:text-base">
                {t.home.heroSubtitle}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setPage('mongol-ai')}
                  className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white whitespace-normal sm:px-5 sm:whitespace-nowrap transition-colors duration-150"
                >
                  <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.mongolAi.openButton}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPage('games')}
                  className="inline-flex min-h-[44px] max-w-full items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-normal sm:px-5 sm:whitespace-nowrap transition-colors duration-150"
                >
                  {t.home.browseLibrary}
                </button>
              </div>
            </div>

            <div className="relative min-h-[168px] sm:min-h-[280px] lg:col-span-5 lg:min-h-[360px] xl:min-h-[410px]">
              <img
                src={HERO_BANNER_IMAGE}
                alt="LOREVERSE featured tactical arena backdrop"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent lg:bg-gradient-to-r lg:from-[var(--bg-surface)]/45 lg:via-transparent lg:to-transparent"
              />
            </div>
          </div>
        </section>
      )}

      {/* Platform Metric Strip */}
      <section aria-label="Platform Overview" className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatisticsCard
          label={t.home.platformMetrics.activeGuides}
          value={String(builds.length)}
        />
        <StatisticsCard
          label={t.home.platformMetrics.trackedTitles}
          value={String(games.length)}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatisticsCard
            label={t.home.platformMetrics.supportedLocales}
            value="EN / MN"
          />
        </div>
      </section>

      {/* Seasonal Winter Festival & New Year Event Hub */}

      {/* Featured Genshin Impact Builds: 1 col mobile -> 2 col tablet -> 3 col laptop -> 4 col desktop */}
      {featuredBuilds.length > 0 && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            {t.home.featuredBuildsTitle}
          </h2>
          <button
            type="button"
            onClick={() => setPage('genshin-builds')}
            className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 sm:min-h-0"
          >
            {t.controls.viewAll}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {featuredBuilds.map((build) => (
            <BuildCard
              key={build.id}
              build={build}
              saved={savedBuildIds.includes(build.id)}
              onToggleSave={toggleSaveBuild}
              onSelect={openBuildDetails}
            />
          ))}
        </div>
      </section>
      )}

      {/* Featured Games Library */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            {t.home.trendingGamesTitle}
          </h2>
          <button
            type="button"
            onClick={() => setPage('games')}
            className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 sm:min-h-0"
          >
            {t.controls.viewAll}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {featuredGames.map((game) => (
            <GameCard key={game.id} game={game} onSelect={openGameDetails} />
          ))}
        </div>
      </section>

      {/* Latest News & Updates */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            {t.home.latestNewsTitle}
          </h2>
          <button
            type="button"
            onClick={() => setPage('news')}
            className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 sm:min-h-0"
          >
            {t.controls.viewAll}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {news.map((item) => (
            <NewsCard key={item.id} item={item} onOpen={setActiveNews} />
          ))}
        </div>
      </section>

      <Modal
        open={Boolean(activeNews)}
        onClose={() => setActiveNews(null)}
        title={activeNews ? activeNews.title[language] : ''}
      >
        {activeNews && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>{activeNews.category[language]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{activeNews.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span>{activeNews.author}</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {activeNews.body[language]}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
