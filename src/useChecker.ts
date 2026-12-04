/**
 * All page state in one place: the text, the last check, filters, page and expanded rows.
 * Validation is done only by the engine's checkBatch(); this hook just stores its output and
 * derives the visible slice with the pure helpers in lib/resultsView.
 */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { Example } from './lib/examples';
import { checkBatch } from './lib/pipeline';
import { filterResults, NO_FILTERS, paginate, type ResultFilters } from './lib/resultsView';
import { tokenize } from './lib/tokenize';
import type { BatchOutcome } from './lib/types';

export function useChecker() {
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<BatchOutcome | null>(null);
  const [checkedText, setCheckedText] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<ResultFilters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());

  // Live counter. Deferred so typing in a 5,000-line list stays responsive.
  const deferredText = useDeferredValue(text);
  const entryCount = useMemo(() => tokenize(deferredText).length, [deferredText]);

  const results = outcome?.ok ? outcome.results : null;
  const filtered = useMemo(
    () => (results ? filterResults(results, filters) : []),
    [results, filters],
  );
  const currentPage = useMemo(() => paginate(filtered, page), [filtered, page]);

  /** Runs the engine and returns its outcome, so callers can announce it. */
  const run = useCallback((input: string): BatchOutcome => {
    const next = checkBatch(input);
    setOutcome(next);
    setCheckedText(input);
    setFiltersState(NO_FILTERS);
    setPage(1);
    setExpanded(new Set());
    return next;
  }, []);

  const check = useCallback(() => run(text), [run, text]);

  const loadExample = useCallback(
    (example: Example) => {
      const value = example.lines.join('\n');
      setText(value);
      return run(value);
    },
    [run],
  );

  const clear = useCallback(() => {
    setText('');
    setOutcome(null);
    setCheckedText(null);
    setFiltersState(NO_FILTERS);
    setPage(1);
    setExpanded(new Set());
  }, []);

  const setFilters = useCallback((next: ResultFilters) => {
    setFiltersState(next);
    setPage(1);
  }, []);

  const toggleRow = useCallback((line: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });
  }, []);

  return {
    text,
    setText,
    entryCount,
    outcome,
    results,
    stale: outcome !== null && checkedText !== text,
    filters,
    setFilters,
    filtered,
    currentPage,
    setPage,
    expanded,
    toggleRow,
    check,
    loadExample,
    clear,
  };
}
