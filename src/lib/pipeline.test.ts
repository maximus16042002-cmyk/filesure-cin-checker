import { describe, expect, it } from 'vitest';
import { MAX_ENTRIES } from './messages';
import { checkBatch, checkIdentifier } from './pipeline';
import type { BatchOutcome, CheckResult } from './types';

const NOW = new Date('2026-12-04T06:30:00Z');
const one = (raw: string, now = NOW) => checkIdentifier(raw, 1, { now });
const ok = (outcome: BatchOutcome) => {
  if (!outcome.ok) throw new Error(outcome.error.message);
  return outcome;
};
const codes = (r: CheckResult) => r.issues.map((i) => i.code);

describe('checkIdentifier: statuses (§4)', () => {
  it('valid CIN', () => {
    const r = one('L17110MH1973PLC019786');
    expect(r).toMatchObject({ kind: 'cin', status: 'valid', issues: [], duplicateOf: null });
    expect(r.decoded).toMatchObject({ entity: 'company', stateName: 'Maharashtra' });
  });

  it('info notes do not change the status (T14, T15, T16)', () => {
    for (const raw of [
      'L32102 KA1945 PLC020800',
      '  l32102ka1945plc020800  ',
      'L32102KA1945\u200BPLC020800',
    ]) {
      const r = one(raw);
      expect(r.status).toBe('valid');
      expect(r.normalized).toBe('L32102KA1945PLC020800');
      expect(r.rawInput).toBe(raw);
      expect(r.issues.every((i) => i.severity === 'info')).toBe(true);
      expect(r.issues.length).toBeGreaterThan(0);
    }
  });

  it('semantic warning gives valid_with_notes (T27)', () => {
    const r = one('L01631KA2010PTC096843');
    expect(r.status).toBe('valid_with_notes');
    expect(codes(r)).toEqual(['listed_private']);
  });

  it('unrecognised state gives needs_review with the rest decoded (T41)', () => {
    const r = one('U72900TN2019PTC010035');
    expect(r.status).toBe('needs_review');
    expect(r.decoded).toMatchObject({ stateCode: 'TN', stateName: null, year: 2019 });
  });

  it('needs_review outranks a warning', () => {
    const r = one('L01631ZZ2010PTC096843');
    expect(r.status).toBe('needs_review');
    expect(codes(r)).toEqual(['state_unrecognised', 'listed_private']);
  });

  it('structural errors give invalid, with no decoded fields and no review issues', () => {
    const r = one('X32A02ZZ19Y5XYZ02080O');
    expect(r.status).toBe('invalid');
    expect(r.decoded).toBeNull();
    expect(r.issues.every((i) => i.severity === 'error')).toBe(true);
  });

  it('future year is invalid; the same CIN becomes valid when the year starts in India (T25, T26)', () => {
    expect(one('U72900UR2027PTC010035').status).toBe('invalid');
    expect(one('U72900UR2027PTC010035', new Date('2026-12-31T19:00:00Z')).status).toBe('valid');
  });
});

describe('checkIdentifier: LLPIN', () => {
  it('valid LLPIN: entity LLP, nothing else decoded (T10, L4)', () => {
    const r = one('AAA-1234');
    expect(r).toMatchObject({ kind: 'llpin', status: 'valid', decoded: { entity: 'llp' } });
    expect(Object.keys(r.decoded ?? {})).toEqual(['entity']);
  });

  it('hyphenless LLPIN: normalised, note, raw kept (T12)', () => {
    const r = one('AAA0293');
    expect(r).toMatchObject({ status: 'valid', normalized: 'AAA-0293', rawInput: 'AAA0293' });
    expect(codes(r)).toEqual(['hyphen_inserted']);
  });

  it('en dash LLPIN: valid with a note (T13)', () => {
    expect(one('AAA\u20130293')).toMatchObject({ status: 'valid', normalized: 'AAA-0293' });
  });

  it('lowercase LLPIN with spaces is valid with notes', () => {
    const r = one(' aaa - 0293 ');
    expect(r).toMatchObject({ status: 'valid', normalized: 'AAA-0293' });
    expect(codes(r)).toEqual(['spaces_removed', 'uppercased']);
  });

  it('Cyrillic lookalike LLPIN is invalid and not converted (T19)', () => {
    const r = one('\u0410\u0410\u0410-0293');
    expect(r).toMatchObject({
      kind: 'llpin',
      status: 'invalid',
      normalized: '\u0410\u0410\u0410-0293',
    });
    expect(r.issues[0].message).toContain('non-Latin character');
    expect(r.issues[0].positions).toEqual([1, 2, 3]);
  });
});

