/**
 * CIN state codes (positions 7–8). The data lives in data/state-codes.json, with provenance;
 * rules in docs/VALIDATION_RULES.md §5.3. To recognise a new code, add it to `recognised`
 * there with its evidence CIN, and add that CIN to fixtures/identifiers.json.
 *
 * Only `recognised` and `confusionHints` are read. `underInvestigation` is research tracking:
 * it has no effect on validation and its candidate names are never shown.
 */
import stateData from '../../data/state-codes.json';

export interface StateInfo {
  name: string;
  note?: string;
}

const RECOGNISED = new Map<string, StateInfo>(
  stateData.recognised.map((s) => [
    s.code,
    'note' in s ? { name: s.name, note: s.note } : { name: s.name },
  ]),
);

const HINTS = new Map<string, string>(stateData.confusionHints.map((h) => [h.code, h.hint]));

/** The recognised state for a code, or null. Never guesses. */
export function lookupState(code: string): StateInfo | null {
  return RECOGNISED.get(code) ?? null;
}

/** A hint for a commonly confused unrecognised code (e.g. UK → UR), if one is documented. */
export function stateHint(code: string): string | undefined {
  return HINTS.get(code);
}
