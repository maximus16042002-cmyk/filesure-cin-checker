import { checkIdentifier } from '../lib/pipeline';
import {
  segmentMeanings,
  STATUS_DESCRIPTION,
  STATUS_LABEL,
  STATUS_ORDER,
} from '../lib/presentation';
import { CinSegments } from './CinSegments';
import { STATUS_STYLE } from './statusStyles';

// The assignment's own example. Its meanings are produced by the engine, not written here.
const EXAMPLE_CIN = 'L17110MH1973PLC019786';
const example = checkIdentifier(EXAMPLE_CIN);
const exampleMeanings =
  example.decoded?.entity === 'company' ? segmentMeanings(example.decoded) : {};

/** Shown before the first check: how to read a CIN, and what each status means. */
export function EmptyState() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section
        aria-labelledby="anatomy-title"
        className="rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(20,26,38,0.04)] sm:p-7"
      >
        <h2 id="anatomy-title" className="text-sm font-semibold text-ink">
          Anatomy of a CIN
        </h2>
        <p className="mt-1 text-sm text-muted">
          21 characters, six parts. Everything shown is read from the number itself.
        </p>
        <div className="mt-6">
          <CinSegments cin={EXAMPLE_CIN} meanings={exampleMeanings} />
        </div>
        <div className="mt-7 flex flex-col gap-2 border-t border-line pt-5 text-sm sm:flex-row sm:items-center sm:gap-4">
          <span className="w-fit rounded-md border border-line-strong bg-paper px-2 py-1 font-mono font-medium tracking-[0.08em]">
            AAA-1234
          </span>
          <span className="text-ink-soft">
            LLPINs identify an LLP only. State, year and type are not encoded in them.
          </span>
        </div>
      </section>

      <section
        aria-labelledby="statuses-title"
        className="rounded-xl border border-line bg-surface p-4 sm:p-7"
      >
        <h2 id="statuses-title" className="text-sm font-semibold text-ink">
          What the results mean
        </h2>
        <ul className="mt-4 space-y-4">
          {STATUS_ORDER.map((status) => {
            const s = STATUS_STYLE[status];
            const Icon = s.icon;
            return (
              <li key={status} className="flex gap-3">
                <span
                  className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${s.soft}`}
                >
                  <Icon className={`size-4 ${s.text}`} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{STATUS_LABEL[status]}</p>
                  <p className="text-sm text-muted">{STATUS_DESCRIPTION[status]}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          A valid format does not mean the company exists or is active. Confirm current status on
          the MCA portal.
        </p>
      </section>
    </div>
  );
}
