import { describe, expect, it } from 'vitest';
import fixtures from '../../fixtures/identifiers.json';
import { CIN_FIELDS, CIN_LENGTH, splitCin } from './cinLayout';

describe('CIN layout', () => {
  it('covers positions 1–21 exactly once, in order, with no gaps', () => {
    let next = 1;
    for (const field of CIN_FIELDS) {
      expect(field.start).toBe(next);
      expect(field.end).toBeGreaterThanOrEqual(field.start);
      next = field.end + 1;
    }
    expect(next - 1).toBe(CIN_LENGTH);
  });

  it('splits the assignment example into its six fields', () => {
    expect(splitCin('L17110MH1973PLC019786')).toEqual({
      listing: 'L',
      industry: '17110',
      state: 'MH',
      year: '1973',
      class: 'PLC',
      registration: '019786',
    });
  });

  it('rejects strings that are not 21 characters', () => {
    expect(() => splitCin('L17110MH1973PLC01978')).toThrow(RangeError);
  });

  it('every real (non-synthetic) CIN fixture is 21 characters and splits cleanly', () => {
    const real = fixtures.cin.filter((f) => f.tier !== 'synthetic');
    expect(real.length).toBeGreaterThan(20);
    for (const f of real) {
      expect(f.id).toHaveLength(CIN_LENGTH);
      expect(splitCin(f.id).state).toMatch(/^[A-Z]{2}$/);
    }
  });
});
