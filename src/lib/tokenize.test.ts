import { describe, expect, it } from 'vitest';
import { tokenize } from './tokenize';

describe('tokenize (P1–P3, B1)', () => {
  it('returns nothing for empty or whitespace-only input', () => {
    expect(tokenize('')).toEqual([]);
    expect(tokenize('   \n\t\n  \r\n')).toEqual([]);
  });

  it('splits on \\n, \\r\\n and \\r, keeping original line numbers', () => {
    expect(tokenize('A\r\nB\rC\nD')).toEqual([
      { line: 1, raw: 'A' },
      { line: 2, raw: 'B' },
      { line: 3, raw: 'C' },
      { line: 4, raw: 'D' },
    ]);
  });

  it('skips blank and whitespace-only lines but preserves line numbers (T29)', () => {
    expect(tokenize('\nAAA-1234\n   \n\nL17110MH1973PLC019786\n')).toEqual([
      { line: 2, raw: 'AAA-1234' },
      { line: 5, raw: 'L17110MH1973PLC019786' },
    ]);
  });

  it('skips lines containing only invisible characters', () => {
    expect(tokenize('\u200B\n\uFEFF \u00A0\nAAA-1234')).toEqual([{ line: 3, raw: 'AAA-1234' }]);
  });

  it('keeps the raw line untrimmed (P9)', () => {
    expect(tokenize('  aaa-1234  ')).toEqual([{ line: 1, raw: '  aaa-1234  ' }]);
  });

  it('never splits on commas, semicolons or tabs (T17)', () => {
    const line = 'L32102KA1945PLC020800,U72900GJ2007PLC105869;X\tY';
    expect(tokenize(line)).toEqual([{ line: 1, raw: line }]);
  });
});
