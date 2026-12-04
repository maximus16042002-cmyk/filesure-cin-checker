/**
 * Runs every fixture in fixtures/identifiers.json through the full engine.
 * Only gov / filing / public fixtures are real-world evidence. Derived fixtures (a real identifier
 * reshaped by us) and synthetic fixtures (constructed by us) run in their own describe blocks, so
 * they are never mistaken for evidence.
 */
import { describe, expect, it } from 'vitest';
import fixtures from '../../fixtures/identifiers.json';
import stateData from '../../data/state-codes.json';
import { checkIdentifier } from './pipeline';
import type { CinDecoded } from './types';

// Fixed clock: midday IST on 4 Dec 2026, the date the fixtures were collected.
const NOW = new Date('2026-12-04T06:30:00Z');

interface CinExpect {
  status: string;
  listing?: string;
  state?: string;
  year?: number;
  class?: string;
  industry?: string;
  warnings?: string[];
  hint?: string;
  errorPositions?: number[];
  stateName?: string | null;
}

interface LlpinExpect {
  status: string;
  normalized?: string;
  notes?: string[];
}

function checkCinFixture(id: string, expected: CinExpect) {
  const r = checkIdentifier(id, 1, { now: NOW });
  expect(r.kind).toBe('cin');
  expect(r.status).toBe(expected.status);

  const d = r.decoded as CinDecoded | null;
  if (expected.listing) expect(d?.listing).toBe(expected.listing);
  if (expected.state) expect(d?.stateCode).toBe(expected.state);
  if (expected.year !== undefined) expect(d?.year).toBe(expected.year);
  if (expected.class) expect(d?.classCode).toBe(expected.class);
  if (expected.industry) expect(d?.industryCode).toBe(expected.industry);
  if (expected.stateName !== undefined) expect(d?.stateName).toBe(expected.stateName);
  if (expected.warnings) {
    const rules = r.issues.filter((i) => i.severity === 'warning').map((i) => i.rule);
    expect(rules).toEqual(expected.warnings);
  }
  if (expected.hint) {
    expect(r.issues.find((i) => i.code === 'state_unrecognised')?.hint).toContain(expected.hint);
  }
  if (expected.errorPositions) {
    const positions = r.issues.filter((i) => i.severity === 'error').flatMap((i) => i.positions);
    expect(positions).toEqual(expected.errorPositions);
  }
}

function checkLlpinFixture(id: string, expected: LlpinExpect) {
  const r = checkIdentifier(id, 1, { now: NOW });
  expect(r.kind).toBe('llpin');
  expect(r.status).toBe(expected.status);
  expect(r.rawInput).toBe(id);
  if (expected.normalized) expect(r.normalized).toBe(expected.normalized);
  if (expected.notes) expect(r.issues.map((i) => i.code)).toEqual(expected.notes);
  if (expected.status === 'valid') expect(r.decoded).toEqual({ entity: 'llp' });
}

/** Real-world evidence: identifiers observed in exactly this form in a source. */
const REAL_TIERS = ['gov', 'filing', 'public'];
const real = <T extends { tier: string }>(list: T[]) =>
  list.filter((f) => REAL_TIERS.includes(f.tier));
const synthetic = <T extends { tier: string }>(list: T[]) =>
  list.filter((f) => f.tier === 'synthetic');
const derived = <T extends { tier: string }>(list: T[]) => list.filter((f) => f.tier === 'derived');

