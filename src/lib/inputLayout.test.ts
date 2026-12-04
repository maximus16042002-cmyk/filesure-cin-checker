import { describe, expect, it } from 'vitest';
import {
  gutterLines,
  gutterText,
  gutterDigits,
  gutterWidthRem,
  physicalLineCount,
  PLACEHOLDER,
  textareaHeightRem,
  VISIBLE_LINES,
} from './inputLayout';
import { tokenize } from './tokenize';

/** The gutter number shown next to each token's line. */
const gutterNumberFor = (text: string, line: number) =>
  gutterText(physicalLineCount(text)).split('\n')[line - 1];

describe('line-number gutter', () => {
  it('counts blank lines, so gutter numbers match result line numbers', () => {
    const text = 'L17110MH1973PLC019786\n\n\nAAA-1234\n   \nX';
    expect(physicalLineCount(text)).toBe(6);
    expect(tokenize(text).map((t) => t.line)).toEqual([1, 4, 6]);
    for (const t of tokenize(text)) expect(gutterNumberFor(text, t.line)).toBe(String(t.line));
  });

  it('numbers CRLF, CR and LF line endings the same way tokenize does', () => {
    const text = 'A\r\nB\rC\nD';
    expect(physicalLineCount(text)).toBe(4);
    expect(tokenize(text).map((t) => t.line)).toEqual([1, 2, 3, 4]);
  });

  it('a trailing newline starts a new (empty) line, as in the textarea', () => {
    expect(physicalLineCount('A\n')).toBe(2);
    expect(gutterText(2)).toBe('1\n2');
  });

  it('always shows at least line 1, including for empty input', () => {
    expect(physicalLineCount('')).toBe(1);
    expect(gutterText(0)).toBe('1');
  });

  it('numbers every line of a 5,000-line paste, and sizes the gutter for it', () => {
    const text = Array.from({ length: 5000 }, () => 'AAA-1234').join('\n');
    const numbers = gutterText(physicalLineCount(text)).split('\n');
    expect(numbers).toHaveLength(5000);
    expect(numbers.at(-1)).toBe('5000');
    expect(gutterDigits(5000)).toBe(4);
    expect(gutterDigits(9)).toBe(2);
    expect(gutterWidthRem(5000)).toBe(3.75);
    expect(gutterWidthRem(9)).toBe(2.75);
  });
});

describe('gutter while the box is empty', () => {
  it('numbers the placeholder lines, marked as placeholder numbers', () => {
    expect(PLACEHOLDER.split('\n')).toHaveLength(3);
    expect(gutterLines('')).toEqual({ count: 3, isPlaceholder: true });
  });

  it('numbers the real text as soon as there is any, blank lines included', () => {
    expect(gutterLines('A')).toEqual({ count: 1, isPlaceholder: false });
    expect(gutterLines('\n\n')).toEqual({ count: 3, isPlaceholder: false });
    expect(gutterLines('A\n\nB\n\n\nC')).toEqual({ count: 6, isPlaceholder: false });
  });
});

describe('textarea height', () => {
  it('shows 6 lines on phones and 9 on larger screens', () => {
    expect(VISIBLE_LINES).toEqual({ mobile: 6, desktop: 9 });
    expect(textareaHeightRem(VISIBLE_LINES.mobile)).toBe(12.25); // 196px at 16px/rem
    expect(textareaHeightRem(VISIBLE_LINES.desktop)).toBe(17.5); // 280px
  });
});
