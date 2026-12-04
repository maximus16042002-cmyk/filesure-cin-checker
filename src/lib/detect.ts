import { CIN_LENGTH } from './cinLayout';
import { findEmbedded } from './embedded';
import { messages } from './messages';
import type { IdentifierKind, Issue } from './types';

const LLPIN_PATTERN = /^[A-Z]{3}-?[0-9]{4}$/;

/**
 * Characters that suggest several identifiers were pasted on one line (T17).
 * They are NOT separators: only newlines separate entries (P1). They only choose the error message.
 */
const SEPARATORS = /[,;|\t]/;

/** Length in characters (code points), so an emoji counts as one. */
export const charLength = (value: string) => Array.from(value).length;

/** Decides which checks to run on a normalised value (§3). */
export function detect(value: string): IdentifierKind {
  if (LLPIN_PATTERN.test(value)) return 'llpin';
  const length = charLength(value);
  if (length === CIN_LENGTH) return 'cin';
  if ((length === 7 || length === 8) && /\p{L}/u.test(value)) return 'llpin';
  return 'unknown';
}

/**
 * Errors for a value that is neither a CIN nor an LLPIN attempt, most specific first (E2):
 *   1. an embedded identifier with extra characters around it (E1);
 *   2. a separator character suggesting several identifiers on one line (P1, T17);
 *   3. always, last: the generic expected-length error (T20).
 * `rawPositions` (from normalize) lets E1 treat removed spaces as a boundary; without it the
 * value is treated as if nothing had been removed.
 */
export function unrecognisedIssues(value: string, rawPositions?: (number | null)[]): Issue[] {
  const chars = Array.from(value);
  const issues: Issue[] = [];

  const embedded = findEmbedded(value, rawPositions ?? chars.map((_, i) => i + 1));
  if (embedded) {
    const run = (positions: number[]) =>
      positions.length ? { chars: positions.map((p) => chars[p - 1]), positions } : null;
    issues.push({
      code: 'embedded_identifier',
      severity: 'error',
      rule: 'E1',
      message: messages.embedded(
        embedded.kind === 'cin' ? 'CIN' : 'LLPIN',
        embedded.value,
        run(embedded.before),
        run(embedded.after),
      ),
      positions: [...embedded.before, ...embedded.after],
    });
  }

  // These characters are never treated as separators (P1): the line stays one entry, and the
  // error points at every occurrence of the first such character found.
  const first = chars.find((c) => SEPARATORS.test(c));
  if (first !== undefined) {
    const positions = chars.flatMap((c, i) => (c === first ? [i + 1] : []));
    issues.push({
      code: 'multiple_per_line',
      severity: 'error',
      rule: 'P1',
      message: messages.multiplePerLine(first, positions),
      positions,
    });
  }

  issues.push({
    code: 'unrecognised_format',
    severity: 'error',
    rule: '§3',
    message: messages.unrecognised(chars.length),
  });
  return issues;
}
