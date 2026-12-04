import { ChevronRight, Layers } from 'lucide-react';
import type { MouseEvent, Ref } from 'react';
import { KIND_LABEL, rowNote, STATUS_LABEL, summaryLine, type RowNote } from '../lib/presentation';
import type { CheckResult } from '../lib/types';
import { CopyIcon } from './CopyIcon';
import { ResultDetail } from './ResultDetail';
import { StatusBadge } from './StatusBadge';
import { SEVERITY_STYLE, STATUS_STYLE } from './statusStyles';

interface ResultsTableProps {
  rows: CheckResult[];
  expanded: ReadonlySet<number>;
  onToggle: (line: number) => void;
  copiedKey: string | null;
  onCopy: (result: CheckResult, key: string) => void;
  caption: string;
  /** Receives focus after a page change (programmatic only: tabIndex -1). */
  containerRef?: Ref<HTMLDivElement>;
}

const COLUMNS = 6;

function DuplicateTag({ of }: { of: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-brand">
      <Layers className="size-3" aria-hidden="true" />
      Duplicate of line {of}
    </span>
  );
}

/** Why a Needs review / Valid with notes row has that status, shown without expanding. */
function RowNoteLine({ note, className = '' }: { note: RowNote; className?: string }) {
  const { icon: Icon, text } = SEVERITY_STYLE[note.severity];
  return (
    <p className={`flex items-start gap-1.5 text-xs leading-relaxed ${text} ${className}`}>
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span className="line-clamp-2">{note.text}</span>
    </p>
  );
}

function ResultRow({
  result,
  open,
  onToggle,
  copiedKey,
  onCopy,
}: {
  result: CheckResult;
  open: boolean;
  onToggle: (line: number) => void;
  copiedKey: string | null;
  onCopy: (result: CheckResult, key: string) => void;
}) {
  const detailId = `detail-${result.line}`;
  const rowKey = `row-${result.line}`;
  const detailKey = `detail-${result.line}`;
  const summary = summaryLine(result);
  const note = rowNote(result);
  const invalid = result.status === 'invalid';

  // Clicking anywhere on the row toggles it, except on its own buttons.
  const onRowClick = (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    onToggle(result.line);
  };

  return (
    <>
      <tr
        onClick={onRowClick}
        className={`group cursor-pointer border-t border-line align-top transition-colors ${
          open ? 'bg-paper/70' : 'hover:bg-paper/50'
        }`}
      >
        <td className="hidden w-14 py-3.5 pr-2 pl-5 font-mono text-xs text-muted tabular-nums sm:table-cell">
          {result.line}
        </td>
        <td className="py-3 pr-3 pl-3 sm:pl-2">
          <button
            type="button"
            onClick={() => onToggle(result.line)}
            aria-expanded={open}
            aria-controls={detailId}
            className="-mx-1 flex max-w-full items-start gap-1.5 rounded px-1 text-left"
          >
            <ChevronRight
              className={`mt-1 size-4 shrink-0 text-muted transition-transform ${
                open ? 'rotate-90 text-ink' : ''
              }`}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="sr-only">Line {result.line}: </span>
              <span
                className={`font-mono text-[15px] font-medium tracking-[0.03em] break-all ${
                  invalid ? 'text-ink-soft' : 'text-ink'
                }`}
              >
                {result.normalized}
              </span>
              <span className="sr-only">
                , {KIND_LABEL[result.kind]}, {STATUS_LABEL[result.status]}
                {result.duplicateOf !== null && `, duplicate of line ${result.duplicateOf}`}
              </span>
            </span>
          </button>

          {/* Compact layout below the md breakpoint: status, type and summary under the id. */}
          <div
            className="mt-1.5 ml-6 flex flex-wrap items-center gap-1.5 sm:hidden"
            aria-hidden="true"
          >
            <StatusBadge status={result.status} />
            <span className="text-xs text-muted">
              {KIND_LABEL[result.kind]} · line {result.line}
            </span>
          </div>
          <p
            className={`mt-1 ml-6 text-xs leading-relaxed lg:hidden ${
              invalid ? STATUS_STYLE.invalid.text : 'text-ink-soft'
            }`}
          >
            {summary}
          </p>
          {note && <RowNoteLine note={note} className="mt-1 ml-6 lg:hidden" />}
          {result.duplicateOf !== null && (
            <div className="mt-1.5 ml-6" aria-hidden="true">
              <DuplicateTag of={result.duplicateOf} />
            </div>
          )}
        </td>
        <td className="hidden py-3.5 pr-3 text-xs text-ink-soft md:table-cell">
          {KIND_LABEL[result.kind]}
        </td>
        <td className="hidden py-3 pr-3 sm:table-cell">
          <StatusBadge status={result.status} />
        </td>
        <td
          className={`hidden py-3.5 pr-3 text-sm lg:table-cell ${
            invalid ? STATUS_STYLE.invalid.text : 'text-ink-soft'
          }`}
        >
          <span className="line-clamp-2">{summary}</span>
          {note && <RowNoteLine note={note} className="mt-1" />}
        </td>
        <td className="w-12 py-2 pr-3 text-right sm:pr-4">
          <button
            type="button"
            onClick={() => onCopy(result, rowKey)}
            aria-label={`Copy result for line ${result.line}`}
            className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
          >
            <CopyIcon copied={copiedKey === rowKey} />
          </button>
        </td>
      </tr>
      {open && (
        <tr id={detailId} className="bg-paper/70">
          <td colSpan={COLUMNS} className="border-t border-dashed border-line p-0">
            <ResultDetail
              result={result}
              copied={copiedKey === detailKey}
              onCopy={() => onCopy(result, detailKey)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

export function ResultsTable({
  rows,
  expanded,
  onToggle,
  copiedKey,
  onCopy,
  caption,
  containerRef,
}: ResultsTableProps) {
  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="scroll-mt-4 overflow-hidden rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand/40 border border-line bg-surface shadow-[0_1px_2px_rgba(20,26,38,0.04)]"
    >
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-paper/60 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
          <tr>
            <th scope="col" className="hidden w-14 py-2.5 pr-2 pl-5 font-semibold sm:table-cell">
              Line
            </th>
            <th scope="col" className="py-2.5 pr-3 pl-3 font-semibold sm:pl-2">
              <span className="pl-5.5">Identifier</span>
            </th>
            <th scope="col" className="hidden w-24 py-2.5 pr-3 font-semibold md:table-cell">
              Type
            </th>
            <th scope="col" className="hidden w-40 py-2.5 pr-3 font-semibold sm:table-cell">
              Status
            </th>
            <th scope="col" className="hidden w-[38%] py-2.5 pr-3 font-semibold lg:table-cell">
              What it says
            </th>
            <th scope="col" className="w-12 py-2.5 pr-3 sm:w-16 sm:pr-4">
              <span className="sr-only">Copy</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <ResultRow
              key={r.line}
              result={r}
              open={expanded.has(r.line)}
              onToggle={onToggle}
              copiedKey={copiedKey}
              onCopy={onCopy}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
