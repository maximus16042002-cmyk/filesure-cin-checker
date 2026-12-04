import { splitCin } from './cinLayout';
import { lookupClass } from './companyClasses';
import { messages } from './messages';
import { lookupState, stateHint } from './stateCodes';
import type { CinDecoded, Issue } from './types';

/**
 * Reads what a structurally valid CIN encodes (§5). Call only after validateCin passes.
 * Unrecognised state/class codes decode to null names: nothing is guessed.
 */
export function decodeCin(cin: string): CinDecoded {
  const parts = splitCin(cin);
  const state = lookupState(parts.state);
  return {
    entity: 'company',
    listing: parts.listing === 'L' ? 'Listed' : 'Unlisted',
    industryCode: parts.industry,
    stateCode: parts.state,
    stateName: state?.name ?? null,
    ...(state?.note ? { stateNote: state.note } : {}),
    year: Number(parts.year),
    classCode: parts.class,
    companyType: lookupClass(parts.class)?.label ?? null,
    registrationNumber: parts.registration,
  };
}

/** Needs-review issues for well-formed codes that are not in the recognised lists (§5.3, §5.4). */
export function recognitionIssues(decoded: CinDecoded): Issue[] {
  const issues: Issue[] = [];
  if (decoded.stateName === null) {
    const hint = stateHint(decoded.stateCode);
    issues.push({
      code: 'state_unrecognised',
      severity: 'review',
      rule: '§5.3',
      message: messages.stateUnrecognised(decoded.stateCode),
      positions: [7, 8],
      ...(hint ? { hint } : {}),
    });
  }
  if (decoded.companyType === null) {
    issues.push({
      code: 'class_unrecognised',
      severity: 'review',
      rule: '§5.4',
      message: messages.classUnrecognised(decoded.classCode),
      positions: [13, 14, 15],
    });
  }
  return issues;
}
