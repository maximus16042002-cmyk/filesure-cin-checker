/**
 * The validation engine's entry points. Pure functions: no React, no I/O.
 *
 *   tokenize → normalize → detect → structural validation → code recognition
 *   → semantic checks → decode → duplicates → results
 */
import { decodeCin, recognitionIssues } from './decodeCin';
import { detect, unrecognisedIssues } from './detect';
import { findDuplicates } from './duplicates';
import { MAX_ENTRIES, messages } from './messages';
import { normalize } from './normalize';
import { semanticChecks } from './semanticChecks';
import { tokenize } from './tokenize';
import { currentYearInIndia, validateCin } from './validateCin';
import { validateLlpin } from './validateLlpin';
import type {
  BatchOutcome,
  BatchSummary,
  CheckOptions,
  CheckResult,
  Decoded,
  Issue,
  Status,
} from './types';

/** The most serious issue decides the status (§4). Info notes never change it. */
export function statusFor(issues: Issue[]): Status {
  if (issues.some((i) => i.severity === 'error')) return 'invalid';
  if (issues.some((i) => i.severity === 'review')) return 'needs_review';
  if (issues.some((i) => i.severity === 'warning')) return 'valid_with_notes';
  return 'valid';
}

function checkNormalized(
  value: string,
  currentYear: number,
  rawPositions: (number | null)[],
): { issues: Issue[]; decoded: Decoded | null; kind: CheckResult['kind'] } {
  const kind = detect(value);

  if (kind === 'llpin') {
    const errors = validateLlpin(value);
    return { kind, issues: errors, decoded: errors.length ? null : { entity: 'llp' } };
  }

  if (kind === 'cin') {
    const errors = validateCin(value, currentYear);
    if (errors.length) return { kind, issues: errors, decoded: null };
    const decoded = decodeCin(value);
    return { kind, issues: [...recognitionIssues(decoded), ...semanticChecks(decoded)], decoded };
  }

  return { kind, issues: unrecognisedIssues(value, rawPositions), decoded: null };
}

/** Adds rawPositions: maps each normalised position back to the pasted text. */
function withRawPositions(issue: Issue, rawPositions: (number | null)[]): Issue {
  if (!issue.positions) return issue;
  const mapped = issue.positions
    .map((p) => rawPositions[p - 1])
    .filter((p): p is number => p !== null && p !== undefined);
  return { ...issue, rawPositions: mapped };
}

function buildResult(raw: string, line: number, currentYear: number): CheckResult {
  const { normalized, notes, rawPositions } = normalize(raw);
  const { kind, issues, decoded } = checkNormalized(normalized, currentYear, rawPositions);
  // Problems first, then the info notes about what was cleaned up.
  const all = [...issues.map((i) => withRawPositions(i, rawPositions)), ...notes];
  return {
    line,
    rawInput: raw,
    normalized,
    kind,
    status: statusFor(all),
    issues: all,
    decoded,
    duplicateOf: null,
  };
}

/** Checks a single identifier. Duplicate detection needs a batch, so duplicateOf is always null. */
export function checkIdentifier(raw: string, line = 1, options: CheckOptions = {}): CheckResult {
  return buildResult(raw, line, currentYearInIndia(options.now));
}

function summarise(results: CheckResult[]): BatchSummary {
  const summary: BatchSummary = {
    total: results.length,
    valid: 0,
    validWithNotes: 0,
    needsReview: 0,
    invalid: 0,
    duplicates: 0,
    cin: 0,
    llpin: 0,
    unknown: 0,
  };
  const statusKey = {
    valid: 'valid',
    valid_with_notes: 'validWithNotes',
    needs_review: 'needsReview',
    invalid: 'invalid',
  } as const;
  for (const r of results) {
    summary[statusKey[r.status]]++;
    summary[r.kind]++;
    if (r.duplicateOf !== null) summary.duplicates++;
  }
  return summary;
}

/**
 * Checks pasted text: one identifier per line (§7).
 * Over the cap, nothing is processed and nothing is truncated (B2).
 */
export function checkBatch(text: string, options: CheckOptions = {}): BatchOutcome {
  const tokens = tokenize(text);
  if (tokens.length > MAX_ENTRIES) {
    return {
      ok: false,
      error: {
        code: 'too_many_entries',
        count: tokens.length,
        cap: MAX_ENTRIES,
        message: messages.tooMany(tokens.length, MAX_ENTRIES),
      },
    };
  }

  // Computed once, so every row in a batch is judged against the same year.
  const currentYear = currentYearInIndia(options.now);
  const results = tokens.map((t) => buildResult(t.raw, t.line, currentYear));
  const duplicateOf = findDuplicates(results);
  results.forEach((r, i) => (r.duplicateOf = duplicateOf[i]));

  return { ok: true, results, summary: summarise(results) };
}
