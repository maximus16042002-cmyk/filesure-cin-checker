import { messages } from './messages';
import { INVISIBLE_CHARS } from './tokenize';
import type { Issue } from './types';

export interface Normalized {
  normalized: string;
  /** Info notes describing each change made. They never change the status (§4). */
  notes: Issue[];
  /**
   * For each character of `normalized` (index 0 = position 1), its 1-based character position in
   * the raw input, or null for a character we inserted (the LLPIN hyphen, L2).
   * Lets errors found in the normalised value be mapped back to what the user pasted.
   */
  rawPositions: (number | null)[];
}

interface TrackedChar {
  char: string;
  raw: number | null;
}

const info = (code: Issue['code'], rule: string, message: string): Issue => ({
  code,
  severity: 'info',
  rule,
  message,
});

/** Non-global copy, safe to call .test() on repeatedly. */
const INVISIBLE = new RegExp(INVISIBLE_CHARS.source);
/** The characters String.prototype.trim removes. */
const WHITESPACE = /\s/;
const isLowerAscii = (c: string) => c >= 'a' && c <= 'z';
const HYPHENLESS_LLPIN = /^[A-Z]{3}[0-9]{4}$/;
const DASHED_LLPIN = /^[A-Z]{3}[\u2013\u2014][0-9]{4}$/;

/**
 * Applies only the approved, reversible clean-ups (P2–P6, L2, L3).
 * Deliberately does NOT: convert Unicode lookalikes (P7), remove tabs or punctuation (P8),
 * or guess at O/0 or I/1 mix-ups.
 */
export function normalize(raw: string): Normalized {
  const notes: Issue[] = [];
  let chars: TrackedChar[] = Array.from(raw, (char, i) => ({ char, raw: i + 1 }));

  /** Removes matching characters; returns true if any were removed. */
  const remove = (matches: (c: string) => boolean) => {
    const kept = chars.filter((c) => !matches(c.char));
    const changed = kept.length !== chars.length;
    chars = kept;
    return changed;
  };

  // P5 runs before trimming: BOM and NBSP count as whitespace for String.prototype.trim, so
  // trimming first would remove them at the ends silently and lose the note.
  const removedInvisible = remove((c) => INVISIBLE.test(c));

  // P2: trim ordinary whitespace (spaces, tabs) at the ends, silently.
  let start = 0;
  let end = chars.length;
  while (start < end && WHITESPACE.test(chars[start].char)) start++;
  while (end > start && WHITESPACE.test(chars[end - 1].char)) end--;
  chars = chars.slice(start, end);

  const removedSpaces = remove((c) => c === ' ');

  if (removedSpaces) notes.push(info('spaces_removed', 'P4', messages.spacesRemoved));
  if (removedInvisible) {
    notes.push(info('invisible_removed', 'P5', messages.invisibleRemoved));
  }

  // ASCII a–z only. String.prototype.toUpperCase would also convert Cyrillic and
  // full-width letters, which P7 forbids.
  if (chars.some((c) => isLowerAscii(c.char))) {
    chars = chars.map((c) => (isLowerAscii(c.char) ? { ...c, char: c.char.toUpperCase() } : c));
    notes.push(info('uppercased', 'P6', messages.uppercased));
  }

  const value = chars.map((c) => c.char).join('');
  if (HYPHENLESS_LLPIN.test(value)) {
    chars.splice(3, 0, { char: '-', raw: null });
    notes.push(info('hyphen_inserted', 'L2', messages.hyphenInserted));
  } else if (DASHED_LLPIN.test(value)) {
    chars[3] = { ...chars[3], char: '-' };
    notes.push(info('dash_replaced', 'L3', messages.dashReplaced));
  }

  return {
    normalized: chars.map((c) => c.char).join(''),
    notes,
    rawPositions: chars.map((c) => c.raw),
  };
}
