/**
 * Shared types for the validation engine. Pure data, no logic.
 * Rule references (P4, W1, L2…) point to docs/VALIDATION_RULES.md.
 */

/** What the identifier was detected as (rules §3). */
export type IdentifierKind = 'cin' | 'llpin' | 'unknown';

/** Row status (rules §4). Duplicate is a separate flag, not a status. */
export type Status = 'valid' | 'valid_with_notes' | 'needs_review' | 'invalid';

/**
 * How serious an issue is. The row status is driven by the most serious one:
 * error → invalid, review → needs_review, warning → valid_with_notes, info → no change.
 */
export type Severity = 'error' | 'review' | 'warning' | 'info';

export type IssueCode =
  // Info notes from normalisation (never change status)
  | 'spaces_removed'
  | 'invisible_removed'
  | 'uppercased'
  | 'hyphen_inserted'
  | 'dash_replaced'
  // Detection
  | 'unrecognised_format'
  | 'multiple_per_line'
  | 'embedded_identifier'
  // CIN structure (§5.1)
  | 'cin_listing'
  | 'cin_industry'
  | 'cin_state'
  | 'cin_year'
  | 'cin_year_zero'
  | 'cin_year_future'
  | 'cin_class'
  | 'cin_registration'
  // LLPIN structure (§6 L5)
  | 'llpin_letters'
  | 'llpin_digits'
  | 'llpin_hyphen'
  | 'llpin_letter_count'
  | 'llpin_digit_count'
  // Code recognition (§5.3, §5.4)
  | 'state_unrecognised'
  | 'class_unrecognised'
  // Semantic warnings (§5.5)
  | 'listed_private';

export interface Issue {
  code: IssueCode;
  severity: Severity;
  /** Plain-English explanation, ready to show. */
  message: string;
  /** Rule ID in docs/VALIDATION_RULES.md, e.g. 'P4', 'W1'. */
  rule: string;
  /**
   * 1-based character positions in the NORMALISED identifier (the value shown in the result row).
   * For a CIN these are the field positions 1–21 used in the messages.
   */
  positions?: number[];
  /**
   * The same characters as 1-based positions in the RAW pasted line (before trimming and
   * clean-up), for highlighting the user's own text. Characters we inserted have no raw position.
   */
  rawPositions?: number[];
  /** Extra guidance, e.g. "MCA uses UR for Uttarakhand." Only for review issues. */
  hint?: string;
}

/** What a structurally valid CIN encodes. Fields are read from the CIN, never looked up. */
export interface CinDecoded {
  entity: 'company';
  listing: 'Listed' | 'Unlisted';
  industryCode: string;
  stateCode: string;
  /** null when the code is not in the recognised list: we never guess a name. */
  stateName: string | null;
  /** Extra context for a recognised state, e.g. the AP → TG recoding note. */
  stateNote?: string;
  year: number;
  classCode: string;
  /** null when the class code is not recognised. */
  companyType: string | null;
  registrationNumber: string;
}

/** An LLPIN encodes nothing beyond being an LLP (§6 L4). */
export interface LlpinDecoded {
  entity: 'llp';
}

export type Decoded = CinDecoded | LlpinDecoded;

export interface CheckResult {
  /** 1-based physical line in the user's input (P3). */
  line: number;
  /** Exactly as pasted, untrimmed (P9). */
  rawInput: string;
  /** After approved normalisation (P2–P6, L2, L3). Used for duplicate detection. */
  normalized: string;
  kind: IdentifierKind;
  status: Status;
  issues: Issue[];
  /** Present only when the identifier is structurally valid (status is not invalid). */
  decoded: Decoded | null;
  /** Line number of the first occurrence when this is a duplicate (B5), else null. */
  duplicateOf: number | null;
}

export interface BatchSummary {
  total: number;
  valid: number;
  validWithNotes: number;
  needsReview: number;
  invalid: number;
  duplicates: number;
  cin: number;
  llpin: number;
  unknown: number;
}

export type BatchOutcome =
  | { ok: true; results: CheckResult[]; summary: BatchSummary }
  | { ok: false; error: { code: 'too_many_entries'; count: number; cap: number; message: string } };

export interface CheckOptions {
  /** Injectable clock for the future-year check. Defaults to the real current time. */
  now?: Date;
}
