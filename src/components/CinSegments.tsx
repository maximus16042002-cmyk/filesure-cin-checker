import { CIN_FIELDS, CIN_LENGTH, type CinFieldKey } from '../lib/cinLayout';
import { describePositions } from '../lib/presentation';
import { toCodePoints } from '../lib/positions';

/** Labels under the chips in compact mode, where there is no legend. */
const SHORT_LABEL: Record<CinFieldKey, string> = {
  listing: 'Listing',
  industry: 'Industry',
  state: 'State',
  year: 'Year',
  class: 'Class',
  registration: 'Reg. no.',
};

interface CinSegmentsProps {
  /** A 21-character value (by code point). Anything else renders nothing. */
  cin: string;
  /** What each segment means, e.g. { state: 'Maharashtra' }. Omitted keys show no meaning. */
  meanings?: Partial<Record<CinFieldKey, string>>;
  /** 1-based positions of characters that are wrong; their segments are marked. */
  errorPositions?: number[];
  /** Positions of a well-formed code that is not recognised (Needs review): tinted neutrally. */
  reviewPositions?: number[];
  /** Smaller chips with short labels and no legend, for use inside a result row. */
  compact?: boolean;
}

/**
 * The signature visual: a CIN as six numbered segments, with a legend below.
 * Wrong characters are marked in place, so the user sees exactly where the problem is.
 */
export function CinSegments({
  cin,
  meanings = {},
  errorPositions = [],
  reviewPositions = [],
  compact = false,
}: CinSegmentsProps) {
  const chars = toCodePoints(cin);
  if (chars.length !== CIN_LENGTH) return null;

  const errors = new Set(errorPositions);
  const segments = CIN_FIELDS.map((field) => {
    const positions = Array.from(
      { length: field.end - field.start + 1 },
      (_, i) => field.start + i,
    );
    const bad = positions.filter((p) => errors.has(p));
    const review = positions.some((p) => reviewPositions.includes(p));
    return { field, positions, bad, review };
  });

  const chip = compact
    ? 'px-1.5 py-1 text-base sm:px-2 sm:text-lg'
    : 'px-1 py-1 text-[15px] sm:px-2.5 sm:py-1.5 sm:text-2xl';

  return (
    <figure>
      <div className="flex flex-wrap items-start gap-1 sm:gap-1.5" aria-hidden="true">
        {segments.map(({ field, positions, bad, review }, i) => (
          <div key={field.key} className="flex flex-col items-center gap-1.5">
            <span
              className={`rounded-md border font-mono font-medium tracking-[0.04em] ${chip} ${
                bad.length
                  ? 'border-invalid/50 bg-invalid-soft'
                  : review
                    ? 'border-review/50 bg-review-soft'
                    : 'border-line-strong bg-paper'
              }`}
            >
              {positions.map((p) => (
                <span
                  key={p}
                  className={
                    errors.has(p) ? 'text-invalid underline decoration-2 underline-offset-4' : ''
                  }
                >
                  {chars[p - 1]}
                </span>
              ))}
            </span>
            <span
              className={`text-[11px] ${compact ? 'tracking-wide uppercase' : 'font-mono'} ${
                bad.length ? 'text-invalid' : 'text-muted'
              }`}
            >
              {compact ? SHORT_LABEL[field.key] : i + 1}
            </span>
          </div>
        ))}
      </div>

      {compact ? (
        <p className="sr-only">
          {segments
            .map(
              ({ field, positions, bad }) =>
                `${field.label}: ${positions.map((p) => chars[p - 1]).join('')}${
                  bad.length ? `, wrong at ${describePositions(bad)}` : ''
                }`,
            )
            .join('. ')}
        </p>
      ) : (
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {segments.map(({ field, positions, bad }, i) => (
            <div
              key={field.key}
              className={`border-l-2 pl-3 ${bad.length ? 'border-invalid/60' : 'border-line'}`}
            >
              <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">
                <span className="font-mono">{i + 1}</span> · {field.label}
                <span className="sr-only">, {describePositions(positions)}</span>
              </dt>
              <dd className="mt-0.5 text-sm text-ink">
                <span className="font-mono font-medium">
                  {positions.map((p) => chars[p - 1]).join('')}
                </span>
                {bad.length > 0 ? (
                  <span className="text-invalid"> — wrong at {describePositions(bad)}</span>
                ) : (
                  meanings[field.key] && (
                    <span className="text-ink-soft"> — {meanings[field.key]}</span>
                  )
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </figure>
  );
}
