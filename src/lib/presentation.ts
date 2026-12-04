/**
 * Turns engine results into display text. Pure functions, no React.
 * Every value shown comes from a CheckResult; this module only chooses labels and wording,
 * so the UI never decodes or validates anything itself.
 */
import type { CinFieldKey } from './cinLayout';
import { lookupClass } from './companyClasses';
import { NOT_ENCODED_IN_LLPIN } from './messages';
import type { CheckResult, CinDecoded, IdentifierKind, Issue, Severity, Status } from './types';

export const STATUS_LABEL: Record<Status, string> = {
  valid: 'Valid',
  valid_with_notes: 'Valid with notes',
  needs_review: 'Needs review',
  invalid: 'Invalid',
};

export const STATUS_DESCRIPTION: Record<Status, string> = {
  valid: 'Correct format; every code recognised.',
  valid_with_notes: 'Correct format, with a warning worth checking.',
  needs_review: 'Correct format, but a state or class code is not in our verified list.',
  invalid: 'The format is wrong. Each problem is listed with its position.',
};

export const STATUS_ORDER: Status[] = ['valid', 'valid_with_notes', 'needs_review', 'invalid'];

export const KIND_LABEL: Record<IdentifierKind, string> = {
  cin: 'CIN',
  llpin: 'LLPIN',
  unknown: 'Unrecognised',
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  error: 'Error',
  review: 'Needs review',
  warning: 'Warning',
  info: 'Note',
};

export const NOT_APPLICABLE = 'Not applicable';

export interface DisplayField {
  key: string;
  label: string;
  value: string;
  /** The raw code the value was read from, e.g. "MH" or "PLC". */
  code?: string;
  /** Secondary explanation shown under the value. */
  note?: string;
  /** True when the value says something is unknown or not encoded, rather than a fact. */
  muted?: boolean;
}

function cinFields(d: CinDecoded): DisplayField[] {
  const cls = lookupClass(d.classCode);
  return [
    { key: 'entity', label: 'Entity', value: 'Company' },
    { key: 'listing', label: 'Listing status', value: d.listing, code: d.listing[0] },
    {
      key: 'industry',
      label: 'Industry code',
      value: d.industryCode,
      note: 'Shown as written. Not mapped to a sector: CINs carry codes from different NIC versions.',
    },
    d.stateName
      ? {
          key: 'state',
          label: 'State',
          value: d.stateName,
          code: d.stateCode,
          ...(d.stateNote ? { note: d.stateNote } : {}),
        }
      : {
          key: 'state',
          label: 'State',
          value: 'Not in our verified list',
          code: d.stateCode,
          note: 'No state name is shown, because it would be a guess.',
          muted: true,
        },
    { key: 'year', label: 'Year of incorporation', value: String(d.year).padStart(4, '0') },
    cls
      ? {
          key: 'class',
          label: 'Company type',
          value: cls.label,
          code: d.classCode,
          note:
            cls.confidence.meaning === 'B'
              ? `Meaning from secondary sources. ${cls.evidence}.`
              : `Source: ${cls.evidence}.`,
        }
      : {
          key: 'class',
          label: 'Company type',
          value: 'Not in our list of known codes',
          code: d.classCode,
          muted: true,
        },
    { key: 'registration', label: 'Registration number', value: d.registrationNumber },
  ];
}

const LLPIN_FIELDS: DisplayField[] = [
  { key: 'entity', label: 'Entity', value: 'LLP' },
  { key: 'listing', label: 'Listing status', value: NOT_APPLICABLE, muted: true },
  { key: 'state', label: 'State', value: NOT_ENCODED_IN_LLPIN, muted: true },
  { key: 'year', label: 'Year of incorporation', value: NOT_ENCODED_IN_LLPIN, muted: true },
  { key: 'class', label: 'Company type', value: 'LLP' },
];

/** What the identifier encodes, as label/value pairs. Empty when nothing can be decoded. */
export function displayFields(result: CheckResult): DisplayField[] {
  if (!result.decoded) return [];
  return result.decoded.entity === 'llp' ? LLPIN_FIELDS : cinFields(result.decoded);
}

/** Short meanings for the six CIN segments (CinSegments legend). */
export function segmentMeanings(d: CinDecoded): Partial<Record<CinFieldKey, string>> {
  return {
    listing: d.listing.toLowerCase(),
    industry: 'industry code, shown raw',
    state: d.stateName ?? 'not in verified list',
    year: 'year of incorporation',
    class: lookupClass(d.classCode)?.label ?? 'unknown class code',
    registration: 'registration number',
  };
}

