import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

/* 12. SearchBar */
interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  onSubmit,
  className = '',
}: SearchBarProps) {
  const { t } = useApp();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={`relative flex items-center ${className}`}
      role="search"
    >
      <Search
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-secondary)]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || t.controls.searchPlaceholder}
        aria-label={placeholder || t.controls.searchPlaceholder}
        className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--accent-primary)] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t.controls.clear}
          className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

/* 13. FilterPanel */
export interface FilterGroup {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

interface FilterPanelProps {
  groups: FilterGroup[];
  onReset?: () => void;
  className?: string;
}

export function FilterPanel({ groups, onReset, className = '' }: FilterPanelProps) {
  const { t } = useApp();
  const hasActive = groups.some((g) => g.value !== 'all');

  return (
    <div
      className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <SlidersHorizontal className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.nav.search}</span>
        </div>
        {hasActive && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
          >
            {t.controls.resetFilters}
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end lg:gap-5">
        {groups.map((group) => (
          <div key={group.id} className="min-w-[160px] flex-1">
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {group.label}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {group.options.map((opt) => {
                const active = group.value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => group.onChange(opt.value)}
                    className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 14. Tabs */
export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, activeId, onChange, className = '' }: TabsProps) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 overflow-x-auto border-b border-[var(--border-hairline)] ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                {item.count}
              </span>
            )}
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-0 h-0.5 bg-[var(--accent-primary)]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/* 15. Modal */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-xl',
}: ModalProps) {
  const { t } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.controls.close}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* 16. Dropdown */
export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  label?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  align?: 'left' | 'right';
  className?: string;
}

export function Dropdown({
  label,
  value,
  options,
  onChange,
  align = 'left',
  className = '',
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 transition-colors duration-150"
      >
        {label && <span className="text-[var(--text-secondary)]">{label}:</span>}
        <span>{selected?.label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute z-40 mt-1.5 min-w-[160px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* 18. EmptyState */
interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  const { t } = useApp();
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
        {title || t.states.emptyTitle}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
        {description || t.states.emptyDesc}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/* 19. LoadingState */
export function LoadingState({ count = 3 }: { count?: number }) {
  const { t } = useApp();
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t.states.loadingTitle}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
          >
            <div className="aspect-[4/3] w-full rounded-lg bg-[var(--bg-elevated)]" />
            <div className="mt-4 h-4 w-2/3 rounded bg-[var(--bg-elevated)]" />
            <div className="mt-2 h-3 w-full rounded bg-[var(--bg-elevated)]" />
            <div className="mt-1.5 h-3 w-4/5 rounded bg-[var(--bg-elevated)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 20. ErrorState */
interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  const { t } = useApp();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] px-6 py-12 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
        {title || t.states.errorTitle}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
        {description || t.states.errorDesc}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          {t.states.retry}
        </button>
      )}
    </div>
  );
}

/* 21. Pagination */
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const { t } = useApp();
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.controls.previous}</span>
      </button>

      <div className="flex items-center gap-1">
        {pages.map((p) => {
          const active = p === currentPage;
          return (
            <button
              key={p}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onPageChange(p)}
              className={`font-mono-num flex h-9 w-9 items-center justify-center rounded-lg text-xs font-medium transition-colors duration-150 ${
                active
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0"
      >
        <span>{t.controls.next}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </nav>
  );
}
