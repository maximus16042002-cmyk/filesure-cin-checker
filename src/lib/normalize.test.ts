import { describe, expect, it } from 'vitest';
import { normalize } from './normalize';

const codes = (raw: string) => normalize(raw).notes.map((n) => n.code);

describe('normalize (P2–P8, L2, L3)', () => {
  it('leaves a clean identifier untouched, with no notes', () => {
    expect(normalize('L17110MH1973PLC019786')).toMatchObject({
      normalized: 'L17110MH1973PLC019786',
      notes: [],
    });
  });

  it('trims leading and trailing whitespace silently (P2)', () => {
    expect(normalize('  \tAAA-1234 \t ')).toMatchObject({ normalized: 'AAA-1234', notes: [] });
  });

  describe('rawPositions: where each normalised character came from', () => {
    it('is 1..n when nothing changes', () => {
      expect(normalize('AAA-1234').rawPositions).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('skips trimmed, removed and invisible characters', () => {
      // raw:  ' ', ' ', 'a', 'a', ' ', 'a', '-', '1', ZWSP, '2', '3', '4', ' '
      const r = normalize('  aa a-1\u200B234 ');
      expect(r.normalized).toBe('AAA-1234');
      expect(r.rawPositions).toEqual([3, 4, 6, 7, 8, 10, 11, 12]);
    });

    it('has null for the hyphen we insert (L2)', () => {
      expect(normalize('AAA0293').rawPositions).toEqual([1, 2, 3, null, 4, 5, 6, 7]);
    });

    it('keeps the position of a replaced dash (L3)', () => {
      expect(normalize('AAA\u20130293').rawPositions).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('counts characters, so an emoji is one position', () => {
      expect(normalize('😀 A').rawPositions).toEqual([1, 3]);
    });
  });

  it('removes internal spaces with a note (P4, T14)', () => {
    const r = normalize('L32102 KA1945 PLC020800');
    expect(r.normalized).toBe('L32102KA1945PLC020800');
    expect(codes('L32102 KA1945 PLC020800')).toEqual(['spaces_removed']);
    expect(r.notes[0]).toMatchObject({ severity: 'info', rule: 'P4', message: 'Spaces removed' });
  });

  it.each([
    ['zero-width space', '\u200B'],
    ['zero-width non-joiner', '\u200C'],
    ['zero-width joiner', '\u200D'],
    ['BOM', '\uFEFF'],
    ['no-break space', '\u00A0'],
  ])('removes an internal %s with a note (P5, T16)', (_name, ch) => {
    const r = normalize(`L32102KA1945${ch}PLC020800`);
    expect(r.normalized).toBe('L32102KA1945PLC020800');
    expect(r.notes.map((n) => n.code)).toEqual(['invisible_removed']);
  });

  it.each([
    ['leading BOM', 'BOM_L17110MH1973PLC019786'],
    ['trailing BOM', 'L17110MH1973PLC019786BOM_'],
    ['leading NBSP', 'NBSP_L17110MH1973PLC019786'],
    ['trailing NBSP', 'L17110MH1973PLC019786NBSP_'],
    ['NBSP and BOM at both ends', 'BOM_NBSP_L17110MH1973PLC019786NBSP_BOM_'],
  ])('removes a %s and keeps the P5 note', (_name, template) => {
    const raw = template.replaceAll('BOM_', '\uFEFF').replaceAll('NBSP_', '\u00A0');
    const r = normalize(raw);
    expect(r.normalized).toBe('L17110MH1973PLC019786');
    expect(r.notes).toMatchObject([{ code: 'invisible_removed', rule: 'P5', severity: 'info' }]);
  });

  it('trims ordinary spaces at the ends silently but notes an NBSP among them', () => {
    const r = normalize(' \u00A0 AAA-1234 ');
    expect(r.normalized).toBe('AAA-1234');
    expect(r.notes.map((n) => n.code)).toEqual(['invisible_removed']);
    expect(r.rawPositions).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('uppercases ASCII letters with a note (P6, T15)', () => {
    const r = normalize('  l32102ka1945plc020800  ');
    expect(r.normalized).toBe('L32102KA1945PLC020800');
    expect(r.notes.map((n) => n.code)).toEqual(['uppercased']);
  });

  it('reports several normalisations together, in order', () => {
    expect(codes('l32102 ka1945\u200Bplc020800')).toEqual([
      'spaces_removed',
      'invisible_removed',
      'uppercased',
    ]);
  });

  it('never converts Unicode lookalikes (P7, T19)', () => {
    // Cyrillic capital A (U+0410) and small a (U+0430) are left exactly as they are.
    expect(normalize('\u0410\u0410\u0410-0293').normalized).toBe('\u0410\u0410\u0410-0293');
    expect(normalize('\u0430\u0430\u0430-0293').normalized).toBe('\u0430\u0430\u0430-0293');
    // Full-width L (U+FF2C) and l (U+FF4C) are not converted either.
    expect(normalize('\uFF2C17110MH1973PLC019786').normalized).toBe('\uFF2C17110MH1973PLC019786');
    expect(normalize('\uFF4C17110MH1973PLC019786').normalized).toBe('\uFF4C17110MH1973PLC019786');
    expect(codes('\u0430\u0430\u0430-0293')).toEqual([]);
  });

  it('leaves internal tabs and punctuation in place (P8)', () => {
    expect(normalize('L17110MH1973\tPLC019786').normalized).toBe('L17110MH1973\tPLC019786');
    expect(normalize('A,B;C.D-E').normalized).toBe('A,B;C.D-E');
  });

  it('inserts a hyphen in a hyphenless LLPIN, with a note (L2, T12)', () => {
    const r = normalize('AAA0293');
    expect(r.normalized).toBe('AAA-0293');
    expect(r.notes).toMatchObject([{ code: 'hyphen_inserted', rule: 'L2', severity: 'info' }]);
  });

  it('inserts the hyphen after uppercasing', () => {
    expect(normalize('aaa0293').normalized).toBe('AAA-0293');
    expect(codes('aaa0293')).toEqual(['uppercased', 'hyphen_inserted']);
  });

  it.each([
    ['en dash', 'AAA\u20130293'],
    ['em dash', 'AAA\u20140293'],
  ])('replaces an %s in an LLPIN with a hyphen, with a note (L3, T13)', (_name, raw) => {
    const r = normalize(raw);
    expect(r.normalized).toBe('AAA-0293');
    expect(r.notes).toMatchObject([{ code: 'dash_replaced', rule: 'L3' }]);
  });

  it('does not insert a hyphen or replace dashes in things that are not LLPIN-shaped', () => {
    expect(normalize('AAAA0293').normalized).toBe('AAAA0293');
    expect(normalize('AA\u201312345').normalized).toBe('AA\u201312345');
    expect(normalize('L17110MH1973\u2013LC019786').normalized).toBe('L17110MH1973\u2013LC019786');
  });

  it('does not treat a tab as a space to remove', () => {
    expect(codes('AAA\t1234')).toEqual([]);
  });
});
