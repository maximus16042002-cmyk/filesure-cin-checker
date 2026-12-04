/**
 * Every user-facing string the engine produces, in one place.
 * Change wording here; the logic modules only choose which message to use.
 *
 * Rules: messages describe the identifier's format only. They never claim that a company exists,
 * is registered, or is active. They never guess a "meant" character (no O→0 / I→1 suggestions).
 */

export const NOT_ENCODED_IN_LLPIN = 'Not encoded in LLPIN';

export const MAX_ENTRIES = 5000;

/** A finding is one offending character at a 1-based position. */
export interface Finding {
  char: string;
  position: number;
}

function hex(char: string): string {
  return 'U+' + (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
}

/** Describes a character so the user can see exactly what is wrong, including invisible ones. */
export function describeChar(char: string): string {
  if (char === '\t') return 'a tab';
  if (/^[\x21-\x7E]$/.test(char)) return `'${char}'`;
  if (/^[\p{C}\p{Z}]$/u.test(char)) return `an invisible character (${hex(char)})`;
  if (/^\p{L}$/u.test(char) && !/^\p{Script=Latin}$/u.test(char)) {
    return `non-Latin character '${char}' (${hex(char)})`;
  }
  return `non-ASCII character '${char}' (${hex(char)})`;
}

function listFindings(findings: Finding[]): string {
  return findings.map((f) => `${describeChar(f.char)} at position ${f.position}`).join(', ');
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "position 22" or "positions 1–4" for a contiguous run. */
function positionRun(positions: number[]): string {
  if (positions.length === 1) return `position ${positions[0]}`;
  return `positions ${positions[0]}–${positions[positions.length - 1]}`;
}

/** Extra text shown as typed when short and plain, otherwise as a character count. */
function extraText(chars: string[]): string {
  const text = chars.join('');
  return chars.length <= 20 && chars.every((c) => /^[\x21-\x7E]$/.test(c))
    ? `'${text}'`
    : plural(chars.length, 'character');
}

/** One side of the extra text around an embedded identifier. */
export interface ExtraRun {
  chars: string[];
  positions: number[];
}

export const messages = {
  // Normalisation notes (P4–P6, L2, L3)
  spacesRemoved: 'Spaces removed',
  invisibleRemoved: 'Invisible characters removed',
  uppercased: 'Converted to uppercase',
  hyphenInserted: 'Hyphen inserted',
  dashReplaced: 'Dash replaced with a hyphen',

  // Detection (§3)
  unrecognised: (length: number) =>
    `Expected a 21-character CIN or an LLPIN like AAA-1234; got ${plural(length, 'character')}.`,
  embedded: (
    kind: 'CIN' | 'LLPIN',
    value: string,
    before: ExtraRun | null,
    after: ExtraRun | null,
  ) => {
    const parts = [
      before && `${extraText(before.chars)} before it (${positionRun(before.positions)})`,
      after && `${extraText(after.chars)} after it (${positionRun(after.positions)})`,
    ].filter(Boolean);
    // The extra characters come first, so they survive when a result row truncates the message.
    return `Extra characters around what looks like ${kind === 'CIN' ? 'a CIN' : 'an LLPIN'}: ${parts.join(' and ')}. Remove them and check again; nothing was removed automatically. The ${kind}-shaped part is ${value}.`;
  },
  multiplePerLine: (char: string, positions: number[]) =>
    `Contains ${describeChar(char)} at position${positions.length === 1 ? '' : 's'} ${positions.join(', ')}. Enter one identifier per line: only new lines separate identifiers.`,

  // CIN structure (§5.1)
  cinListing: (f: Finding) =>
    `Position 1 must be L (listed) or U (unlisted); found ${describeChar(f.char)}.`,
  cinIndustry: (fs: Finding[]) =>
    `Positions 2–6 (industry code) must be digits; found ${listFindings(fs)}.`,
  cinState: (fs: Finding[]) =>
    `Positions 7–8 (state code) must be letters A–Z; found ${listFindings(fs)}.`,
  cinYear: (fs: Finding[]) => `Positions 9–12 (year) must be digits; found ${listFindings(fs)}.`,
  cinYearZero: 'Year 0000 is not a valid year of incorporation.',
  cinYearFuture: (year: number, currentYear: number) =>
    `Year ${year} is in the future (current year in India: ${currentYear}).`,
  cinClass: (fs: Finding[]) =>
    `Positions 13–15 (company class) must be letters A–Z; found ${listFindings(fs)}.`,
  cinRegistration: (fs: Finding[]) =>
    `Positions 16–21 (registration number) must be digits; found ${listFindings(fs)}.`,

  // LLPIN structure (§6 L5)
  llpinLetterCount: (n: number) =>
    `An LLPIN starts with 3 letters before the hyphen; found ${plural(n, 'character')}.`,
  llpinDigitCount: (n: number) =>
    `An LLPIN ends with 4 digits after the hyphen; found ${plural(n, 'character')}.`,
  llpinLetters: (fs: Finding[]) =>
    `The first block of an LLPIN must be letters A–Z; found ${listFindings(fs)}.`,
  llpinDigits: (fs: Finding[]) =>
    `The last block of an LLPIN must be digits; found ${listFindings(fs)}.`,
  llpinHyphen: (f: Finding) =>
    `Position 4 of an LLPIN must be a hyphen; found ${describeChar(f.char)}.`,

  // Code recognition (§5.3, §5.4)
  stateUnrecognised: (code: string) =>
    `State code ${code} is not yet in our verified list, so no state name is shown.`,
  classUnrecognised: (code: string) =>
    `Company class ${code} is not in our list of known codes, so no company type is shown.`,

  // Semantic warnings (§5.5)
  listedPrivate: 'Marked listed, but private companies cannot list shares. Verify on MCA.',

  // Batch (§7 B2)
  tooMany: (count: number, cap: number) =>
    `You pasted ${count.toLocaleString('en-IN')} identifiers. The limit is ${cap.toLocaleString('en-IN')} per check, so nothing was checked. Split the list and check it in parts.`,
} as const;
