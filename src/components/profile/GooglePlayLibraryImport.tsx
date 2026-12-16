import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  Loader2,
  Search,
  Smartphone,
} from 'lucide-react';
import { translations } from '../../i18n/translations';
import { parseGooglePlayTakeoutFileDetailed } from '../../lib/googlePlayTakeout';
import type {
  GameItem,
  GooglePlayTakeoutApp,
  GooglePlayTakeoutSource,
  Language,
} from '../../types/loreverse';

export interface GooglePlayLibraryImportProps {
  language: Language;
  existingGameIds: string[];
  onImport: (game: GameItem) => Promise<{ ok: boolean; duplicate?: boolean; error?: string }>;
}

function normalizeExistingId(gameId: string): string {
  const trimmed = gameId.trim();
  if (trimmed.toLowerCase().startsWith('google-play:')) {
    return `google-play:${trimmed.slice('google-play:'.length).toLowerCase()}`;
  }
  return trimmed;
}

function toGooglePlayGameId(packageName: string): string {
  return `google-play:${packageName.trim()}`;
}

export function GooglePlayLibraryImport({
  language,
  existingGameIds,
  onImport,
}: GooglePlayLibraryImportProps) {
  const tk = translations[language].userGames.takeout;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [extractedApps, setExtractedApps] = useState<GooglePlayTakeoutApp[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [filterQuery, setFilterQuery] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const [parsePercent, setParsePercent] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<{ current: number; total: number } | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [addedCount, setAddedCount] = useState(0);
  const [filterSummary, setFilterSummary] = useState<{
    nonApp: number;
    incomplete: number;
  } | null>(null);

  const normalizedExistingSet = useMemo(
    () => new Set(existingGameIds.map(normalizeExistingId)),
    [existingGameIds],
  );

  const isAlreadyImported = (packageName: string): boolean =>
    normalizedExistingSet.has(normalizeExistingId(toGooglePlayGameId(packageName)));

  const alreadyImportedCount = useMemo(
    () => extractedApps.filter((app) => isAlreadyImported(app.packageName)).length,
    [extractedApps, normalizedExistingSet],
  );

  const selectableApps = useMemo(
    () => extractedApps.filter((app) => !isAlreadyImported(app.packageName)),
    [extractedApps, normalizedExistingSet],
  );

  const selectedSet = useMemo(() => new Set(selectedPackages), [selectedPackages]);

  const selectedNewApps = useMemo(
    () =>
      extractedApps.filter(
        (app) => selectedSet.has(app.packageName) && !isAlreadyImported(app.packageName),
      ),
    [extractedApps, selectedSet, normalizedExistingSet],
  );

  const filteredApps = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return extractedApps;
    return extractedApps.filter(
      (app) =>
        app.title.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q),
    );
  }, [extractedApps, filterQuery]);

  const allSelectableSelected =
    selectableApps.length > 0 &&
    selectableApps.every((app) => selectedSet.has(app.packageName));

  const sourceLabel = (source: GooglePlayTakeoutSource): string => {
    if (source === 'installs') return tk.sourceInstalls;
    if (source === 'purchases') return tk.sourcePurchases;
    return tk.sourceLibrary;
  };

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    setReadingFile(true);
    setParsePercent(10);
    setErrorMsg('');
    setStatusMsg('');
    setAddedCount(0);
    setFilterSummary(null);

    try {
      const result = await parseGooglePlayTakeoutFileDetailed(file, {
        language,
        onProgress: ({ percent }) => setParsePercent(percent),
      });

      if (result.apps.length === 0) {
        throw new Error(tk.noRecordsFound);
      }

      setExtractedApps(result.apps);
      setSelectedPackages([]);
      setFilterQuery('');
      setFilterSummary(
        result.skippedNonAppCount > 0 || result.skippedIncompleteCount > 0
          ? {
              nonApp: result.skippedNonAppCount,
              incomplete: result.skippedIncompleteCount,
            }
          : null,
      );
      setStatusMsg(
        `${tk.foundNoticePrefix} ${result.apps.length} ${tk.foundNoticeSuffix}`,
      );
    } catch (err) {
      setExtractedApps([]);
      setSelectedPackages([]);
      setFilterSummary(null);
      setErrorMsg(err instanceof Error ? err.message : tk.noRecordsFound);
    } finally {
      setReadingFile(false);
      setParsePercent(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const togglePackageSelection = (packageName: string) => {
    if (isAlreadyImported(packageName)) return;
    setSelectedPackages((prev) =>
      prev.includes(packageName)
        ? prev.filter((pkg) => pkg !== packageName)
        : [...prev, packageName],
    );
  };

  const handleToggleSelectAll = () => {
    if (allSelectableSelected) {
      setSelectedPackages([]);
    } else {
      setSelectedPackages(selectableApps.map((app) => app.packageName));
    }
  };

  const handleImportSelected = async () => {
    if (selectedNewApps.length === 0 || importing) return;

    setImporting(true);
    setErrorMsg('');
    setStatusMsg('');
    setImportProgress({ current: 0, total: selectedNewApps.length });

    let succeeded = 0;
    let duplicates = 0;
    let failed = 0;
    let lastError = '';
    const resolvedPackages = new Set<string>();

    try {
      const releaseYear = new Date().getFullYear();

      for (let idx = 0; idx < selectedNewApps.length; idx += 1) {
        const app = selectedNewApps[idx];
        setImportProgress({ current: idx + 1, total: selectedNewApps.length });

        try {
          const result = await onImport({
            id: toGooglePlayGameId(app.packageName),
            title: app.title,
            genre: { en: 'Google Play', mn: 'Google Play' },
            platforms: ['Android'],
            releaseYear,
            rating: 0,
            activePlayers: '—',
            patchVersion: '—',
            developer: 'Google Play import',
            visualTone: 'crimson',
            summary: {
              en: `Imported from Google Play Takeout (${app.packageName}).`,
              mn: `Google Play Takeout-оос импортолсон (${app.packageName}).`,
            },
            overview: {
              en: 'Personal library entry imported from the user-provided Google Play export.',
              mn: 'Хэрэглэгчийн Google Play экспорт файлаас импортолсон хувийн сангийн бүртгэл.',
            },
            featuredBuildsCount: 0,
            highlights: [],
          });

          if (result.ok) {
            succeeded += 1;
            resolvedPackages.add(app.packageName);
          } else if (result.duplicate) {
            duplicates += 1;
            resolvedPackages.add(app.packageName);
          } else {
            failed += 1;
            if (result.error) lastError = result.error;
          }
        } catch (err) {
          failed += 1;
          if (err instanceof Error && err.message) {
            lastError = err.message;
          }
        }
      }

      setAddedCount(succeeded);
      setExtractedApps((prev) =>
        prev.filter((app) => !resolvedPackages.has(app.packageName)),
      );
      setSelectedPackages((prev) =>
        prev.filter((pkg) => !resolvedPackages.has(pkg)),
      );

      if (failed > 0) {
        if (succeeded > 0) {
          setErrorMsg(
            `${succeeded} ${tk.partialFailurePrefix} ${failed} ${tk.partialFailureSuffix}${
              lastError ? ` (${lastError})` : ''
            }`,
          );
        } else {
          setErrorMsg(lastError || tk.importFailedError);
        }
      } else {
        const duplicatePart =
          duplicates > 0
            ? ` ${tk.skippedDuplicatesPrefix} ${duplicates} ${tk.skippedDuplicatesSuffix}`
            : '';
        setStatusMsg(
          `${tk.importedResultPrefix} ${succeeded} ${tk.importedResultSuffix}${duplicatePart}`,
        );
      }
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  };

  return (
    <section
      aria-label={tk.title}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <Smartphone className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">{tk.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {tk.subtitle}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <a
          href="https://takeout.google.com/settings/takeout"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tk.openTakeoutBtn}</span>
        </a>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={readingFile || importing}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {readingFile ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileArchive className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{readingFile ? tk.readingFile : tk.chooseFileBtn}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,.json,application/zip,application/json"
          aria-label={tk.chooseFileBtn}
          className="hidden"
          onChange={(e) => void handleFileChange(e.target.files?.[0])}
        />
      </div>

      {readingFile && (
        <div className="space-y-1.5" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>{tk.readingFile}</span>
            <span className="font-mono-num">{parsePercent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all duration-150"
              style={{ width: `${Math.max(8, parsePercent)}%` }}
            />
          </div>
        </div>
      )}

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        <p className="font-semibold text-[var(--text-primary)]">{tk.stepsTitle}</p>
        <ol className="mt-1 list-decimal space-y-1 pl-4">
          <li>{tk.step1}</li>
          <li>{tk.step2}</li>
          <li>{tk.step3}</li>
        </ol>
        <p className="mt-2 text-[11px] text-[var(--text-muted)]">{tk.privacyNote}</p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-400"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <p role="status" className="text-xs font-medium text-[var(--accent-primary)]">
          {statusMsg}
        </p>
      )}

      {filterSummary && (
        <p className="text-[11px] text-[var(--text-muted)]">
          {tk.skippedNotesPrefix}{' '}
          {filterSummary.nonApp > 0 ? `${filterSummary.nonApp} ${tk.nonAppSkippedSuffix}` : ''}
          {filterSummary.nonApp > 0 && filterSummary.incomplete > 0 ? ' · ' : ''}
          {filterSummary.incomplete > 0
            ? `${filterSummary.incomplete} ${tk.incompleteSkippedSuffix}`
            : ''}
        </p>
      )}

      {extractedApps.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-secondary)]">
              {tk.foundLabel}{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {extractedApps.length}
              </span>{' '}
              · {tk.alreadyImportedLabel}{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {alreadyImportedCount}
              </span>{' '}
              · {tk.selectedNewLabel}{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {selectedNewApps.length}
              </span>
            </p>

            {selectableApps.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {allSelectableSelected ? tk.deselectAll : tk.selectAll}
              </button>
            )}
          </div>

          {extractedApps.length > 5 && (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={tk.filterPlaceholder}
                aria-label={tk.filterPlaceholder}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
            {filteredApps.map((app) => {
              const imported = isAlreadyImported(app.packageName);
              const checked = selectedSet.has(app.packageName) && !imported;
              return (
                <label
                  key={app.packageName}
                  className={`flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors ${
                    imported
                      ? 'cursor-default opacity-65'
                      : 'cursor-pointer hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePackageSelection(app.packageName)}
                    disabled={imported || importing}
                    className="mt-0.5 shrink-0 accent-[var(--accent-primary)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                      {app.title}
                    </span>
                    <span className="block break-all font-mono-num text-[10px] text-[var(--text-muted)]">
                      {app.packageName}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                    {imported ? (
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                        {tk.importedBadge}
                      </span>
                    ) : (
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                        {sourceLabel(app.source)}
                      </span>
                    )}
                    {app.acquiredAt && (
                      <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                        {new Date(app.acquiredAt).toLocaleDateString(
                          language === 'mn' ? 'mn-MN' : 'en-US',
                        )}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>

          {importProgress && (
            <div className="space-y-1.5" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>{tk.importingProgress}</span>
                <span className="font-mono-num">
                  {importProgress.current} / {importProgress.total}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                  style={{
                    width: `${Math.round(
                      (importProgress.current / Math.max(1, importProgress.total)) * 100,
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleImportSelected()}
            disabled={importing || selectedNewApps.length === 0}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {importing && importProgress
                ? `${tk.importingProgress} (${importProgress.current}/${importProgress.total})`
                : `${tk.importSelectedBtnPrefix} ${selectedNewApps.length} ${tk.importSelectedBtnSuffix}`}
            </span>
          </button>
        </div>
      )}

      {addedCount > 0 && (
        <p role="status" className="flex items-center gap-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {tk.addedBannerPrefix} {addedCount} {tk.addedBannerSuffix}
          </span>
        </p>
      )}
    </section>
  );
}
