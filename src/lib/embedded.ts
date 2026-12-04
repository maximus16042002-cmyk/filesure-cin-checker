/**
 * Embedded identifiers (rule E1): a line such as `CIN: L17110MH1973PLC019786` or
 * `"AAA-1234",` that contains one complete, well-formed identifier plus extra characters.
 *
 * This only improves the error message. The line is still Invalid: nothing is extracted,
 * removed or repaired, and the identifier inside is not checked or decoded.
 *
 * To avoid false positives, a candidate counts only when:
 *   - it matches the full structure (CIN: L/U, 5 digits, 2 letters, 4 digits, 3 letters,
 *     6 digits; LLPIN: 3 letters, a hyphen, 4 digits), and
 *   - it is cut off from the extra text on both sides, by a character that cannot be part of
 *     an identifier (punctuation, quotes, brackets…) or by whitespace in the pasted line, and
 *   - it is the only candidate on the line (several are reported as "one per line" instead).
 * So `L17110MH1973PLC0197866` (an extra digit) and `XL17110MH1973PLC019786` are not reported:
 * there, which character is wrong cannot be known.
 */
import type { IdentifierKind } from './types';

/** Upper-case only: the value searched has already been normalised (P6). */
const CIN_SHAPE = /[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}/g;
const LLPIN_SHAPE = /[A-Z]{3}-[0-9]{4}/g;

/** Characters that could continue an identifier, so they are not a boundary. */
const CONTINUES = /^[A-Z0-9-]$/i;

export interface EmbeddedIdentifier {
  kind: Exclude<IdentifierKind, 'unknown'>;
  /** The well-formed identifier found inside the line. */
  value: string;
  /** 1-based positions (normalised value) of the extra characters before it. */
  before: number[];
  /** 1-based positions (normalised value) of the extra characters after it. */
  after: number[];
}

interface Candidate {
  kind: EmbeddedIdentifier['kind'];
  start: number; // 0-based code-point index in the normalised value
  end: number; // exclusive
}

function candidates(chars: string[], kind: Candidate['kind'], shape: RegExp): Candidate[] {
  const text = chars.join('');
  const found: Candidate[] = [];
  for (const m of text.matchAll(shape)) {
    // Regex indices count UTF-16 units; convert to code points (an emoji is one character).
    const start = Array.from(text.slice(0, m.index)).length;
    found.push({ kind, start, end: start + Array.from(m[0]).length });
  }
  return found;
}

/**
 * Finds a single embedded identifier in a normalised value that is neither a CIN nor an LLPIN.
 * `rawPositions` comes from normalize(): a gap between neighbours means characters (spaces or
 * invisible characters) were removed there, which also counts as a boundary.
 */
export function findEmbedded(
  normalized: string,
  rawPositions: (number | null)[],
): EmbeddedIdentifier | null {
  const chars = Array.from(normalized);

  const separated = (left: number, right: number) => {
    // Is there a boundary between chars[left] and chars[right] (0-based)?
    if (left < 0 || right >= chars.length) return true;
    if (!CONTINUES.test(chars[left]) || !CONTINUES.test(chars[right])) return true;
    const a = rawPositions[left];
    const b = rawPositions[right];
    return a !== null && b !== null && b - a > 1;
  };

  const all = [
    ...candidates(chars, 'cin', CIN_SHAPE),
    ...candidates(chars, 'llpin', LLPIN_SHAPE),
  ].filter((c) => separated(c.start - 1, c.start) && separated(c.end - 1, c.end));
  // The shapes cannot overlap: an LLPIN shape needs a hyphen, which a CIN shape never has.
  if (all.length !== 1) return null;

  const [c] = all;
  if (c.start === 0 && c.end === chars.length) return null; // the whole value: not embedded
  const range = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => from + i + 1);
  return {
    kind: c.kind,
    value: chars.slice(c.start, c.end).join(''),
    before: range(0, c.start),
    after: range(c.end, chars.length),
  };
}
