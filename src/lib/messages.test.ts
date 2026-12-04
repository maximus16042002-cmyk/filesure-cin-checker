import { describe, expect, it } from 'vitest';
import { describeChar, messages } from './messages';

describe('describeChar', () => {
  it.each([
    ['O', "'O'"],
    ['-', "'-'"],
    ['\t', 'a tab'],
    ['\u0007', 'an invisible character (U+0007)'],
    ['\u2028', 'an invisible character (U+2028)'],
    ['\u0410', "non-Latin character '\u0410' (U+0410)"],
    ['\uFF2C', "non-ASCII character '\uFF2C' (U+FF2C)"],
    ['😀', "non-ASCII character '😀' (U+1F600)"],
  ])('%j → %s', (char, expected) => {
    expect(describeChar(char)).toBe(expected);
  });
});

describe('messages', () => {
  it('formats the batch cap with Indian digit grouping', () => {
    expect(messages.tooMany(5001, 5000)).toContain('5,001');
    expect(messages.tooMany(100000, 5000)).toContain('1,00,000');
  });
});
