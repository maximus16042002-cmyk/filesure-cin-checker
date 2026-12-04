import { STATUS_LABEL } from '../lib/presentation';
import type { BatchSummary } from '../lib/types';
import { STATUS_STYLE } from './statusStyles';

const fmt = (n: number) => n.toLocaleString('en-IN');

interface Stat {
  label: string;
  value: number;
  dot?: string;
  emphasis?: boolean;
}

/** Counts for the whole batch, never just the visible page. */
export function SummaryPanel({ summary }: { summary: BatchSummary }) {
  const stats: Stat[] = [
    { label: 'Total', value: summary.total, emphasis: true },
    { label: STATUS_LABEL.valid, value: summary.valid, dot: STATUS_STYLE.valid.dot },
    {
      label: STATUS_LABEL.valid_with_notes,
      value: summary.validWithNotes,
      dot: STATUS_STYLE.valid_with_notes.dot,
    },
    {
      label: STATUS_LABEL.needs_review,
      value: summary.needsReview,
      dot: STATUS_STYLE.needs_review.dot,
    },
    { label: STATUS_LABEL.invalid, value: summary.invalid, dot: STATUS_STYLE.invalid.dot },
    { label: 'Duplicates', value: summary.duplicates },
  ];

  const kinds = [
    [summary.cin, 'CIN', 'CINs'],
    [summary.llpin, 'LLPIN', 'LLPINs'],
    [summary.unknown, 'unrecognised', 'unrecognised'],
  ] as const;

  return (
    <div>
      <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div
            key={s.label}
            className="-mt-px -ml-px border-t border-l border-line px-4 py-3.5 sm:px-5 sm:py-4"
          >
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
              {s.dot && <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />}
              {s.label}
            </dt>
            <dd
              className={`mt-1 font-display text-3xl leading-none tracking-tight tabular-nums ${
                s.emphasis
                  ? 'font-semibold text-ink'
                  : s.value === 0
                    ? 'text-line-strong'
                    : 'text-ink'
              }`}
            >
              {fmt(s.value)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-sm text-muted">
        {kinds.map(([n, one, many]) => `${fmt(n)} ${n === 1 ? one : many}`).join(' · ')}
        <span className="text-line-strong"> · </span>
        Counts cover the whole batch.
      </p>
    </div>
  );
}
