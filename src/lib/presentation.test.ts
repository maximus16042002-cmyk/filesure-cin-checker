import { describe, expect, it } from 'vitest';
import { EXAMPLES } from './examples';
import { checkBatch, checkIdentifier } from './pipeline';
import {
  copyText,
  describePositions,
  displayFields,
  headlineIssue,
  rowNote,
  segmentMeanings,
  summaryLine,
  validIdentifiers,
} from './presentation';
import type { CheckResult, CinDecoded } from './types';

const NOW = new Date('2026-12-04T06:30:00Z');
const one = (raw: string) => checkIdentifier(raw, 1, { now: NOW });
const field = (r: CheckResult, key: string) => displayFields(r).find((f) => f.key === key);

describe('displayFields', () => {
  it('shows every CIN field from the decoded result', () => {
    const fields = displayFields(one('L17110MH1973PLC019786'));
    expect(fields.map((f) => [f.label, f.value, f.code])).toEqual([
      ['Entity', 'Company', undefined],
      ['Listing status', 'Listed', 'L'],
      ['Industry code', '17110', undefined],
      ['State', 'Maharashtra', 'MH'],
      ['Year of incorporation', '1973', undefined],
      ['Company type', 'Public company', 'PLC'],
      ['Registration number', '019786', undefined],
    ]);
  });

  it('never names an unresolved state, and marks it muted', () => {
    const f = field(one('U72900TN2019PTC010035'), 'state');
    expect(f).toMatchObject({ value: 'Not in our verified list', code: 'TN', muted: true });
  });

  it('marks an unknown class as unknown rather than guessing', () => {
    expect(field(one('U72900GJ2007XYZ105869'), 'class')).toMatchObject({
      value: 'Not in our list of known codes',
      code: 'XYZ',
      muted: true,
    });
  });

  it('flags a class meaning that rests on secondary sources (NPL)', () => {
    expect(field(one('U80901TG2010NPL070999'), 'class')?.note).toMatch(/secondary sources/);
    expect(field(one('L17110MH1973PLC019786'), 'class')?.note).not.toMatch(/secondary/);
  });

  it('uses the MoSPI wording for FTC', () => {
    expect(field(one('U72900UR2020FTC010765'), 'class')?.value).toBe(
      'Private limited foreign company incorporated in India',
    );
  });

  it('shows the AP recoding note', () => {
    expect(field(one('U99999AP1966PLC001119'), 'state')?.note).toMatch(/TG/);
  });

  it('shows the LLPIN fields explicitly, with nothing invented', () => {
    expect(displayFields(one('AAA-1234')).map((f) => [f.label, f.value])).toEqual([
      ['Entity', 'LLP'],
      ['Listing status', 'Not applicable'],
      ['State', 'Not encoded in LLPIN'],
      ['Year of incorporation', 'Not encoded in LLPIN'],
      ['Company type', 'LLP'],
    ]);
  });

  it('shows nothing for invalid input', () => {
    expect(displayFields(one('X32A02KA19Y5PLC02080O'))).toEqual([]);
    expect(displayFields(one('hello'))).toEqual([]);
  });
});

describe('summaryLine and headlineIssue', () => {
  it('summarises a valid CIN', () => {
    expect(summaryLine(one('L17110MH1973PLC019786'))).toBe(
      'Listed · Maharashtra · 1973 · Public company',
    );
  });

  it('summarises an unresolved state without naming it', () => {
    expect(summaryLine(one('U72900TN2019PTC010035'))).toBe(
      'Unlisted · State TN (not verified) · 2019 · Private company',
    );
  });

  it('summarises an LLPIN', () => {
    expect(summaryLine(one('AAA-1234'))).toBe('LLP · state and year not encoded');
  });

  it('shows the first error and how many more for invalid input', () => {
    expect(summaryLine(one('X32A02KA19Y5PLC02080O'))).toMatch(/^Position 1 .*\(\+3 more\)$/);
  });

  it('picks the most serious issue', () => {
    expect(headlineIssue(one('L01631ZZ2010PTC096843'))?.code).toBe('state_unrecognised');
    expect(headlineIssue(one('L01631KA2010PTC096843'))?.code).toBe('listed_private');
    expect(headlineIssue(one('l17110mh1973plc019786'))).toBeUndefined();
  });
});