describe('fixture provenance', () => {
  const all = [...fixtures.cin, ...fixtures.llpin];

  it('every fixture uses a tier defined in _meta.tiers', () => {
    const tiers = Object.keys(fixtures._meta.tiers);
    expect(tiers.sort()).toEqual(['derived', 'filing', 'gov', 'public', 'synthetic']);
    for (const f of all) expect(tiers, f.id).toContain(f.tier);
  });

  it('every fixture is real, derived or synthetic, and ids are unique', () => {
    const grouped = real(all).length + derived(all).length + synthetic(all).length;
    expect(grouped).toBe(all.length);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  });

  it('every derived fixture names a real fixture it was derived from', () => {
    const realIds = new Set(real(all).map((f) => f.id));
    expect(derived(all).length).toBeGreaterThan(0);
    for (const f of derived(all)) {
      const from = 'derivedFrom' in f ? f.derivedFrom : undefined;
      expect(from, f.id).toBeDefined();
      expect(realIds.has(from as string), `${f.id} derived from ${from}`).toBe(true);
    }
  });

  it('AAA0293 is derived from the government fixture AAA-0293, which is kept separately', () => {
    const hyphenless = fixtures.llpin.find((f) => f.id === 'AAA0293');
    const original = fixtures.llpin.find((f) => f.id === 'AAA-0293');
    expect(hyphenless).toMatchObject({ tier: 'derived', derivedFrom: 'AAA-0293' });
    expect(original).toMatchObject({ tier: 'gov' });
  });
});

describe('fixtures: real CINs (gov, filing, public)', () => {
  it.each(real(fixtures.cin).map((f) => [f.id, f.tier, f.expect] as const))(
    '%s (%s)',
    (id, _tier, expected) => checkCinFixture(id, expected as CinExpect),
  );

  it('every real CIN is valid: real evidence never produces needs_review or invalid', () => {
    for (const f of real(fixtures.cin)) {
      expect(checkIdentifier(f.id, 1, { now: NOW }).status, f.id).toBe('valid');
    }
  });
});

describe('fixtures: synthetic CINs (constructed by us, not evidence)', () => {
  it.each(synthetic(fixtures.cin).map((f) => [f.id, f.source, f.expect] as const))(
    '%s — %s',
    (id, _source, expected) => checkCinFixture(id, expected as CinExpect),
  );
});

describe('fixtures: real LLPINs', () => {
  it.each(real(fixtures.llpin).map((f) => [f.id, f.tier, f.expect] as const))(
    '%s (%s)',
    (id, _tier, expected) => checkLlpinFixture(id, expected as LlpinExpect),
  );
});

describe('fixtures: derived LLPINs (real identifier reshaped by us to test normalisation)', () => {
  it.each(derived(fixtures.llpin).map((f) => [f.id, f.source, f.expect] as const))(
    '%s — %s',
    (id, _source, expected) => checkLlpinFixture(id, expected as LlpinExpect),
  );
});

describe('fixtures: synthetic LLPINs', () => {
  it.each(synthetic(fixtures.llpin).map((f) => [f.id, f.source, f.expect] as const))(
    '%s — %s',
    (id, _source, expected) => checkLlpinFixture(id, expected as LlpinExpect),
  );
});

describe('reference data integrity (T42)', () => {
  it.each(stateData.recognised.map((s) => [s.code, s.evidence] as const))(
    '%s: evidence CIN %s is valid and decodes to its own code',
    (code, evidence) => {
      const r = checkIdentifier(evidence, 1, { now: NOW });
      expect(r.status).toBe('valid');
      expect((r.decoded as CinDecoded).stateCode).toBe(code);
    },
  );

  it('recognised, confusion-hint and unresolved codes never overlap', () => {
    const recognised = new Set(stateData.recognised.map((s) => s.code));
    for (const h of stateData.confusionHints) expect(recognised.has(h.code), h.code).toBe(false);
    for (const u of stateData.underInvestigation)
      expect(recognised.has(u.code), u.code).toBe(false);
  });

  it('has the approved 17 recognised codes and 21 unresolved codes', () => {
    expect(stateData.recognised).toHaveLength(17);
    expect(stateData.underInvestigation).toHaveLength(21);
  });

  it('every evidence CIN appears as a non-synthetic fixture', () => {
    const realIds = new Set(real(fixtures.cin).map((f) => f.id));
    for (const s of stateData.recognised) expect(realIds.has(s.evidence), s.evidence).toBe(true);
  });
});
