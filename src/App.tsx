import { CopyCheck, FilterX, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { InputPanel } from './components/InputPanel';
import { AppFooter, AppHeader } from './components/PageChrome';
import { Pagination } from './components/Pagination';
import { ResultsTable } from './components/ResultsTable';
import { ResultsToolbar } from './components/ResultsToolbar';
import { SummaryPanel } from './components/SummaryPanel';
import { useCopy } from './components/useCopy';
import { EXAMPLES } from './lib/examples';
import { copyText, validIdentifiers } from './lib/presentation';
import {
  hasActiveFilters,
  NO_FILTERS,
  pageAnnouncement,
  paginate,
  scrollBehaviorFor,
} from './lib/resultsView';
import { tokenize } from './lib/tokenize';
import type { BatchOutcome, BatchSummary, CheckResult } from './lib/types';
import { useChecker } from './useChecker';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
const SHORTCUT_LABEL = isMac ? '⌘ ↵' : 'Ctrl ↵';

function announceSummary(s: BatchSummary): string {
  return (
    `Checked ${s.total} ${s.total === 1 ? 'identifier' : 'identifiers'}: ` +
    `${s.valid} valid, ${s.validWithNotes} valid with notes, ${s.needsReview} need review, ` +
    `${s.invalid} invalid, ${s.duplicates} duplicates.`
  );
}

export default function App() {
  const checker = useChecker();
  const { outcome, results, currentPage, filters } = checker;

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  /** Set when the user changes page, so only that (not a new check or filter) moves focus. */
  const pageChangedRef = useRef(false);
  const [announcement, setAnnouncement] = useState('');
  const [emptyNotice, setEmptyNotice] = useState(false);
  const { copiedKey, copy } = useCopy(setAnnouncement);

  const handleCheck = useCallback(() => {
    if (tokenize(checker.text).length === 0) {
      setEmptyNotice(true);
      setAnnouncement('Nothing to check. Paste at least one CIN or LLPIN, one per line.');
      textareaRef.current?.focus();
      return;
    }
    setEmptyNotice(false);
    const o = checker.check();
    setAnnouncement(o.ok ? announceSummary(o.summary) : o.error.message);
  }, [checker]);

  // Ctrl/⌘ + Enter checks from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleCheck();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCheck]);

  // After each successful check, move focus to the results heading (no state change here).
  useEffect(() => {
    if (outcome?.ok) resultsHeadingRef.current?.focus();
  }, [outcome]);

  const handlePageChange = useCallback(
    (requested: number) => {
      const next = paginate(checker.filtered, requested);
      if (next.page === currentPage.page) return;
      pageChangedRef.current = true;
      checker.setPage(next.page);
      setAnnouncement(pageAnnouncement(next, hasActiveFilters(filters)));
    },
    [checker, currentPage.page, filters],
  );

  // After a page change: back to the top of the table, focus on the table so Tab continues
  // from the first row (focus would otherwise stay on the pager below the new rows).
  useEffect(() => {
    if (!pageChangedRef.current) return;
    pageChangedRef.current = false;
    const table = tableRef.current;
    if (!table) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    table.focus({ preventScroll: true });
    table.scrollIntoView({ behavior: scrollBehaviorFor(reduce), block: 'start' });
  }, [currentPage.page]);

  const announceOutcome = (o: BatchOutcome) =>
    setAnnouncement(o.ok ? announceSummary(o.summary) : o.error.message);

  const onCopyResult = useCallback(
    (r: CheckResult, key: string) => copy(copyText(r), key, `Copied the result for line ${r.line}`),
    [copy],
  );

  const valid = results ? validIdentifiers(results) : [];

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
        <section aria-labelledby="hero-title" className="max-w-3xl">
          <p className="text-sm font-medium text-brand">Company &amp; LLP identifiers</p>
          <h1
            id="hero-title"
            className="mt-2.5 font-display text-[2rem] leading-[1.12] font-semibold tracking-tight text-balance sm:text-[2.6rem]"
          >
            Check CINs and LLPINs, and see exactly what each one says.
          </h1>
          <p className="mt-3 flex items-start gap-2 text-sm text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-valid" aria-hidden="true" />
            <span>
              Checks each identifier&rsquo;s format and reads what it encodes. It does not confirm a
              company&rsquo;s current status on the MCA register. Nothing leaves your browser.
            </span>
          </p>
        </section>

        <div className="mt-8">
          <InputPanel
            text={checker.text}
            onTextChange={(t) => {
              checker.setText(t);
              if (emptyNotice) setEmptyNotice(false);
            }}
            entryCount={checker.entryCount}
            examples={EXAMPLES}
            onExample={(ex) => {
              setEmptyNotice(false);
              announceOutcome(checker.loadExample(ex));
            }}
            onCheck={handleCheck}
            onClear={() => {
              checker.clear();
              setEmptyNotice(false);
              textareaRef.current?.focus();
            }}
            stale={checker.stale}
            shortcutLabel={SHORTCUT_LABEL}
            textareaRef={textareaRef}
          />
          {emptyNotice && (
            <p className="mt-3 text-sm text-ink-soft">
              Nothing to check yet. Paste at least one CIN or LLPIN, one per line, or try an
              example.
            </p>
          )}
        </div>

        {outcome && !outcome.ok && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-xl border border-invalid/30 bg-invalid-soft px-4 py-4 sm:px-5"
          >
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-invalid" aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">Too many identifiers</p>
              <p className="mt-0.5 text-sm text-ink-soft">{outcome.error.message}</p>
            </div>
          </div>
        )}

        <div className="mt-12">
          {!outcome && <EmptyState />}

          {outcome?.ok && results && (
            <section aria-labelledby="results-title" className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="results-title"
                    ref={resultsHeadingRef}
                    tabIndex={-1}
                    className="font-display text-2xl font-semibold tracking-tight focus:outline-none"
                  >
                    Results
                  </h2>
                  {checker.stale && (
                    <p className="mt-1 text-sm text-warn">
                      The list has changed since these results. Check again to update them.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={valid.length === 0}
                  onClick={() =>
                    copy(valid.join('\n'), 'all-valid', `Copied ${valid.length} valid identifiers`)
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink-soft hover:bg-paper hover:text-ink disabled:pointer-events-none disabled:opacity-40"
                >
                  <CopyCheck
                    className={`size-4 ${copiedKey === 'all-valid' ? 'text-valid' : ''}`}
                    aria-hidden="true"
                  />
                  {copiedKey === 'all-valid'
                    ? 'Copied'
                    : `Copy valid identifiers (${valid.length})`}
                </button>
              </div>

              <SummaryPanel summary={outcome.summary} />

              <ResultsToolbar
                filters={filters}
                onChange={checker.setFilters}
                summary={outcome.summary}
              />

              {currentPage.total > 0 ? (
                <>
                  <ResultsTable
                    rows={currentPage.items}
                    expanded={checker.expanded}
                    onToggle={checker.toggleRow}
                    copiedKey={copiedKey}
                    onCopy={onCopyResult}
                    containerRef={tableRef}
                    caption={`Results, page ${currentPage.page} of ${currentPage.pageCount}. Rows ${currentPage.from} to ${currentPage.to} of ${currentPage.total}${hasActiveFilters(filters) ? ' matching the filters' : ''}. Expand a row for details.`}
                  />
                  <Pagination page={currentPage} onPageChange={handlePageChange} />
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong px-4 py-12 text-center">
                  <FilterX className="size-6 text-muted" aria-hidden="true" />
                  <p className="text-sm text-ink-soft">No results match these filters.</p>
                  <button
                    type="button"
                    onClick={() => checker.setFilters(NO_FILTERS)}
                    className="h-9 rounded-md px-3 text-sm font-medium text-brand hover:bg-brand-soft"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </main>

      <AppFooter />
    </div>
  );
}