describe('rowNote (collapsed-row explanation)', () => {
  it('explains an unverified state code, with its documented hint', () => {
    expect(rowNote(one('U72900UK2019PTC010035'))).toEqual({
      severity: 'review',
      text: 'State code UK is not in our verified list. MCA uses UR for Uttarakhand.',
    });
    expect(rowNote(one('U72900TN2019PTC010035'))).toEqual({
      severity: 'review',
      text: 'State code TN is not in our verified list.',
    });
  });

  it('explains an unknown class code and lists both reasons when both apply', () => {
    expect(rowNote(one('U74999MH2015XYZ123456'))?.text).toBe(
      'Class XYZ is not a known company class.',
    );
    expect(rowNote(one('U74999TN2015XYZ123456'))?.text).toBe(
      'State code TN is not in our verified list. Class XYZ is not a known company class.',
    );
  });

  it('shows the warning for Valid with notes (listed + private class, W1)', () => {
    expect(rowNote(one('L72900MH2010PTC012345'))).toEqual({
      severity: 'warning',
      text: 'Marked listed, but the class is private: private companies cannot list shares.',
    });
  });

  it('never names a state for an unverified code', () => {
    expect(rowNote(one('U72900TN2019PTC010035'))?.text).not.toMatch(/Tamil/i);
  });

  it('is empty for Valid and Invalid rows, and ignores info notes', () => {
    expect(rowNote(one('l17110mh1973plc019786'))).toBeNull();
    expect(rowNote(one('AAA-1234'))).toBeNull();
    expect(rowNote(one('X32A02KA19Y5PLC02080O'))).toBeNull();
  });
});

describe('segmentMeanings', () => {
  it('comes from the decoded result', () => {
    const d = one('U72900TN2019XYZ010035').decoded as CinDecoded;
    expect(segmentMeanings(d)).toMatchObject({
      listing: 'unlisted',
      state: 'not in verified list',
      class: 'unknown class code',
    });
  });
});

describe('describePositions', () => {
  it.each([
    [[], ''],
    [[4], 'position 4'],
    [[7, 8], 'positions 7–8'],
    [[1, 4, 11], 'positions 1, 4 and 11'],
  ])('%j → %s', (positions, text) => {
    expect(describePositions(positions)).toBe(text);
  });
});

describe('copyText', () => {
  it('includes status, fields, issues and the format-only disclaimer', () => {
    const text = copyText(one(' l17110 mh1973plc019786'));
    expect(text).toContain('L17110MH1973PLC019786 — Valid (line 1)');
    expect(text).toContain('As pasted: " l17110 mh1973plc019786"');
    expect(text).toContain('State: Maharashtra (MH)');
    expect(text).toContain('Note: Spaces removed');
    expect(text).toContain('not a confirmation of MCA records');
    expect(text).not.toMatch(/\b(active|registered)\b/i);
  });
});

describe('validIdentifiers', () => {
  it('returns unique valid identifiers (with or without notes) in input order', () => {
    const b = checkBatch(
      ['AAA-1234', 'bad', 'L01631KA2010PTC096843', 'aaa1234', 'U72900TN2019PTC010035'].join('\n'),
      { now: NOW },
    );
    if (!b.ok) throw new Error();
    expect(validIdentifiers(b.results)).toEqual(['AAA-1234', 'L01631KA2010PTC096843']);
  });
});

describe('examples', () => {
  const run = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id);
    const b = checkBatch(ex?.lines.join('\n') ?? '', { now: NOW });
    if (!b.ok) throw new Error();
    return b;
  };

  it('the CIN example is all valid CINs', () => {
    const b = run('cin');
    expect(b.summary).toMatchObject({ total: 6, valid: 6, cin: 6 });
  });

  it('the LLPIN example is all valid LLPINs', () => {
    expect(run('llpin').summary).toMatchObject({ total: 5, valid: 5, llpin: 5 });
  });

  it('the mixed example shows all four statuses and a duplicate', () => {
    const s = run('mixed').summary;
    expect(s.valid).toBeGreaterThan(0);
    expect(s.validWithNotes).toBeGreaterThan(0);
    expect(s.needsReview).toBeGreaterThan(0);
    expect(s.invalid).toBeGreaterThan(0);
    expect(s.duplicates).toBe(1);
    expect(s.unknown).toBeGreaterThan(0);
  });

  it('the mixed example demonstrates an embedded identifier, leading its row (E1)', () => {
    const r = run('mixed').results.find((x) => x.rawInput.startsWith('CIN: '));
    expect(r?.status).toBe('invalid');
    expect(r?.duplicateOf).toBeNull();
    expect(r && headlineIssue(r)?.code).toBe('embedded_identifier');
  });
});
