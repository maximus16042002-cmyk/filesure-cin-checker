import { describe, expect, it } from 'vitest';
import stateData from '../../data/state-codes.json';
import { decodeCin, recognitionIssues } from './decodeCin';
import { COMPANY_CLASSES } from './companyClasses';

describe('decodeCin (§5)', () => {
  it('decodes the assignment example field by field (T9)', () => {
    expect(decodeCin('L17110MH1973PLC019786')).toEqual({
      entity: 'company',
      listing: 'Listed',
      industryCode: '17110',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      year: 1973,
      classCode: 'PLC',
      companyType: 'Public company',
      registrationNumber: '019786',
    });
  });

  it('shows the industry code raw, with no sector name (§5.2)', () => {
    const d = decodeCin('U99999AP1966PLC001119');
    expect(d.industryCode).toBe('99999');
    expect(Object.keys(d)).not.toContain('sector');
  });

  it('decodes U as Unlisted', () => {
    expect(decodeCin('U72900GJ2007PLC105869').listing).toBe('Unlisted');
  });

  it('carries the AP recoding note (S4)', () => {
    expect(decodeCin('U99999AP1966PLC001119').stateNote).toMatch(/TG/);
  });

  it.each([
    ['UR', 'Uttarakhand'],
    ['LH', 'Ladakh'],
    ['OD', 'Odisha'],
    ['TG', 'Telangana'],
    ['DL', 'Delhi'],
    ['WB', 'West Bengal'],
  ])('decodes %s as %s', (code, name) => {
    expect(decodeCin(`U72900${code}2019PTC010035`).stateName).toBe(name);
  });

  it.each([
    ['PLC', 'Public company'],
    ['PTC', 'Private company'],
    ['OPC', 'One Person Company'],
    ['FTC', 'Private limited foreign company incorporated in India'],
    ['FLC', 'Public limited foreign company incorporated in India'],
    ['NPL', 'Section 8 company (not-for-profit)'],
    ['GOI', 'Government company (Central)'],
    ['SGC', 'Government company (State)'],
    ['GAP', 'Public company limited by guarantee'],
    ['GAT', 'Private company limited by guarantee'],
    ['ULL', 'Public company with unlimited liability'],
    ['ULT', 'Private company with unlimited liability'],
  ])('decodes class %s as "%s" (§5.4)', (code, label) => {
    expect(decodeCin(`U72900GJ2007${code}105869`).companyType).toBe(label);
  });

  it('knows exactly the 12 class codes in §5.4, and not SCG', () => {
    expect(Object.keys(COMPANY_CLASSES).sort()).toEqual(
      ['FLC', 'FTC', 'GAP', 'GAT', 'GOI', 'NPL', 'OPC', 'PLC', 'PTC', 'SGC', 'ULL', 'ULT'].sort(),
    );
  });

  it('gives no state name for an unresolved code, and no company type for an unknown class', () => {
    const d = decodeCin('U72900TN2019XYZ010035');
    expect(d.stateName).toBeNull();
    expect(d.companyType).toBeNull();
    // The rest is still decoded (T41).
    expect(d).toMatchObject({ listing: 'Unlisted', year: 2019, stateCode: 'TN', classCode: 'XYZ' });
  });
});

describe('recognitionIssues (§5.3, §5.4)', () => {
  const issuesFor = (cin: string) => recognitionIssues(decodeCin(cin));

  it('has no issues when state and class are recognised', () => {
    expect(issuesFor('L17110MH1973PLC019786')).toEqual([]);
  });

  it('flags every unresolved state code as needs review, never invalid (T41)', () => {
    for (const { code } of stateData.underInvestigation) {
      const issues = issuesFor(`U72900${code}2019PTC010035`);
      expect(issues).toHaveLength(1);
      expect(issues[0]).toMatchObject({ code: 'state_unrecognised', severity: 'review' });
      expect(issues[0].positions).toEqual([7, 8]);
    }
  });

  it('never shows the candidate name of an unresolved code', () => {
    for (const { code, candidate } of stateData.underInvestigation) {
      const [issue] = issuesFor(`U72900${code}2019PTC010035`);
      expect(issue.message).not.toContain(candidate);
      expect(issue.hint).toBeUndefined();
    }
  });

  it.each([
    ['UK', 'MCA uses UR for Uttarakhand.'],
    ['LA', 'MCA uses LH for Ladakh.'],
    ['TS', 'MCA uses TG for Telangana.'],
  ])('adds the confusion hint for %s (T22)', (code, hint) => {
    const [issue] = issuesFor(`U72900${code}2019PTC010035`);
    expect(issue).toMatchObject({ code: 'state_unrecognised', hint });
  });

  it('flags an unknown state code like ZZ (T23)', () => {
    expect(issuesFor('U72900ZZ2019PTC010035')).toMatchObject([
      {
        code: 'state_unrecognised',
        message: 'State code ZZ is not yet in our verified list, so no state name is shown.',
      },
    ]);
  });

  it.each(['XYZ', 'SCG'])('flags unknown class %s as needs review (T24)', (cls) => {
    expect(issuesFor(`U72900GJ2007${cls}105869`)).toMatchObject([
      { code: 'class_unrecognised', severity: 'review', positions: [13, 14, 15] },
    ]);
  });

  it('reports both an unknown state and an unknown class', () => {
    expect(issuesFor('U72900ZZ2019XYZ010035').map((i) => i.code)).toEqual([
      'state_unrecognised',
      'class_unrecognised',
    ]);
  });
});
