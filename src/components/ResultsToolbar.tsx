import { Search, X } from 'lucide-react';
import { KIND_LABEL, STATUS_LABEL, STATUS_ORDER } from '../lib/presentation';
import { hasActiveFilters, NO_FILTERS, toggle, type ResultFilters } from '../lib/resultsView';
import type { BatchSummary, IdentifierKind, Status } from '../lib/types';
import { STATUS_STYLE } from './statusStyles';

interface ResultsToolbarProps {
  filters: ResultFilters;
  onChange: (filters: ResultFilters) => void;
  summary: BatchSummary;
}

const STATUS_COUNT: Record<Status, keyof BatchSummary> = {
  valid: 'valid',
  valid_with_notes: 'validWithNotes',
  needs_review: 'needsReview',
  invalid: 'invalid',
};

const KINDS: IdentifierKind[] = ['cin', 'llpin', 'unknown'];

const chipBase =
  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors';

export function ResultsToolbar({ filters, onChange, summary }: ResultsToolbarProps) {
  const set = (patch: Partial<ResultFilters>) => onChange({ ...filters, ...patch });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="result-search" className="sr-only">
            Search results
          </label>
          <input
            id="result-search"
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Search identifier, state, type or line"
            className="h-10 w-full rounded-md border border-line-strong bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
        </div>

        <div
          role="group"
          aria-label="Filter by type"
          className="inline-flex w-fit rounded-md border border-line bg-paper p-0.5"
        >
          {[null, ...KINDS].map((kind) => {
            const pressed =
              kind === null ? filters.kinds.length === 0 : filters.kinds.includes(kind);
            const count = kind === null ? summary.total : summary[kind];
            return (
              <button
                key={kind ?? 'all'}
                type="button"
                aria-pressed={pressed}
                onClick={() => set({ kinds: kind === null ? [] : toggle(filters.kinds, kind) })}
                className={`h-8 rounded-[5px] px-3 text-xs font-medium transition-colors ${
                  pressed ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {kind === null ? 'All types' : KIND_LABEL[kind]}
                <span className="ml-1.5 text-muted tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filter by status"
      >
        {STATUS_ORDER.map((status) => {
          const pressed = filters.statuses.includes(status);
          const s = STATUS_STYLE[status];
          const count = summary[STATUS_COUNT[status]];
          return (
            <button
              key={status}
              type="button"
              aria-pressed={pressed}
              onClick={() => set({ statuses: toggle(filters.statuses, status) })}
              className={`${chipBase} ${
                pressed
                  ? `${s.soft} ${s.text} ${s.border}`
                  : 'border-line-strong bg-surface text-ink-soft hover:bg-paper'
              }`}
            >
              <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
              {STATUS_LABEL[status]}
              <span className="tabular-nums opacity-70">{count}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={filters.duplicatesOnly}
          onClick={() => set({ duplicatesOnly: !filters.duplicatesOnly })}
          className={`${chipBase} ${
            filters.duplicatesOnly
              ? 'border-brand/30 bg-brand-soft text-brand'
              : 'border-line-strong bg-surface text-ink-soft hover:bg-paper'
          }`}
        >
          Duplicates
          <span className="tabular-nums opacity-70">{summary.duplicates}</span>
        </button>
        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange(NO_FILTERS)}
            className="ml-1 inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-brand hover:bg-brand-soft"
          >
            <X className="size-3.5" aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
