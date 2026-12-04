/**
 * CIN company class codes (positions 13–15) and the "Company type" shown for each.
 * Mirrors docs/VALIDATION_RULES.md §5.4. The list is not exhaustive: any other code is
 * reported as Needs review, never guessed. To add a code, add it here and in §5.4 with evidence.
 */

/** Evidence tier from rules §1: A = government source, B = secondary sources only. */
export type Tier = 'A' | 'B';

export interface CompanyClass {
  label: string;
  /**
   * Confidence, kept separately for the code and its meaning:
   * - code: is this exact 3-letter spelling attested in a government source or a real CIN?
   * - meaning: is the label we show backed by a government source?
   */
  confidence: { code: Tier; meaning: Tier };
  /** Short evidence summary, shown in the detail view. */
  evidence: string;
  /** Private-type classes trigger warning W1 when the CIN is marked listed (§5.5). */
  privateType: boolean;
}

export const COMPANY_CLASSES: Readonly<Record<string, CompanyClass>> = {
  PLC: {
    label: 'Public company',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MoSPI (S2) examples; MCA master data class "Public"',
    privateType: false,
  },
  PTC: {
    label: 'Private company',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MCA master data class "Private"',
    privateType: true,
  },
  OPC: {
    label: 'One Person Company',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MCA master data class "One Person Company"',
    privateType: true,
  },
  // Labels for FTC and FLC are MoSPI's own wording: ASI Instruction Manual 2023–24, §3.3.3 (S3).
  FTC: {
    label: 'Private limited foreign company incorporated in India',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MoSPI ASI manual §3.3.3 (S3); real CIN in MCA master data',
    privateType: true,
  },
  FLC: {
    label: 'Public limited foreign company incorporated in India',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MoSPI ASI manual §3.3.3 (S3); no real CIN observed yet',
    privateType: false,
  },
  NPL: {
    label: 'Section 8 company (not-for-profit)',
    confidence: { code: 'A', meaning: 'B' },
    evidence:
      'Code seen in a real CIN in MCA master data (class "Private"); the not-for-profit meaning is from secondary sources',
    privateType: false,
  },
  GOI: {
    label: 'Government company (Central)',
    confidence: { code: 'A', meaning: 'A' },
    evidence: 'MoSPI (S2) names GOI as a public-sector identifier; no real CIN observed yet',
    privateType: false,
  },
  SGC: {
    label: 'Government company (State)',
    confidence: { code: 'B', meaning: 'A' },
    evidence:
      'MoSPI (S2) describes a state-government identifier but spells it "SCG" once in prose; the spelling SGC is from secondary sources; no real CIN observed yet',
    privateType: false,
  },
  GAP: {
    label: 'Public company limited by guarantee',
    confidence: { code: 'B', meaning: 'B' },
    evidence: 'Secondary sources only',
    privateType: false,
  },
  GAT: {
    label: 'Private company limited by guarantee',
    confidence: { code: 'B', meaning: 'B' },
    evidence: 'Secondary sources only',
    privateType: true,
  },
  ULL: {
    label: 'Public company with unlimited liability',
    confidence: { code: 'B', meaning: 'B' },
    evidence: 'Secondary sources only',
    privateType: false,
  },
  ULT: {
    label: 'Private company with unlimited liability',
    confidence: { code: 'B', meaning: 'B' },
    evidence: 'Secondary sources only',
    privateType: true,
  },
};

export function lookupClass(code: string): CompanyClass | null {
  return Object.hasOwn(COMPANY_CLASSES, code) ? COMPANY_CLASSES[code] : null;
}
