import { messages, type Finding } from './messages';
import type { Issue, IssueCode } from './types';

const error = (code: IssueCode, message: string, positions?: number[]): Issue => ({
  code,
  severity: 'error',
  rule: 'L5',
  message,
  ...(positions ? { positions } : {}),
});

const BLOCKS = {
  letters: {
    code: 'llpin_letters',
    accepts: (c: string) => c >= 'A' && c <= 'Z',
    message: messages.llpinLetters,
  },
  digits: {
    code: 'llpin_digits',
    accepts: (c: string) => c >= '0' && c <= '9',
    message: messages.llpinDigits,
  },
} as const;

/** Checks chars[from..to) (0-based) against a block's rule; positions are reported 1-based. */
function blockIssues(chars: string[], from: number, to: number, block: keyof typeof BLOCKS) {
  const { code, accepts, message } = BLOCKS[block];
  const findings: Finding[] = [];
  for (let i = from; i < to; i++) {
    if (!accepts(chars[i])) findings.push({ char: chars[i], position: i + 1 });
  }
  return findings.length
    ? [
        error(
          code,
          message(findings),
          findings.map((f) => f.position),
        ),
      ]
    : [];
}

/**
 * Explains exactly what is wrong with an LLPIN attempt (§6 L5).
 * A canonical `AAA-NNNN` value returns no issues.
 */
export function validateLlpin(value: string): Issue[] {
  const chars = Array.from(value);
  const hyphenCount = chars.filter((c) => c === '-').length;

  // Exactly one hyphen: judge the blocks on either side of it, whatever their length.
  if (hyphenCount === 1) {
    const at = chars.indexOf('-');
    const digitCount = chars.length - at - 1;
    return [
      ...(at !== 3 ? [error('llpin_letter_count', messages.llpinLetterCount(at))] : []),
      ...(digitCount !== 4
        ? [error('llpin_digit_count', messages.llpinDigitCount(digitCount))]
        : []),
      ...blockIssues(chars, 0, at, 'letters'),
      ...blockIssues(chars, at + 1, chars.length, 'digits'),
    ];
  }

  // Otherwise read it by position: AAANNNN (7 characters) or AAA-NNNN (8).
  const hasSeparator = chars.length === 8;
  const hyphenIssue =
    hasSeparator && chars[3] !== '-'
      ? [error('llpin_hyphen', messages.llpinHyphen({ char: chars[3], position: 4 }), [4])]
      : [];
  return [
    ...blockIssues(chars, 0, 3, 'letters'),
    ...hyphenIssue,
    ...blockIssues(chars, hasSeparator ? 4 : 3, chars.length, 'digits'),
  ];
}
