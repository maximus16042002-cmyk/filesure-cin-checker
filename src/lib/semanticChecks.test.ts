import { describe, expect, it } from 'vitest';
import { decodeCin } from './decodeCin';
import { semanticChecks } from './semanticChecks';

const warn = (cin: string) => semanticChecks(decodeCin(cin));

describe('semanticChecks (§5.5)', () => {
  it.each(['PTC', 'OPC', 'GAT', 'ULT', 'FTC'])('W1: L with private-type class %s', (cls) => {
    expect(warn(`L01631KA2010${cls}096843`)).toEqual([
      {
        code: 'listed_private',
        severity: 'warning',
        rule: 'W1',
        message: 'Marked listed, but private companies cannot list shares. Verify on MCA.',
        positions: [1, 13, 14, 15],
      },
    ]);
  });

  it.each(['PLC', 'FLC', 'NPL', 'GOI', 'SGC', 'GAP', 'ULL', 'XYZ'])(
    'no W1 for L with %s',
    (cls) => {
      expect(warn(`L01631KA2010${cls}096843`)).toEqual([]);
    },
  );

  it('no warning for U + PLC (normal, e.g. Reliance Jio)', () => {
    expect(warn('U72900GJ2007PLC105869')).toEqual([]);
  });

  it('no warning for TG or LH with an old year (recoding is documented)', () => {
    expect(warn('U80901TG1995PTC019234')).toEqual([]);
    expect(warn('U31102LH1985PLC000747')).toEqual([]);
  });

  it('W2 is not active: no warning for OPC before 2014 (A4 open)', () => {
    expect(warn('U72900UR2010OPC011758')).toEqual([]);
  });
});