const firstOf = (r: CheckResult, severity: Severity): Issue | undefined =>
  r.issues.find((i) => i.severity === severity);

/** One line for the results table: what it is, or what is wrong. */
export function summaryLine(r: CheckResult): string {
  if (r.status === 'invalid') {
    const errors = r.issues.filter((i) => i.severity === 'error');
    const more = errors.length > 1 ? ` (+${errors.length - 1} more)` : '';
    return `${errors[0]?.message ?? 'Invalid'}${more}`;
  }
  if (r.decoded?.entity === 'llp') return 'LLP · state and year not encoded';
  const d = r.decoded as CinDecoded;
  const state = d.stateName ?? `State ${d.stateCode} (not verified)`;
  const type = lookupClass(d.classCode)?.label ?? `Class ${d.classCode} (unknown)`;
  return [d.listing, state, String(d.year).padStart(4, '0'), type].join(' · ');
}

/** The most important issue to surface next to the status, if any. */
/** A one-line reason shown in a collapsed row, for statuses that are not self-explanatory. */
export interface RowNote {
  severity: 'review' | 'warning';
  text: string;
}

/** Short, row-sized wording for the review and warning codes. Full text is in the details. */
function shortReason(issue: Issue, d: CinDecoded | null): string {
  switch (issue.code) {
    case 'state_unrecognised':
      return `State code ${d?.stateCode} is not in our verified list.${issue.hint ? ` ${issue.hint}` : ''}`;
    case 'class_unrecognised':
      return `Class ${d?.classCode} is not a known company class.`;
    case 'listed_private':
      return 'Marked listed, but the class is private: private companies cannot list shares.';
    default:
      return issue.message;
  }
}

/**
 * Why a Needs review or Valid with notes row has that status, in one short line.
 * Null for Valid and Invalid rows (Invalid rows already lead with their first error).
 */
export function rowNote(r: CheckResult): RowNote | null {
  const severity =
    r.status === 'needs_review' ? 'review' : r.status === 'valid_with_notes' ? 'warning' : null;
  if (!severity) return null;
  const d = r.decoded?.entity === 'company' ? r.decoded : null;
  const reasons = r.issues.filter((i) => i.severity === severity).map((i) => shortReason(i, d));
  return reasons.length ? { severity, text: reasons.join(' ') } : null;
}

export function headlineIssue(r: CheckResult): Issue | undefined {
  return firstOf(r, 'error') ?? firstOf(r, 'review') ?? firstOf(r, 'warning');
}

/** Describes positions for people: "position 4", "positions 7–8", "positions 1, 4 and 11". */
export function describePositions(positions: number[]): string {
  if (positions.length === 0) return '';
  if (positions.length === 1) return `position ${positions[0]}`;
  const contiguous = positions.every((p, i) => i === 0 || p === positions[i - 1] + 1);
  if (contiguous) return `positions ${positions[0]}–${positions[positions.length - 1]}`;
  return `positions ${positions.slice(0, -1).join(', ')} and ${positions[positions.length - 1]}`;
}

/** Plain-text summary of one result, for the clipboard. */
export function copyText(r: CheckResult): string {
  const lines = [`${r.normalized} — ${STATUS_LABEL[r.status]} (line ${r.line})`];
  if (r.rawInput !== r.normalized) lines.push(`As pasted: ${JSON.stringify(r.rawInput)}`);
  for (const f of displayFields(r)) {
    lines.push(`${f.label}: ${f.value}${f.code ? ` (${f.code})` : ''}`);
  }
  for (const i of r.issues) lines.push(`${SEVERITY_LABEL[i.severity]}: ${i.message}`);
  if (r.duplicateOf !== null) lines.push(`Duplicate of line ${r.duplicateOf}`);
  lines.push('Format check only; not a confirmation of MCA records.');
  return lines.join('\n');
}

/** Unique normalised identifiers that are valid (with or without notes), in input order. */
export function validIdentifiers(results: CheckResult[]): string[] {
  const seen = new Set<string>();
  for (const r of results) {
    if (r.status === 'valid' || r.status === 'valid_with_notes') seen.add(r.normalized);
  }
  return [...seen];
}
