import { describe, expect, it } from 'vitest';
import { currentYearInIndia, validateCin } from './validateCin';

/** Midday IST on 4 Dec 2026, so the current year in India is 2026. */
const NOW = new Date('2026-12-04T06:30:00Z');
const check = (cin: string, now = NOW) => validateCin(cin, currentYearInIndia(now));
const codes = (cin: string) => check(cin).map((i) => i.code);

describe('currentYearInIndia (§5.1 year rule)', () => {
  it('uses Asia/Kolkata, not UTC (T26)', () => {
    // 31 Dec 2026 19:00 UTC is 1 Jan 2027 00:30 IST.
    expect(currentYearInIndia(new Date('2026-12-31T19:00:00Z'))).toBe(2027);
    // 31 Dec 2026 18:29 UTC is still 31 Dec 2026 23:59 IST.
    expect(currentYearInIndia(new Date('2026-12-31T18:29:00Z'))).toBe(2026);
  });
});

describe('validateCin: structure (§5.1)', () => {
  it.each(['L17110MH1973PLC019786', 'U72900UR2019PTC010035', 'U01611OD2026PTC052745'])(
    '%s has no structural errors',
    (cin) => {
      expect(check(cin)).toEqual([]);
    },
  );

  it('accepts listing L and U only', () => {
    const [issue] = check('X17110MH1973PLC019786');
    expect(issue).toMatchObject({ code: 'cin_listing', severity: 'error', positions: [1] });
    expect(issue.message).toBe("Position 1 must be L (listed) or U (unlisted); found 'X'.");
  });

  it('names the exact character and position in the industry code', () => {
    const [issue] = check('L17A10MH1973PLC019786');
    expect(issue).toMatchObject({ code: 'cin_industry', positions: [4] });
    expect(issue.message).toBe(
      "Positions 2–6 (industry code) must be digits; found 'A' at position 4.",
    );
  });

  it('reports every bad character in a field, not just the first', () => {
    const [issue] = check('LAB110MH1973PLC019786');
    expect(issue.positions).toEqual([2, 3]);
    expect(issue.message).toContain("'A' at position 2, 'B' at position 3");
  });

  it('requires letters in the state code', () => {
    const [issue] = check('L17110M11973PLC019786');
    expect(issue).toMatchObject({ code: 'cin_state', positions: [8] });
    expect(issue.message).toBe(
      "Positions 7–8 (state code) must be letters A–Z; found '1' at position 8.",
    );
  });

  it('requires digits in the year', () => {
    const [issue] = check('L17110MH19Y3PLC019786');
    expect(issue).toMatchObject({ code: 'cin_year', positions: [11] });
  });

  it('rejects a year after the current year in India (T25)', () => {
    const [issue] = check('U72900UR2027PTC010035');
    expect(issue).toMatchObject({ code: 'cin_year_future', positions: [9, 10, 11, 12] });
    expect(issue.message).toBe('Year 2027 is in the future (current year in India: 2026).');
  });

  it('accepts the current year, and a new year as soon as it starts in India (T8, T26)', () => {
    expect(check('U01611OD2026PTC052745')).toEqual([]);
    expect(codes('U72900UR2027PTC010035')).toEqual(['cin_year_future']);
    expect(check('U72900UR2027PTC010035', new Date('2026-12-31T19:00:00Z'))).toEqual([]);
  });

  it('rejects year 0000 as invalid', () => {
    const issues = check('L32102KA0000PLC020800');
    expect(issues).toEqual([
      {
        code: 'cin_year_zero',
        severity: 'error',
        rule: '§5.1',
        message: 'Year 0000 is not a valid year of incorporation.',
        positions: [9, 10, 11, 12],
      },
    ]);
  });

  it('has no other lower bound on the year: 0001, 1850 and 1945 pass (§5.1, A12)', () => {
    expect(check('L32102KA1945PLC020800')).toEqual([]);
    expect(check('L32102KA1850PLC020800')).toEqual([]);
    expect(check('L32102KA0001PLC020800')).toEqual([]);
  });

  it('requires letters in the class', () => {
    expect(codes('L17110MH1973P1C019786')).toEqual(['cin_class']);
  });

  it('requires digits in the registration number, with no guessed correction', () => {
    const [issue] = check('L17110MH1973PLC01978O');
    expect(issue).toMatchObject({ code: 'cin_registration', positions: [21] });
    expect(issue.message).toBe(
      "Positions 16–21 (registration number) must be digits; found 'O' at position 21.",
    );
    expect(issue.message).not.toMatch(/did you mean/i);
  });

  it('reports all four errors in the multi-error fixture (T21)', () => {
    const issues = check('X32A02KA19Y5PLC02080O');
    expect(issues.map((i) => i.code)).toEqual([
      'cin_listing',
      'cin_industry',
      'cin_year',
      'cin_registration',
    ]);
    expect(issues.flatMap((i) => i.positions)).toEqual([1, 4, 11, 21]);
  });

  it('names a tab or hyphen inside a CIN with its position (T18)', () => {
    const [tab] = check('L17110MH1973\tLC019786');
    expect(tab).toMatchObject({ code: 'cin_class', positions: [13] });
    expect(tab.message).toContain('a tab at position 13');
    const [hyphen] = check('L17110-MH973PLC019786');
    expect(hyphen.message).toContain("'-' at position 7");
  });

  it('names a non-Latin lookalike and does not convert it (T19)', () => {
    // Cyrillic \u041C (U+041C) in the state code.
    const [issue] = check('L17110\u041CH1973PLC019786');
    expect(issue).toMatchObject({ code: 'cin_state', positions: [7] });
    expect(issue.message).toContain("non-Latin character '\u041C' (U+041C) at position 7");
  });

  it('names a full-width lookalike as non-ASCII', () => {
    const [issue] = check('\uFF2C17110MH1973PLC019786');
    expect(issue.message).toContain("non-ASCII character '\uFF2C' (U+FF2C)");
  });

  it('counts positions in characters when an emoji is present', () => {
    const [issue] = check('L17110MH1973PLC01978😀');
    expect(issue).toMatchObject({ code: 'cin_registration', positions: [21] });
  });

  it('rejects lowercase (the pipeline uppercases before this check)', () => {
    expect(codes('l17110MH1973PLC019786')).toEqual(['cin_listing']);
  });
});
