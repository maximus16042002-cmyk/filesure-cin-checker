import { describe, expect, it } from 'vitest';
import { findEmbedded } from './embedded';
import { checkIdentifier } from './pipeline';
import type { CheckResult } from './types';

const NOW = new Date('2026-06-01T12:00:00+05:30');
const check = (raw: string) => checkIdentifier(raw, 1, { now: NOW });
const codes = (r: CheckResult) => r.issues.filter((i) => i.severity === 'error').map((i) => i.code);
const embedded = (r: CheckResult) => r.issues.find((i) => i.code === 'embedded_identifier');

describe('embedded identifiers (E1)', () => {
  it('explains a label before a CIN, with exact positions', () => {
    const r = check('CIN: L17110MH1973PLC019786');
    expect(r.status).toBe('invalid');
    expect(r.normalized).toBe('CIN:L17110MH1973PLC019786');
    expect(codes(r)).toEqual(['embedded_identifier', 'unrecognised_format']);
    expect(embedded(r)).toMatchObject({ positions: [1, 2, 3, 4], rawPositions: [1, 2, 3, 4] });
    expect(embedded(r)!.message).toBe(
      "Extra characters around what looks like a CIN: 'CIN:' before it (positions 1–4). Remove them and check again; nothing was removed automatically. The CIN-shaped part is L17110MH1973PLC019786.",
    );
  });

  it('treats a removed space as a boundary', () => {
    const r = check('CIN L17110MH1973PLC019786');
    expect(r.normalized).toBe('CINL17110MH1973PLC019786');
    expect(embedded(r)).toMatchObject({ positions: [1, 2, 3], rawPositions: [1, 2, 3] });
  });

  it('reports quotes on both sides', () => {
    const r = check('"L17110MH1973PLC019786"');
    expect(embedded(r)).toMatchObject({ positions: [1, 23], rawPositions: [1, 23] });
    expect(embedded(r)!.message).toContain(
      `'"' before it (position 1) and '"' after it (position 23)`,
    );
  });

  it('finds an LLPIN in brackets or after a label, lower case included', () => {
    expect(embedded(check('(AAA-1234)'))).toMatchObject({ positions: [1, 10] });
    const r = check('LLPIN: aaa-1234');
    expect(embedded(r)!.message).toContain('The LLPIN-shaped part is AAA-1234.');
    expect(embedded(r)).toMatchObject({ positions: [1, 2, 3, 4, 5, 6] });
  });

  it('maps positions to the raw line around removed characters and emoji', () => {
    const zwsp = check('L17110MH1973PLC019786\u200B,');
    expect(embedded(zwsp)).toMatchObject({ positions: [22], rawPositions: [23] });
    const emoji = check('😀 L17110MH1973PLC019786');
    expect(embedded(emoji)).toMatchObject({ positions: [1], rawPositions: [1] });
    expect(embedded(emoji)!.message).toContain('1 character before it (position 1)');
  });

  it('never repairs or decodes: the original input is kept as pasted', () => {
    const r = check('  CIN: L17110MH1973PLC019786 ');
    expect(r.rawInput).toBe('  CIN: L17110MH1973PLC019786 ');
    expect(r.decoded).toBeNull();
    expect(r.kind).toBe('unknown');
  });

  it.each([
    ['an extra digit (which character is wrong is unknown)', 'L17110MH1973PLC0197866'],
    ['a letter glued to the front', 'XL17110MH1973PLC019786'],
    ['a longer hyphenated code', 'AAA-1234-5678'],
    ['an LLPIN shape inside a longer word', 'ABCD-12345'],
    ['arbitrary text', 'HELLO WORLD'],
    ['a malformed CIN with a label', 'CIN: L17110MH1973PLC01978'],
    ['two identifiers on one line', 'L17110MH1973PLC019786 AAA-1234'],
  ])('no false positive for %s', (_label, raw) => {
    expect(embedded(check(raw))).toBeUndefined();
  });

  it('a whole identifier is not "embedded"', () => {
    expect(findEmbedded('AAA-1234', [1, 2, 3, 4, 5, 6, 7, 8])).toBeNull();
  });

  it('long extra text is counted, not quoted', () => {
    const r = check(`L17110MH1973PLC019786 / ${'x'.repeat(30)}`);
    expect(embedded(r)!.message).toContain('31 characters after it (positions 22–52)');
  });
});

describe('error precedence (E2)', () => {
  it('a trailing comma is explained before the length error', () => {
    const r = check('L17110MH1973PLC019786,');
    expect(codes(r)).toEqual(['embedded_identifier', 'multiple_per_line', 'unrecognised_format']);
    expect(r.issues[0].message).toContain("',' after it (position 22)");
    expect(r.issues[1]).toMatchObject({ positions: [22], rawPositions: [22] });
  });

  it('two identifiers with a comma lead with the one-per-line error', () => {
    const r = check('L32102KA1945PLC020800,U72900GJ2007PLC105869');
    expect(codes(r)).toEqual(['multiple_per_line', 'unrecognised_format']);
  });

  it('a value with nothing more specific keeps the length error alone', () => {
    expect(codes(check('L17110MH1973PLC01978'))).toEqual(['unrecognised_format']);
  });

  it('a CIN tab name row names the embedded CIN and the tab', () => {
    const r = check('L17110MH1973PLC019786\tReliance');
    expect(codes(r)).toEqual(['embedded_identifier', 'multiple_per_line', 'unrecognised_format']);
    expect(r.issues[1].message).toContain('a tab at position 22');
  });
});
