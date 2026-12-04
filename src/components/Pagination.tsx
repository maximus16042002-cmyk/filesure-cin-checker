import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Page } from '../lib/resultsView';

interface PaginationProps {
  page: Page<unknown>;
  onPageChange: (page: number) => void;
}

const fmt = (n: number) => n.toLocaleString('en-IN');

/** Page numbers to show: first, last, and a window around the current page, with gaps. */
function pageWindow(current: number, count: number): (number | 'gap')[] {
  const pages = new Set([1, count, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap');
    out.push(p);
  });
  return out;
}

const btn =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40';

export function Pagination({ page, onPageChange }: PaginationProps) {
  if (page.total === 0) return null;
  return (
    <nav
      aria-label="Results pages"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-sm text-muted tabular-nums">
        Showing <span className="font-medium text-ink">{fmt(page.from)}</span>–
        <span className="font-medium text-ink">{fmt(page.to)}</span> of{' '}
        <span className="font-medium text-ink">{fmt(page.total)}</span>
      </p>
      {page.pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page.page - 1)}
            disabled={page.page === 1}
            className={`${btn} text-ink-soft hover:bg-surface`}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          {pageWindow(page.page, page.pageCount).map((p, i) =>
            p === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === page.page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                className={`${btn} tabular-nums ${
                  p === page.page
                    ? 'border border-line-strong bg-surface text-ink shadow-sm'
                    : 'text-ink-soft hover:bg-surface'
                }`}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPageChange(page.page + 1)}
            disabled={page.page === page.pageCount}
            className={`${btn} text-ink-soft hover:bg-surface`}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
