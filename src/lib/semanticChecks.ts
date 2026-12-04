import { lookupClass } from './companyClasses';
import { messages } from './messages';
import type { CinDecoded, Issue } from './types';

/**
 * Semantic warnings (§5.5): combinations that are well-formed but unusual.
 * They produce "Valid · notes", never Invalid.
 *
 * Active: W1. Not active: W2 (OPC before 2014) until A4 is resolved.
 * Deliberately not warned: TG/LH with an old year, U + PLC.
 */
export function semanticChecks(decoded: CinDecoded): Issue[] {
  const issues: Issue[] = [];
  if (decoded.listing === 'Listed' && lookupClass(decoded.classCode)?.privateType) {
    issues.push({
      code: 'listed_private',
      severity: 'warning',
      rule: 'W1',
      message: messages.listedPrivate,
      positions: [1, 13, 14, 15],
    });
  }
  return issues;
}
