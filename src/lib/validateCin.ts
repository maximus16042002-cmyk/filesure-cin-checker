import { CIN_FIELDS, type CinFieldKey } from './cinLayout';
import { messages, type Finding } from './messages';
import type { Issue, IssueCode } from './types';

const yearFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
});

/** The current calendar year in India. Pass a fixed date in tests (T25, T26). */
export function currentYearInIndia(now: Date = new Date()): number {
  return Number(yearFormatter.format(now));
}

const isDigit = (c: string) => c >= '0' && c <= '9';
const isLetter = (c: string) => c >= 'A' && c <= 'Z';

interface FieldRule {
  code: IssueCode;
  accepts: (char: string) => boolean;
  message: (findings: Finding[]) => string;
}

const FIELD_RULES: Record<CinFieldKey, FieldRule> = {
  listing: {
    code: 'cin_listing',
    accepts: (c) => c === 'L' || c === 'U',
    message: (fs) => messages.cinListing(fs[0]),
  },
  industry: { code: 'cin_industry', accepts: isDigit, message: messages.cinIndustry },
  state: { code: 'cin_state', accepts: isLetter, message: messages.cinState },
  year: { code: 'cin_year', accepts: isDigit, message: messages.cinYear },
  class: { code: 'cin_class', accepts: isLetter, message: messages.cinClass },
  registration: { code: 'cin_registration', accepts: isDigit, message: messages.cinRegistration },
};

/**
 * Structural checks for a 21-character normalised value (§5.1).
 * Reports every broken field, each with the exact positions of the offending characters.
 * Never suggests a replacement character.
 */
export function validateCin(value: string, currentYear: number): Issue[] {
  const chars = Array.from(value);
  const issues: Issue[] = [];

  for (const field of CIN_FIELDS) {
    const rule = FIELD_RULES[field.key];
    const findings: Finding[] = [];
    for (let pos = field.start; pos <= field.end; pos++) {
      const char = chars[pos - 1] ?? '';
      if (!rule.accepts(char)) findings.push({ char, position: pos });
    }

    if (findings.length > 0) {
      issues.push({
        code: rule.code,
        severity: 'error',
        rule: '§5.1',
        message: rule.message(findings),
        positions: findings.map((f) => f.position),
      });
    } else if (field.key === 'year') {
      const year = Number(chars.slice(field.start - 1, field.end).join(''));
      // 0000 is rejected because there is no year zero. No other lower bound is applied:
      // there is no authoritative earliest year (A12), and real CINs go back to 1945 and earlier.
      if (year === 0) {
        issues.push({
          code: 'cin_year_zero',
          severity: 'error',
          rule: '§5.1',
          message: messages.cinYearZero,
          positions: [9, 10, 11, 12],
        });
      } else if (year > currentYear) {
        issues.push({
          code: 'cin_year_future',
          severity: 'error',
          rule: '§5.1',
          message: messages.cinYearFuture(year, currentYear),
          positions: [9, 10, 11, 12],
        });
      }
    }
  }

  return issues;
}
