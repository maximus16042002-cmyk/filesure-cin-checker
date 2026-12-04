import { describe, expect, it } from 'vitest';
import { validateLlpin } from './validateLlpin';

const codes = (v: string) => validateLlpin(v).map((i) => i.code);

describe('validateLlpin (§6)', () => {
  it.each(['AAA-1234', 'AAA-0293', 'ACV-9644', 'ZZZ-0000'])('%s is well-formed (L1)', (v) => {
    expect(validateLlpin(v)).toEqual([]);
  });

  it('AA-12345: wrong letter count and wrong digit count (L5)', () => {
    const issues = validateLlpin('AA-12345');
    expect(issues.map((i) => i.code)).toEqual(['llpin_letter_count', 'llpin_digit_count']);
    expect(issues[0].message).toBe(
      'An LLPIN starts with 3 letters before the hyphen; found 2 characters.',
    );
    expect(issues[1].message).toBe(
      'An LLPIN ends with 4 digits after the hyphen; found 5 characters.',
    );
  });

  it('AAAA-123: wrong letter count and wrong digit count', () => {
    expect(codes('AAAA-123')).toEqual(['llpin_letter_count', 'llpin_digit_count']);
  });

  it('123-ABCD: digits in the letter block and letters in the digit block, with positions', () => {
    const issues = validateLlpin('123-ABCD');
    expect(issues.map((i) => i.code)).toEqual(['llpin_letters', 'llpin_digits']);
    expect(issues[0].positions).toEqual([1, 2, 3]);
    expect(issues[1].positions).toEqual([5, 6, 7, 8]);
  });

  it('AAA-12A4: names the letter in the digit block', () => {
    const [issue] = validateLlpin('AAA-12A4');
    expect(issue).toMatchObject({ code: 'llpin_digits', severity: 'error', positions: [7] });
    expect(issue.message).toBe(
      "The last block of an LLPIN must be digits; found 'A' at position 7.",
    );
  });

  it('AAA-123: too few digits', () => {
    expect(codes('AAA-123')).toEqual(['llpin_digit_count']);
  });

  it('8 characters without a hyphen: position 4 must be a hyphen', () => {
    const [issue] = validateLlpin('AAA_1234');
    expect(issue).toMatchObject({ code: 'llpin_hyphen', positions: [4] });
    expect(issue.message).toBe("Position 4 of an LLPIN must be a hyphen; found '_'.");
    expect(validateLlpin('AAA\t1234')[0].message).toContain('found a tab');
  });

  it('7 characters without a hyphen are read as AAANNNN', () => {
    expect(codes('AA11234')).toEqual(['llpin_letters']);
    expect(validateLlpin('AA11234')[0].positions).toEqual([3]);
    expect(codes('AAAB234')).toEqual(['llpin_digits']);
  });

  it('names Cyrillic lookalikes and does not accept them (T19)', () => {
    const [issue] = validateLlpin('\u0410\u0410\u0410-0293');
    expect(issue).toMatchObject({ code: 'llpin_letters', positions: [1, 2, 3] });
    expect(issue.message).toContain("non-Latin character '\u0410' (U+0410) at position 1");
  });

  it('reports a lowercase letter (the pipeline uppercases before this check)', () => {
    expect(codes('aAA-1234')).toEqual(['llpin_letters']);
  });

  it('treats more than one hyphen positionally', () => {
    const issues = validateLlpin('AA-A-123');
    expect(issues.map((i) => i.code)).toEqual(['llpin_letters', 'llpin_hyphen', 'llpin_digits']);
  });
});
