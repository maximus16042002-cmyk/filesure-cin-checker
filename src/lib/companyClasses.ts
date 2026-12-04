/**
 * CIN company class codes (positions 13–15) and the "Company type" shown for each.
 * Mirrors docs/VALIDATION_RULES.md §5.4. The list is not exhaustive: any other code is
 * reported as Needs review, never guessed. To add a code, add it here and in §5.4 with evidence.
 */

export interface CompanyClass {
  label: string;
  /** Evidence tier from §1: A = government source, B = secondary sources only. */
  tier: 'A' | 'B';
  /** Private-type classes trigger warning W1 when the CIN is marked listed (§5.5). */
  privateType: boolean;
}

export const COMPANY_CLASSES: Readonly<Record<string, CompanyClass>> = {
  PLC: { label: 'Public company', tier: 'A', privateType: false },
  PTC: { label: 'Private company', tier: 'A', privateType: true },
  OPC: { label: 'One Person Company', tier: 'A', privateType: true },
  FTC: {
    label: 'Private company — subsidiary of a foreign company',
    tier: 'A',
    privateType: true,
  },
  FLC: {
    label: 'Public company — subsidiary of a foreign company',
    tier: 'A',
    privateType: false,
  },
  NPL: { label: 'Section 8 company (not-for-profit)', tier: 'A', privateType: false },
  GOI: { label: 'Government company (Central)', tier: 'A', privateType: false },
  SGC: { label: 'Government company (State)', tier: 'A', privateType: false },
  GAP: { label: 'Public company limited by guarantee', tier: 'B', privateType: false },
  GAT: { label: 'Private company limited by guarantee', tier: 'B', privateType: true },
  ULL: { label: 'Public company with unlimited liability', tier: 'B', privateType: false },
  ULT: { label: 'Private company with unlimited liability', tier: 'B', privateType: true },
};

export function lookupClass(code: string): CompanyClass | null {
  return Object.hasOwn(COMPANY_CLASSES, code) ? COMPANY_CLASSES[code] : null;
}
