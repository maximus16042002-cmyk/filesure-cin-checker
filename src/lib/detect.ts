import { CIN_LENGTH } from './cinLayout';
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

/** Errors for a value that is neither a CIN nor an LLPIN attempt. */
export function unrecognisedIssues(value: string): Issue[] {
  const issues: Issue[] = [
    {
      code: 'unrecognised_format',
      severity: 'error',
      rule: '§3',
      message: messages.unrecognised(charLength(value)),
    },
  ];
  // These characters are never treated as separators (P1): the line stays one entry, and the
  // error points at every occurrence of the first such character found.
  const chars = Array.from(value);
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
  return issues;
}
