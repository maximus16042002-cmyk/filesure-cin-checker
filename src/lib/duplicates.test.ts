import { describe, expect, it } from 'vitest';
import { findDuplicates } from './duplicates';

describe('findDuplicates (B5)', () => {
  it('returns null for every first occurrence', () => {
    expect(
      findDuplicates([
        { line: 1, normalized: 'A' },
        { line: 2, normalized: 'B' },
      ]),
    ).toEqual([null, null]);
  });

  it('points every later occurrence at the first line', () => {
    expect(
      findDuplicates([
        { line: 3, normalized: 'A' },
        { line: 5, normalized: 'B' },
        { line: 9, normalized: 'A' },
        { line: 12, normalized: 'A' },
      ]),
    ).toEqual([null, null, 3, 3]);
  });

  it('handles an empty list', () => {
    expect(findDuplicates([])).toEqual([]);
  });
});
