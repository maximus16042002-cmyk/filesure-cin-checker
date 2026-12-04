/**
 * Search, filters and pagination over a whole batch. Pure functions, no React.
 * Counts, search and filters always cover the complete batch; only the table is paginated (B4).
 */
import type { CheckResult, IdentifierKind, Status } from './types';

export const PAGE_SIZE = 50;

export interface ResultFilters {
  query: string;
  /** Empty means all statuses. */
  statuses: Status[];
  /** Empty means all kinds. */
  kinds: IdentifierKind[];
  duplicatesOnly: boolean;
}

export const NO_FILTERS: ResultFilters = {
  query: '',
  statuses: [],
  kinds: [],
  duplicatesOnly: false,
};

export const hasActiveFilters = (f: ResultFilters) =>
  f.query.trim() !== '' || f.statuses.length > 0 || f.kinds.length > 0 || f.duplicatesOnly;

/**
 * Case-insensitive match on the identifier (as pasted or normalised, ignoring spaces and
 * hyphens), the decoded state or company type, or an exact line number.
 */
export function matchesQuery(r: CheckResult, query: string): boolean {
  const q = query.trim();
  if (q === '') return true;
  if (/^\d+$/.test(q) && Number(q) === r.line) return true;

  const compact = (s: string) => s.toUpperCase().replace(/[\s-]/g, '');
  const cq = compact(q);
  if (cq && (compact(r.normalized).includes(cq) || compact(r.rawInput).includes(cq))) return true;

  const lower = q.toLowerCase();
  if (r.decoded?.entity === 'company') {
    const { stateName, companyType } = r.decoded;
    if (stateName?.toLowerCase().includes(lower)) return true;
    if (companyType?.toLowerCase().includes(lower)) return true;
  }
  return false;
}

export function filterResults(results: CheckResult[], f: ResultFilters): CheckResult[] {
  return results.filter(
    (r) =>
      (f.statuses.length === 0 || f.statuses.includes(r.status)) &&
      (f.kinds.length === 0 || f.kinds.includes(r.kind)) &&
      (!f.duplicatesOnly || r.duplicateOf !== null) &&
      matchesQuery(r, f.query),
  );
}

export interface Page<T> {
  items: T[];
  /** 1-based, clamped to the available pages. */
  page: number;
  pageCount: number;
  /** 1-based index of the first item on the page (0 when empty). */
  from: number;
  /** 1-based index of the last item on the page (0 when empty). */
  to: number;
  total: number;
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE): Page<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page: current,
    pageCount,
    from: pageItems.length ? start + 1 : 0,
    to: start + pageItems.length,
    total: items.length,
  };
}

/** Adds the value if absent, removes it if present (for multi-select filters). */
export function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const fmtN = (n: number) => n.toLocaleString('en-IN');

/** What screen readers hear after moving to another page of results. */
export function pageAnnouncement(page: Page<unknown>, filtered: boolean): string {
  return (
    `Page ${page.page} of ${page.pageCount}. ` +
    `Showing results ${fmtN(page.from)} to ${fmtN(page.to)} of ${fmtN(page.total)}` +
    `${filtered ? ' matching the filters' : ''}.`
  );
}

/** Scroll instantly when the user asks for reduced motion, smoothly otherwise. */
export function scrollBehaviorFor(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? 'auto' : 'smooth';
}
