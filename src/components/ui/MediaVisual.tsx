import { useEffect, useState } from 'react';
import { Flame, Droplets, Zap, Leaf, Snowflake, Wind, Mountain, Shield, Compass } from 'lucide-react';
import { GenshinElement } from '../../types/loreverse';

interface MediaVisualProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  aspectClass?: string;
  element?: GenshinElement;
  tone?: 'crimson' | 'slate' | 'amber' | 'emerald';
  objectPosition?: 'center' | 'top';
  className?: string;
}

const ELEMENT_ICON: Record<GenshinElement, typeof Flame> = {
  Pyro: Flame,
  Hydro: Droplets,
  Electro: Zap,
  Dendro: Leaf,
  Cryo: Snowflake,
  Anemo: Wind,
  Geo: Mountain,
};

const TONE_ACCENT: Record<string, string> = {
  crimson: '#DC2626',
  Pyro: '#DC2626',
  Hydro: '#2563EB',
  Electro: '#9333EA',
  Dendro: '#16A34A',
  Cryo: '#0891B2',
  Anemo: '#0D9488',
  Geo: '#CA8A04',
  slate: '#52525B',
  amber: '#D97706',
  emerald: '#16A34A',
};

export function ElementIcon({ element, className = 'w-4 h-4' }: { element: GenshinElement; className?: string }) {
  const Icon = ELEMENT_ICON[element] || Shield;
  return <Icon className={className} aria-hidden="true" />;
}

export function MediaVisual({
  src,
  alt,
  title,
  subtitle,
  aspectClass = 'aspect-[4/3]',
  element,
  tone = 'crimson',
  objectPosition = 'center',
  className = '',
}: MediaVisualProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const accentHex = TONE_ACCENT[element || tone] || '#DC2626';
  const FallbackIcon = element ? ELEMENT_ICON[element] : Compass;

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[var(--bg-elevated)] ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${
            objectPosition === 'top' ? 'object-top' : 'object-center'
          } transition-transform duration-200 ease-out group-hover:scale-[1.03]`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[var(--bg-elevated)] ${aspectClass} ${className} flex flex-col justify-between p-4`}
      style={{
        backgroundImage: `radial-gradient(circle at 82% 18%, ${accentHex}24 0%, transparent 56%), linear-gradient(135deg, var(--bg-elevated) 0%, var(--bg-surface) 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 320 240"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="255" cy="52" r="78" stroke={accentHex} strokeWidth="1" />
        <circle cx="255" cy="52" r="46" stroke={accentHex} strokeWidth="0.75" strokeDasharray="4 4" />
        <path d="M0 196 H320" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
        <path d="M24 0 V240" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          style={{ color: accentHex }}
        >
          <FallbackIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        {subtitle && (
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
            {subtitle}
          </span>
        )}
      </div>

      <div className="relative z-10">
        <p className="font-display text-sm font-semibold tracking-tight text-[var(--text-primary)] line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
}
