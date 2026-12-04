/** Invisible formatting characters removed during normalisation (P5). */
export const INVISIBLE_CHARS = /[\u200B-\u200D\uFEFF\u00A0]/g;

export interface Token {
  /** 1-based physical line number in the pasted text (P3). */
  line: number;
  /** The line exactly as pasted, untrimmed (P9). */
  raw: string;
}

/**
 * Splits pasted text into entries. Newlines are the only separator (P1).
 * Lines that are empty after removing whitespace and invisible characters are skipped (P2, B1),
 * but line numbers still refer to the original text (P3).
 */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const lines = text.split(/\r\n|\r|\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (raw.replace(INVISIBLE_CHARS, '').trim() === '') continue;
    tokens.push({ line: i + 1, raw });
  }
  return tokens;
}
