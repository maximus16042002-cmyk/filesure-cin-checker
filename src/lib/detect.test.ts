import { describe, expect, it } from 'vitest';
import { detect, unrecognisedIssues } from './detect';

describe('detect (§3)', () => {
  it.each(['AAA-1234', 'AAA1234', 'ZZZ-0000'])('%s is an LLPIN', (v) => {
    expect(detect(v)).toBe('llpin');
  });

  it('a 21-character value is a CIN, even when malformed', () => {
    expect(detect('L17110MH1973PLC019786')).toBe('cin');
    expect(detect('X32A02KA19Y5PLC02080O')).toBe('cin');
    expect(detect('L17110MH1973\tLC019786')).toBe('cin');
  });

  it('counts characters, not UTF-16 code units', () => {
    // 20 ASCII characters + one emoji = 21 characters (but 22 UTF-16 code units).
    expect(detect('L17110MH1973PLC01978😀')).toBe('cin');
  });

  it.each(['AA-12345', 'AAAA-123', '123-ABCD', 'AAA-12A4', 'AAA-123', '\u0410\u0410\u0410-0293'])(
    '%s (7 or 8 characters with a letter) is an LLPIN attempt',
    (v) => {
      expect(detect(v)).toBe('llpin');
    },
  );

  it.each(['', '1234567', '12345678', 'L17110MH1973PLC01978', 'L17110MH1973PLC0197860', 'HELLO'])(
    '%s is unrecognised',
    (v) => {
      expect(detect(v)).toBe('unknown');
    },
  );
});

describe('unrecognisedIssues', () => {
  it('states the expected formats and the actual length (T20)', () => {
    const [issue] = unrecognisedIssues('L17110MH1973PLC01978');
    expect(issue).toMatchObject({ code: 'unrecognised_format', severity: 'error' });
    expect(issue.message).toBe(
      'Expected a 21-character CIN or an LLPIN like AAA-1234; got 20 characters.',
    );
    expect(unrecognisedIssues('L17110MH1973PLC0197860')[0].message).toContain('got 22 characters');
  });

  it('tells the user to put one identifier per line when a separator is present (T17)', () => {
    const issues = unrecognisedIssues('L32102KA1945PLC020800,U72900GJ2007PLC105869');
    // Specific first, generic length error last (E2).
    expect(issues.map((i) => i.code)).toEqual(['multiple_per_line', 'unrecognised_format']);
    expect(issues[1].message).toContain('got 43 characters');
    expect(issues[0]).toMatchObject({ positions: [22] });
    expect(issues[0].message).toBe(
      "Contains ',' at position 22. Enter one identifier per line: only new lines separate identifiers.",
    );
  });

  it('points at every occurrence of the separator', () => {
    const [issue] = unrecognisedIssues('A,B,C');
    expect(issue.positions).toEqual([2, 4]);
    expect(issue.message).toContain("',' at positions 2, 4");
  });

  it('names the first separator found, including a tab', () => {
    expect(unrecognisedIssues('ABC;DEF;GHI')[0].message).toContain("';'");
    expect(
      unrecognisedIssues('L17110MH1973PLC019786\tReliance').find(
        (i) => i.code === 'multiple_per_line',
      )!.message,
    ).toContain('a tab');
  });

  it('copes with very long lines and emoji without listing every character (T37)', () => {
    const long = 'x'.repeat(10_000);
    const issues = unrecognisedIssues(long);
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toContain('got 10000 characters');
    expect(unrecognisedIssues('😀')[0].message).toContain('got 1 character.');
  });
});
