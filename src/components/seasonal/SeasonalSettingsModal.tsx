import { AlertCircle, Monitor, Smartphone, Snowflake, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SeasonalDeviceScope, SnowIntensity } from '../../types/loreverse';
import { Modal } from '../ui/Primitives';

export function SeasonalPreferencesControls({ compact = false }: { compact?: boolean }) {
  const {
    seasonalPreferences,
    updateSeasonalPreferences,
    campaignScheduleActive,
    prefersReducedMotion,
    t,
  } = useApp();

  const intensities: { id: SnowIntensity; label: string }[] = [
    { id: 'off', label: t.seasonal.intensityOff },
    { id: 'gentle', label: t.seasonal.intensityGentle },
    { id: 'festive', label: t.seasonal.intensityFestive },
  ];

  const scopes: { id: SeasonalDeviceScope; label: string }[] = [
    { id: 'all', label: t.seasonal.deviceAll },
    { id: 'desktop', label: t.seasonal.deviceDesktop },
    { id: 'mobile', label: t.seasonal.deviceMobile },
  ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {!campaignScheduleActive && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.seasonal.campaignInactiveNotice}</span>
        </div>
      )}

      {prefersReducedMotion && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[var(--winter-gold-border,var(--border-hairline))] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--winter-gold,var(--accent-primary))]" aria-hidden="true" />
          <span>{t.seasonal.reducedMotionNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          role="switch"
          aria-checked={seasonalPreferences.themeEnabled}
          onClick={() =>
            updateSeasonalPreferences({ themeEnabled: !seasonalPreferences.themeEnabled })
          }
          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            seasonalPreferences.themeEnabled
              ? 'border-[var(--winter-gold-border,var(--accent-border))] bg-[var(--winter-pine-soft,var(--accent-soft))] text-[var(--text-primary)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--winter-gold,var(--accent-primary))]" aria-hidden="true" />
            <span>{t.seasonal.themeToggleLabel}</span>
          </span>
          <span
            className={`font-mono-num text-[11px] ${
              seasonalPreferences.themeEnabled
                ? 'text-[var(--status-success)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {seasonalPreferences.themeEnabled ? t.seasonal.statusOn : t.seasonal.statusOff}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={seasonalPreferences.snowEnabled}
          disabled={!seasonalPreferences.themeEnabled}
          onClick={() =>
            updateSeasonalPreferences({ snowEnabled: !seasonalPreferences.snowEnabled })
          }
          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
            seasonalPreferences.snowEnabled && seasonalPreferences.themeEnabled
              ? 'border-[var(--winter-gold-border,var(--accent-border))] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Snowflake className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.seasonal.snowToggleLabel}</span>
          </span>
          <span
            className={`font-mono-num text-[11px] ${
              seasonalPreferences.snowEnabled && seasonalPreferences.themeEnabled
                ? 'text-[var(--status-success)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {seasonalPreferences.snowEnabled ? t.seasonal.statusOn : t.seasonal.statusOff}
          </span>
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
          {t.seasonal.intensityLabel}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {intensities.map((item) => {
            const active = seasonalPreferences.intensity === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!seasonalPreferences.themeEnabled}
                onClick={() =>
                  updateSeasonalPreferences({
                    intensity: item.id,
                    snowEnabled: item.id === 'off' ? false : true,
                  })
                }
                className={`min-h-[40px] rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
          {t.seasonal.deviceScopeLabel}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {scopes.map((scope) => {
            const active = seasonalPreferences.deviceScope === scope.id;
            return (
              <button
                key={scope.id}
                type="button"
                disabled={!seasonalPreferences.themeEnabled}
                onClick={() => updateSeasonalPreferences({ deviceScope: scope.id })}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {scope.id === 'desktop' && <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                {scope.id === 'mobile' && <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{scope.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SeasonalSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useApp();

  return (
    <Modal open={open} onClose={onClose} title={t.seasonal.settingsTitle} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.seasonal.settingsSubtitle}
        </p>
        <SeasonalPreferencesControls />
      </div>
    </Modal>
  );
}