describe('checkIdentifier: unrecognised input', () => {
  // Newlines are the only separator (P1). Two identifiers joined by any other character stay one
  // entry and are rejected with a message saying to enter one identifier per line.
  const CIN = 'L32102KA1945PLC020800';
  const CIN2 = 'U72900GJ2007PLC105869';
  const LLPIN = 'AAA-1234';
  it.each([
    ['CIN,CIN', `${CIN},${CIN2}`, "','"],
    ['CIN;LLPIN', `${CIN};${LLPIN}`, "';'"],
    ['CIN<tab>LLPIN', `${CIN}\t${LLPIN}`, 'a tab'],
    ['CIN|LLPIN', `${CIN}|${LLPIN}`, "'|'"],
  ])('%s is one invalid entry, never split (T17)', (_label, line, named) => {
    const b = ok(checkBatch(line, { now: NOW }));
    expect(b.results).toHaveLength(1);
    const [r] = b.results;
    expect(r).toMatchObject({ line: 1, rawInput: line, kind: 'unknown', status: 'invalid' });
    // The specific separator error comes before the generic length error (E2).
    expect(codes(r)).toEqual(['multiple_per_line', 'unrecognised_format']);
    const perLine = r.issues[0];
    expect(perLine.positions).toEqual([22]);
    expect(perLine.message).toContain(`Contains ${named} at position 22`);
    expect(perLine.message).toContain('Enter one identifier per line');
  });

  it('the same identifiers on separate lines are two valid entries', () => {
    const b = ok(checkBatch(`${CIN}\n${LLPIN}`, { now: NOW }));
    expect(b.results.map((r) => r.status)).toEqual(['valid', 'valid']);
  });

  it.each(['<script>alert(1)</script>', '😀😀😀', 'x'.repeat(10_000)])(
    'hostile or odd input is invalid without crashing (T37)',
    (raw) => {
      const r = one(raw);
      expect(r.status).toBe('invalid');
      expect(r.rawInput).toBe(raw);
    },
  );

  it.each([20, 22])('%i characters: expected 21 (T20)', (n) => {
    const r = one('L17110MH1973PLC019786'.padEnd(n, '0').slice(0, n));
    expect(r.issues[0].message).toContain(`got ${n} characters`);
  });
});

describe('error positions: normalised and raw', () => {
  it('maps CIN positions back to the pasted text after trimming and space removal', () => {
    // Raw: 2 leading spaces, and a space after the industry code. 'O' is raw position 24.
    const r = one('  L17110 MH1973PLC01978O');
    const [issue] = r.issues;
    expect(issue).toMatchObject({ code: 'cin_registration', positions: [21], rawPositions: [24] });
    expect(issue.message).toContain('at position 21');
  });

  it('positions and rawPositions match when nothing was cleaned up', () => {
    const [issue] = one('X32A02KA19Y5PLC02080O').issues;
    expect(issue.rawPositions).toEqual(issue.positions);
  });

  it('maps an LLPIN error back past a removed zero-width space', () => {
    const r = one('A\u200BAA-12A4');
    const digits = r.issues.find((i) => i.code === 'llpin_digits');
    expect(digits).toMatchObject({ positions: [7], rawPositions: [8] });
  });

  it('maps the separator positions back to the raw line', () => {
    const r = one(' L32102KA1945PLC020800,AAA-1234');
    expect(r.issues[0]).toMatchObject({
      code: 'multiple_per_line',
      positions: [22],
      rawPositions: [23],
    });
  });

  it('counts an emoji as one raw position', () => {
    const [issue] = one('😀L17110MH1973PLC01978').issues;
    expect(issue).toMatchObject({ code: 'cin_listing', positions: [1], rawPositions: [1] });
  });

  it('info notes carry no positions', () => {
    for (const note of one(' l17110 mh1973plc019786').issues) {
      expect(note.positions).toBeUndefined();
      expect(note.rawPositions).toBeUndefined();
    }
  });
});

describe('year boundaries through the full pipeline', () => {
  it('0000 is invalid; 0001 and 1850 are valid', () => {
    expect(one('L32102KA0000PLC020800')).toMatchObject({ status: 'invalid' });
    expect(codes(one('L32102KA0000PLC020800'))).toEqual(['cin_year_zero']);
    expect(one('L32102KA0001PLC020800').status).toBe('valid');
    expect(one('L32102KA1850PLC020800').status).toBe('valid');
  });

  it('the current IST year is valid and the next year is invalid', () => {
    expect(one('U72900UR2026PTC010035').status).toBe('valid');
    expect(one('U72900UR2027PTC010035').status).toBe('invalid');
  });
});

