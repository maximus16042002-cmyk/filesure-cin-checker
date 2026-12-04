import { ArrowRight, Eraser } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type RefObject } from 'react';
import type { Example } from '../lib/examples';
import {
  gutterLines,
  gutterText,
  gutterWidthRem,
  PLACEHOLDER,
  textareaHeightRem,
  VISIBLE_LINES,
} from '../lib/inputLayout';
import { MAX_ENTRIES } from '../lib/messages';

interface InputPanelProps {
  text: string;
  onTextChange: (text: string) => void;
  /** Non-empty lines in the current text (live). */
  entryCount: number;
  examples: Example[];
  onExample: (example: Example) => void;
  onCheck: () => void;
  onClear: () => void;
  /** True when results are shown for a different version of the text. */
  stale: boolean;
  shortcutLabel: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

const fmt = (n: number) => n.toLocaleString('en-IN');

/** Initial box heights, read by the h-(--input-h-*) classes below. */
const HEIGHT_VARS = {
  '--input-h-mobile': `${textareaHeightRem(VISIBLE_LINES.mobile)}rem`,
  '--input-h-desktop': `${textareaHeightRem(VISIBLE_LINES.desktop)}rem`,
} as CSSProperties;

export function InputPanel({
  text,
  onTextChange,
  entryCount,
  examples,
  onExample,
  onCheck,
  onClear,
  stale,
  shortcutLabel,
  textareaRef,
}: InputPanelProps) {
  const over = entryCount > MAX_ENTRIES;
  const empty = entryCount === 0;

  // Line-number gutter. Lines never wrap (wrap=off), so each physical line is one visual row
  // and the gutter only has to follow the textarea's vertical scroll.
  const gutterRef = useRef<HTMLDivElement>(null);
  // While the box is empty, the gutter numbers the placeholder's example lines.
  const { count: lineCount, isPlaceholder } = gutterLines(text);
  const numbers = useMemo(() => gutterText(lineCount), [lineCount]);
  const gutterRem = gutterWidthRem(lineCount);
  const syncGutter = useCallback(() => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, [textareaRef]);
  // Text replaced from outside (an example, Clear) can move the scroll without a scroll event.
  useEffect(syncGutter, [text, syncGutter]);
  // So can resizing the box (the browser clamps its scroll position silently).
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncGutter);
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [textareaRef, syncGutter]);

  return (
    <section
      aria-labelledby="input-title"
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(20,26,38,0.04)]"
    >
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 id="input-title" className="text-sm font-semibold text-ink">
            <label htmlFor="identifiers">Identifiers</label>
          </h2>
          <p id="identifiers-hint" className="text-xs text-muted">
            One per line · up to {fmt(MAX_ENTRIES)} · spaces and lowercase are fine
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Examples">
          <span className="mr-1 text-xs text-muted">Try</span>
          {examples.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => onExample(ex)}
              className="inline-flex h-8 items-center rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
            >
              {ex.label}
              <span className="sr-only">example: {ex.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        {/* Physical line numbers, blank lines included: the numbers results refer to.
            Positioned over the textarea's left padding, so it is always exactly as tall as the
            textarea (including after the user resizes it) and scrolls with it. */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 overflow-hidden border-r border-line bg-paper/60 py-3.5 pr-2.5 text-right font-mono text-xs leading-7 text-muted tabular-nums select-none"
          style={{ width: `${gutterRem}rem` }}
        >
          {/* Extra bottom space covers the textarea's horizontal scrollbar at full scroll. */}
          {/* Placeholder numbers take the placeholder's colour, so they read as an example too. */}
          <div className={`pb-5 whitespace-pre ${isPlaceholder ? 'text-line-strong' : ''}`}>
            {numbers}
          </div>
        </div>
        <textarea
          id="identifiers"
          ref={textareaRef}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onScroll={syncGutter}
          aria-describedby="identifiers-hint entry-count"
          aria-invalid={over || undefined}
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          rows={VISIBLE_LINES.desktop}
          style={{ ...HEIGHT_VARS, paddingLeft: `${gutterRem + 0.875}rem` }}
          placeholder={PLACEHOLDER}
          className="block h-(--input-h-mobile) min-h-[8.75rem] w-full resize-y overflow-auto bg-surface py-3.5 pr-3 font-mono text-[15px] leading-7 tracking-[0.02em] whitespace-pre text-ink placeholder:text-line-strong focus:outline-none focus-visible:bg-[#fffefb] focus-visible:outline-none sm:h-(--input-h-desktop) sm:pr-4"
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-line bg-paper/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p id="entry-count" className="text-sm" aria-live="polite">
          {over ? (
            <span className="font-medium text-invalid">
              {fmt(entryCount)} identifiers: {fmt(entryCount - MAX_ENTRIES)} over the{' '}
              {fmt(MAX_ENTRIES)} limit
            </span>
          ) : (
            <span className="text-ink-soft">
              <span className="font-medium text-ink tabular-nums">{fmt(entryCount)}</span>{' '}
              {entryCount === 1 ? 'identifier' : 'identifiers'}
              {stale && <span className="text-warn"> · changed since last check</span>}
            </span>
          )}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            disabled={text === ''}
            className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-ink-soft hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            <Eraser className="size-4" aria-hidden="true" />
            Clear
          </button>
          <button
            type="button"
            onClick={onCheck}
            aria-disabled={empty || undefined}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#182e57] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:flex-none"
          >
            Check identifiers
            <ArrowRight className="size-4" aria-hidden="true" />
            <kbd className="ml-1 hidden rounded border border-white/25 px-1.5 py-px font-sans text-[11px] font-normal text-white/80 sm:inline">
              {shortcutLabel}
            </kbd>
          </button>
        </div>
      </div>
    </section>
  );
}
