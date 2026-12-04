import { CIN_FIELDS, splitCin, type CinFieldKey } from '../lib/cinLayout';

interface CinSegmentsProps {
  cin: string;
  /** What each segment means, e.g. { state: 'Maharashtra' }. Omitted keys show no meaning. */
  meanings?: Partial<Record<CinFieldKey, string>>;
}

/**
 * The signature visual: a CIN as six numbered segments, with a legend below.
 * In R2 the same component will mark the exact segment that is wrong.
 */
export function CinSegments({ cin, meanings = {} }: CinSegmentsProps) {
  const parts = splitCin(cin);

  return (
    <figure>
      <div
        className="flex flex-wrap items-start gap-1 sm:gap-1.5"
        role="img"
        aria-label={`CIN ${cin}, split into six parts`}
      >
        {CIN_FIELDS.map((field, i) => (
          <div key={field.key} className="flex flex-col items-center gap-1.5">
            <span className="rounded-md border border-line-strong bg-paper px-1 py-1 font-mono text-[15px] font-medium tracking-[0.04em] sm:px-2.5 sm:py-1.5 sm:text-2xl">
              {parts[field.key]}
            </span>
            <span className="font-mono text-[11px] text-muted" aria-hidden="true">
              {i + 1}
            </span>
          </div>
        ))}
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        {CIN_FIELDS.map((field, i) => (
          <div key={field.key} className="border-l-2 border-line pl-3">
            <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">
              <span className="font-mono">{i + 1}</span> · {field.label}
            </dt>
            <dd className="mt-0.5 text-sm text-ink">
              <span className="font-mono font-medium">{parts[field.key]}</span>
              {meanings[field.key] && (
                <span className="text-ink-soft"> — {meanings[field.key]}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