describe('messages never claim registration or activity', () => {
  it('no message says active, exists or registered', () => {
    const inputs = [
      'L17110MH1973PLC019786',
      'L01631KA2010PTC096843',
      'U72900UK2019PTC010035',
      'U72900GJ2007SCG105869',
      'X32A02KA19Y5PLC02080O',
      'AA-12345',
      'aaa0293',
      'hello',
    ];
    for (const raw of inputs) {
      for (const issue of one(raw).issues) {
        expect(issue.message).not.toMatch(/\b(active|exists|registered)\b/i);
      }
    }
  });
});

describe('checkBatch (§7)', () => {
  it('empty input gives an empty, successful batch', () => {
    const b = ok(checkBatch('', { now: NOW }));
    expect(b.results).toEqual([]);
    expect(b.summary.total).toBe(0);
  });

  it('whitespace-only input gives an empty batch', () => {
    expect(ok(checkBatch('  \n\n\t\n', { now: NOW })).results).toEqual([]);
  });

  it('keeps original line numbers around blank lines (T29)', () => {
    const b = ok(checkBatch('\nAAA-1234\n\n   \nL17110MH1973PLC019786\n', { now: NOW }));
    expect(b.results.map((r) => r.line)).toEqual([2, 5]);
  });

  it('flags duplicates after normalisation, including case and hyphen differences (T28, B5)', () => {
    const text = [
      'L17110MH1973PLC019786',
      'AAA-0293',
      'l17110mh1973plc019786',
      'AAA0293',
      'L17110MH1973PLC019786',
    ].join('\n');
    const b = ok(checkBatch(text, { now: NOW }));
    expect(b.results.map((r) => r.duplicateOf)).toEqual([null, null, 1, 2, 1]);
    expect(b.summary.duplicates).toBe(3);
  });

  it('flags duplicates of invalid entries too', () => {
    const b = ok(checkBatch('hello\n\nHELLO', { now: NOW }));
    expect(b.results.map((r) => r.duplicateOf)).toEqual([null, 1]);
    expect(b.results[1].status).toBe('invalid');
  });

  it('counts statuses and kinds over the whole batch', () => {
    const text = [
      'L17110MH1973PLC019786', // valid
      'L01631KA2010PTC096843', // valid_with_notes
      'U72900ZZ2019PTC010035', // needs_review
      'X32A02KA19Y5PLC02080O', // invalid
      'AAA-1234', // valid LLPIN
      'nonsense', // 8 characters with letters: an LLPIN attempt, invalid
      '12', // invalid, unknown
    ].join('\n');
    const b = ok(checkBatch(text, { now: NOW }));
    expect(b.summary).toEqual({
      total: 7,
      valid: 2,
      validWithNotes: 1,
      needsReview: 1,
      invalid: 3,
      duplicates: 0,
      cin: 4,
      llpin: 2,
      unknown: 1,
    });
  });

  function mixedLines(n: number): string[] {
    const pool = [
      'L17110MH1973PLC019786',
      'U72900UR2019PTC010035',
      'AAA-1234',
      'X32A02KA19Y5PLC02080O',
      'U72900TN2019PTC010035',
    ];
    return Array.from({ length: n }, (_, i) => pool[i % pool.length]);
  }

  it('processes exactly 500 mixed entries (T30)', () => {
    const b = ok(checkBatch(mixedLines(500).join('\n'), { now: NOW }));
    expect(b.results).toHaveLength(500);
    expect(b.results[499].line).toBe(500);
  });

  it('counts 500 entries + 300 blank lines as 500 (T31)', () => {
    const lines = mixedLines(500).flatMap((l, i) => (i < 300 ? [l, ''] : [l]));
    const b = ok(checkBatch(lines.join('\n'), { now: NOW }));
    expect(b.results).toHaveLength(500);
    expect(b.results[499].line).toBe(800);
  });

  it(`accepts exactly ${MAX_ENTRIES} entries quickly (T32)`, () => {
    const start = performance.now();
    const b = ok(checkBatch(mixedLines(MAX_ENTRIES).join('\n'), { now: NOW }));
    const ms = performance.now() - start;
    expect(b.results).toHaveLength(MAX_ENTRIES);
    expect(ms).toBeLessThan(1000);
  });

  it(`rejects ${MAX_ENTRIES + 1} entries without processing any (T33, B2)`, () => {
    const outcome = checkBatch(mixedLines(MAX_ENTRIES + 1).join('\n'), { now: NOW });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.error).toMatchObject({ code: 'too_many_entries', count: 5001, cap: 5000 });
    expect(outcome.error.message).toContain('5,001');
    expect(outcome.error.message).toContain('5,000');
    expect(outcome).not.toHaveProperty('results');
  });

  it('blank lines do not count towards the cap', () => {
    const lines = mixedLines(MAX_ENTRIES).flatMap((l) => [l, '   ']);
    expect(checkBatch(lines.join('\n'), { now: NOW }).ok).toBe(true);
  });
});
