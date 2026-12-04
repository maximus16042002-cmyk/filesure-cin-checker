import { describe, expect, it } from 'vitest';
import { checkBatch } from './pipeline';
import {
  filterResults,
  hasActiveFilters,
  matchesQuery,
  NO_FILTERS,
  PAGE_SIZE,
  paginate,
  toggle,
  pageAnnouncement,
  scrollBehaviorFor,
} from './resultsView';

const NOW = new Date('2026-12-04T06:30:00Z');
const batch = (lines: string[]) => {
  const b = checkBatch(lines.join('\n'), { now: NOW });
  if (!b.ok) throw new Error(b.error.message);
  return b.results;
};

const RESULTS = batch([
  'L17110MH1973PLC019786', // 1 valid CIN, Maharashtra
  'AAA-1234', // 2 valid LLPIN
  'L01631KA2010PTC096843', // 3 valid_with_notes
  'U72900TN2019PTC010035', // 4 needs_review
  'X32A02KA19Y5PLC02080O', // 5 invalid CIN
  'hello', // 6 invalid unknown
  'l17110mh1973plc019786', // 7 duplicate of 1
]);
const lines = (rs: { line: number }[]) => rs.map((r) => r.line);

describe('matchesQuery', () => {
  const r1 = RESULTS[0];
  it.each(['', '  ', 'L17110', 'l17110', 'MH1973', 'L17110 MH1973', 'maharashtra', 'public', '1'])(
    'matches %j',
    (q) => expect(matchesQuery(r1, q)).toBe(true),
  );

  it.each(['KA', 'karnataka', 'private', '2'])('does not match %j', (q) =>
    expect(matchesQuery(r1, q)).toBe(false),
  );

  it('matches an LLPIN with or without its hyphen', () => {
    expect(matchesQuery(RESULTS[1], 'AAA1234')).toBe(true);
    expect(matchesQuery(RESULTS[1], 'aaa-12')).toBe(true);
  });
});

describe('filterResults', () => {
  it('returns everything with no filters', () => {
    expect(filterResults(RESULTS, NO_FILTERS)).toHaveLength(7);
  });

  it('filters by one or more statuses', () => {
    expect(lines(filterResults(RESULTS, { ...NO_FILTERS, statuses: ['invalid'] }))).toEqual([5, 6]);
    expect(
      lines(
        filterResults(RESULTS, { ...NO_FILTERS, statuses: ['needs_review', 'valid_with_notes'] }),
      ),
    ).toEqual([3, 4]);
  });

  it('filters by kind', () => {
    expect(lines(filterResults(RESULTS, { ...NO_FILTERS, kinds: ['llpin'] }))).toEqual([2]);
    expect(lines(filterResults(RESULTS, { ...NO_FILTERS, kinds: ['unknown'] }))).toEqual([6]);
  });

  it('filters duplicates only', () => {
    expect(lines(filterResults(RESULTS, { ...NO_FILTERS, duplicatesOnly: true }))).toEqual([7]);
  });

  it('combines search, status and kind', () => {
    const f = {
      ...NO_FILTERS,
      query: 'L17110',
      statuses: ['valid' as const],
      kinds: ['cin' as const],
    };
    expect(lines(filterResults(RESULTS, f))).toEqual([1, 7]);
    expect(lines(filterResults(RESULTS, { ...f, statuses: ['invalid'] }))).toEqual([]);
  });

  it('knows when filters are active', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...NO_FILTERS, query: ' x ' })).toBe(true);
    expect(hasActiveFilters({ ...NO_FILTERS, duplicatesOnly: true })).toBe(true);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 501 }, (_, i) => i + 1);

  it('uses 50 per page (B4)', () => {
    expect(PAGE_SIZE).toBe(50);
    const p = paginate(items, 1);
    expect(p).toMatchObject({ page: 1, pageCount: 11, from: 1, to: 50, total: 501 });
    expect(p.items).toHaveLength(50);
  });

  it('returns the last partial page', () => {
    expect(paginate(items, 11)).toMatchObject({ page: 11, from: 501, to: 501, items: [501] });
  });

  it('clamps out-of-range pages', () => {
    expect(paginate(items, 99).page).toBe(11);
    expect(paginate(items, 0).page).toBe(1);
    expect(paginate(items, Number.NaN).page).toBe(1);
  });

  it('handles an empty list', () => {
    expect(paginate([], 1)).toMatchObject({ page: 1, pageCount: 1, from: 0, to: 0, total: 0 });
  });

  it('paginates 500 checked entries into 10 pages, counts covering all 500 (T30)', () => {
    const pool = [
      'L17110MH1973PLC019786',
      'AAA-1234',
      'X32A02KA19Y5PLC02080O',
      'U72900TN2019PTC010035',
    ];
    const big = batch(Array.from({ length: 500 }, (_, i) => pool[i % 4]));
    expect(paginate(big, 1).pageCount).toBe(10);
    const invalid = filterResults(big, { ...NO_FILTERS, statuses: ['invalid'] });
    expect(invalid).toHaveLength(125);
    expect(paginate(invalid, 3)).toMatchObject({ page: 3, from: 101, to: 125 });
  });
});

describe('toggle', () => {
  it('adds and removes', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('page changes', () => {
  const items = Array.from({ length: 500 }, (_, i) => i);

  it('announces the page and the range of results', () => {
    expect(pageAnnouncement(paginate(items, 2), false)).toBe(
      'Page 2 of 10. Showing results 51 to 100 of 500.',
    );
    expect(pageAnnouncement(paginate(items, 10), true)).toBe(
      'Page 10 of 10. Showing results 451 to 500 of 500 matching the filters.',
    );
  });

  it('formats large totals in Indian style', () => {
    const many = Array.from({ length: 5000 }, (_, i) => i);
    expect(pageAnnouncement(paginate(many, 100), false)).toBe(
      'Page 100 of 100. Showing results 4,951 to 5,000 of 5,000.',
    );
  });

  it('respects reduced motion when scrolling back to the table', () => {
    expect(scrollBehaviorFor(true)).toBe('auto');
    expect(scrollBehaviorFor(false)).toBe('smooth');
  });
});
