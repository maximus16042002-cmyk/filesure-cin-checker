/**
 * The fixed layout of a 21-character CIN (docs/VALIDATION_RULES.md §5.1).
 * Positions are 1-based and inclusive, matching how error messages describe them.
 *
 * This file only describes *where* each field sits. Validation and decoding
 * arrive in R2 and will reuse this layout.
 */
export type CinFieldKey = 'listing' | 'industry' | 'state' | 'year' | 'class' | 'registration';

export interface CinField {
  key: CinFieldKey;
  label: string;
  start: number;
  end: number;
}

export const CIN_LENGTH = 21;

export const CIN_FIELDS: readonly CinField[] = [
  { key: 'listing', label: 'Listing', start: 1, end: 1 },
  { key: 'industry', label: 'Industry code', start: 2, end: 6 },
  { key: 'state', label: 'State', start: 7, end: 8 },
  { key: 'year', label: 'Year', start: 9, end: 12 },
  { key: 'class', label: 'Company class', start: 13, end: 15 },
  { key: 'registration', label: 'Registration no.', start: 16, end: 21 },
];

/** Splits a 21-character string into its six fields. Does not validate content. */
export function splitCin(value: string): Record<CinFieldKey, string> {
  if (value.length !== CIN_LENGTH) {
    throw new RangeError(`Expected ${CIN_LENGTH} characters, got ${value.length}`);
  }
  return Object.fromEntries(
    CIN_FIELDS.map((f) => [f.key, value.slice(f.start - 1, f.end)]),
  ) as Record<CinFieldKey, string>;
}
