import React, { useMemo } from 'react';
import { Snowflake } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface FlakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  isStar: boolean;
}

const FLAKES_POOL: FlakeSpec[] = Array.from({ length: 28 }, (_, i) => {
  // Deterministic pseudo-random distribution to avoid hydration jitter and re-renders
  const seed = (i * 37 + 13) % 100;
  const seedB = (i * 53 + 7) % 100;
  return {
    id: i,
    leftPct: (i * 3.57 + (seed % 5)) % 98,
    sizePx: 2.5 + (seed % 4),
    durationSec: 10 + (seedB % 9),
    delaySec: -((i * 1.35) % 14),
    driftPx: (i % 2 === 0 ? 1 : -1) * (12 + (seed % 20)),
    opacity: 0.24 + ((seedB % 35) / 100),
    isStar: i % 7 === 0,
  };
});

export function SnowfallOverlay() {
  const { isSnowVisible, seasonalPreferences, isMobileViewport } = useApp();

  const visibleFlakes = useMemo(() => {
    if (!isSnowVisible) return [];
    const targetCount =
      seasonalPreferences.intensity === 'festive'
        ? isMobileViewport
          ? 14
          : 28
        : isMobileViewport
          ? 8
          : 16;
    return FLAKES_POOL.slice(0, targetCount);
  }, [isSnowVisible, seasonalPreferences.intensity, isMobileViewport]);

  if (!isSnowVisible || visibleFlakes.length === 0) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {visibleFlakes.map((flake) => (
        <span
          key={flake.id}
          className="lore-snowflake"
          style={
            {
              left: `${flake.leftPct}%`,
              width: flake.isStar ? `${flake.sizePx * 2.2}px` : `${flake.sizePx}px`,
              height: flake.isStar ? `${flake.sizePx * 2.2}px` : `${flake.sizePx}px`,
              '--flake-duration': `${flake.durationSec}s`,
              '--flake-delay': `${flake.delaySec}s`,
              '--flake-drift': `${flake.driftPx}px`,
              '--flake-opacity': String(flake.opacity),
            } as React.CSSProperties
          }
        >
          {flake.isStar ? (
            <Snowflake
              className="h-full w-full text-[var(--winter-snow)]"
              strokeWidth={1.6}
            />
          ) : (
            <span className="block h-full w-full rounded-full bg-[var(--winter-snow)] shadow-[0_0_6px_rgba(248,250,252,0.35)]" />
          )}
        </span>
      ))}
    </div>
  );
}

export function HeroSnowAccent() {
  const { isSnowVisible, isMobileViewport } = useApp();
  if (!isSnowVisible) return null;

  const count = isMobileViewport ? 6 : 12;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {FLAKES_POOL.slice(0, count).map((flake) => (
        <span
          key={`hero-${flake.id}`}
          className="lore-snowflake"
          style={
            {
              left: `${(flake.leftPct + 11) % 96}%`,
              width: `${flake.sizePx}px`,
              height: `${flake.sizePx}px`,
              '--flake-duration': `${flake.durationSec - 1}s`,
              '--flake-delay': `${flake.delaySec}s`,
              '--flake-drift': `${flake.driftPx * 0.7}px`,
              '--flake-opacity': String(Math.min(0.65, flake.opacity + 0.12)),
            } as React.CSSProperties
          }
        >
          <span className="block h-full w-full rounded-full bg-[var(--winter-snow)]" />
        </span>
      ))}
    </div>
  );
}

export function WinterCrestIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2L15.2 7.5H13.1L16.5 13H14.1L17.5 18H6.5L9.9 13H7.5L10.9 7.5H8.8L12 2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 18V22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
