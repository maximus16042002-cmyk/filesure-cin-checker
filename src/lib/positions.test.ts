import { describe, expect, it } from 'vitest';
import { checkIdentifier } from './pipeline';
import { codePointToUtf16Range, toCodePoints } from './positions';

describe('codePointToUtf16Range', () => {
  it('is a plain offset for ASCII text', () => {
    expect(codePointToUtf16Range('AAA-1234', 1)).toEqual({ start: 0, end: 1 });
    expect(codePointToUtf16Range('AAA-1234', 8)).toEqual({ start: 7, end: 8 });
  });

  it('accounts for characters that take two UTF-16 units', () => {
    const text = '😀AB';
    expect(text.length).toBe(4);
    expect(codePointToUtf16Range(text, 1)).toEqual({ start: 0, end: 2 });
    expect(codePointToUtf16Range(text, 2)).toEqual({ start: 2, end: 3 });
    expect(codePointToUtf16Range(text, 3)).toEqual({ start: 3, end: 4 });
  });

  it('returns null outside the text', () => {
    expect(codePointToUtf16Range('AB', 0)).toBeNull();
    expect(codePointToUtf16Range('AB', 3)).toBeNull();
    expect(codePointToUtf16Range('AB', 1.5)).toBeNull();
  });

  it('round-trips an engine rawPosition to the right raw substring', () => {
    // Two leading spaces are trimmed; the emoji is CIN position 21 and raw position 23.
    const raw = '  L17110MH1973PLC01978😀';
    const r = checkIdentifier(raw, 1, { now: new Date('2026-12-04T06:30:00Z') });
    const reg = r.issues.find((i) => i.code === 'cin_registration');
    expect(reg).toMatchObject({ positions: [21], rawPositions: [23] });
    const range = codePointToUtf16Range(raw, 23);
    expect(range).toEqual({ start: 22, end: 24 });
    expect(range && raw.slice(range.start, range.end)).toBe('😀');
    expect(toCodePoints(raw)[22]).toBe('😀');
  });
});
