/**
 * Position helpers.
 *
 * The engine counts positions in Unicode code points, 1-based: an emoji or other character outside
 * the Basic Multilingual Plane is ONE position. JavaScript strings, textarea selection
 * (setSelectionRange) and DOM Range offsets use UTF-16 code units instead, where such a character
 * takes TWO. Convert with these helpers before handing a position to a browser API.
 *
 * The results UI does not need them: it renders identifiers with Array.from(), which already
 * splits by code point, so `positions` / `rawPositions` index it directly.
 */

export interface Utf16Range {
  /** Inclusive UTF-16 start offset (0-based). */
  start: number;
  /** Exclusive UTF-16 end offset. */
  end: number;
}

/**
 * The UTF-16 range of the character at a 1-based code-point position, or null if the position
 * is outside the text.
 */
export function codePointToUtf16Range(text: string, position: number): Utf16Range | null {
  if (!Number.isInteger(position) || position < 1) return null;
  let offset = 0;
  let index = 1;
  for (const char of text) {
    if (index === position) return { start: offset, end: offset + char.length };
    offset += char.length;
    index++;
  }
  return null;
}

/** Splits text into code points, the unit engine positions refer to (position n = item n − 1). */
export const toCodePoints = (text: string): string[] => Array.from(text);
