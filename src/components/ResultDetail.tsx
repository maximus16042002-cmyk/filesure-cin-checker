import type { ReactNode } from 'react';
import {
  describePositions,
  displayFields,
  segmentMeanings,
  SEVERITY_LABEL,
} from '../lib/presentation';
import type { CheckResult, Issue, Severity } from '../lib/types';
import { CinSegments } from './CinSegments';
import { CopyIcon } from './CopyIcon';
import { RawText } from './RawText';
import { SEVERITY_STYLE } from './statusStyles';

interface ResultDetailProps {
  result: CheckResult;
  onCopy: () => void;
  copied: boolean;
}

const SEVERITY_ORDER: Severity[] = ['error', 'review', 'warning', 'info'];

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h4 className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{children}</h4>
  );
}

function IssueItem({ issue, kind }: { issue: Issue; kind: CheckResult['kind'] }) {
  const s = SEVERITY_STYLE[issue.severity];
  const Icon = s.icon;
  const unit = kind === 'cin' ? 'CIN' : kind === 'llpin' ? 'LLPIN' : 'entry';
  const raw = issue.rawPositions ?? [];
  const samePlaces =
    raw.length === issue.positions?.length && raw.every((p, i) => p === issue.positions?.[i]);
  return (
    <li className="flex gap-2.5 py-2">
      <Icon className={`mt-0.5 size-4 shrink-0 ${s.text}`} aria-hidden="true" />
      <div className="min-w-0 text-sm">
        <p className="text-ink">
          <span className="sr-only">{SEVERITY_LABEL[issue.severity]}: </span>
          {issue.message}
        </p>
        {issue.hint && <p className="mt-0.5 text-ink-soft">{issue.hint}</p>}
        {issue.positions && issue.positions.length > 0 && (
          <p className="mt-0.5 text-xs text-muted">
            {unit} {describePositions(issue.positions)}
            {raw.length > 0 && !samePlaces && <> · as pasted, {describePositions(raw)}</>}
            <span className="text-line-strong"> · </span>
            Rule {issue.rule}
          </p>
        )}
      </div>
    </li>
  );
}

export function ResultDetail({ result, onCopy, copied }: ResultDetailProps) {
  const fields = displayFields(result);
  const issues = [...result.issues].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );
  // Only errors are marked in red; a code that needs review is not wrong, just unverified.
  const errors = result.issues.filter((i) => i.severity === 'error');
  const errorPositions = errors.flatMap((i) => i.positions ?? []);
  const rawHighlight = errors.flatMap((i) => i.rawPositions ?? []);
  const decodedCin = result.decoded?.entity === 'company' ? result.decoded : null;

  return (
    <div className="grid gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
      <div className="min-w-0 space-y-6">
        {result.kind === 'cin' && (
          <section aria-label="CIN segments">
            <CinSegments
              cin={result.normalized}
              compact
              errorPositions={errorPositions}
              reviewPositions={result.issues
                .filter((i) => i.severity === 'review')
                .flatMap((i) => i.positions ?? [])}
              meanings={decodedCin ? segmentMeanings(decodedCin) : {}}
            />
          </section>
        )}

        <section>
          <SectionTitle>What it encodes</SectionTitle>
          {fields.length > 0 ? (
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className="min-w-0">
                  <dt className="text-xs text-muted">{f.label}</dt>
                  <dd className={`mt-0.5 text-sm ${f.muted ? 'text-muted italic' : 'text-ink'}`}>
                    {f.value}
                    {f.code && (
                      <span className="ml-1.5 rounded border border-line bg-paper px-1 py-px font-mono text-xs text-ink-soft not-italic">
                        {f.code}
                      </span>
                    )}
                    {f.note && (
                      <span className="mt-0.5 block text-xs text-muted not-italic">{f.note}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Nothing is decoded from an invalid identifier. Fix the errors listed and check again.
            </p>
          )}
        </section>
      </div>

      <div className="min-w-0 space-y-6">
        <section>
          <SectionTitle>
            {issues.length === 0 ? 'Issues' : `Issues and notes (${issues.length})`}
          </SectionTitle>
          {issues.length > 0 ? (
            <ul className="mt-1 divide-y divide-line">
              {issues.map((issue, i) => (
                <IssueItem key={`${issue.code}-${i}`} issue={issue} kind={result.kind} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">No issues. The format is correct.</p>
          )}
        </section>

        <section>
          <SectionTitle>Input</SectionTitle>
          <dl className="mt-2 space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-muted">As pasted (line {result.line})</dt>
              <dd className="mt-0.5 rounded-md border border-line bg-paper px-2.5 py-1.5 text-ink">
                <RawText text={result.rawInput} highlight={rawHighlight} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Checked as</dt>
              <dd className="mt-0.5 rounded-md border border-line bg-paper px-2.5 py-1.5 text-ink">
                <RawText text={result.normalized} />
              </dd>
            </div>
            {result.duplicateOf !== null && (
              <div>
                <dt className="text-xs text-muted">Duplicate</dt>
                <dd className="mt-0.5 text-ink-soft">Same as line {result.duplicateOf}</dd>
              </div>
            )}
          </dl>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-xs text-muted">Format check only. Confirm current status on MCA.</p>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-xs font-medium text-ink-soft hover:bg-paper hover:text-ink"
          >
            <CopyIcon copied={copied} />
            {copied ? 'Copied' : 'Copy details'}
          </button>
        </div>
      </div>
    </div>
  );
}
