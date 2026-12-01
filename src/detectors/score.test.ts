import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { score } from './score.js';
import { analyseSync } from './analyse.js';
import type { Finding } from './types.js';

function makeFinding(severity: 1 | 2 | 3, id = 'test'): Finding {
  return {
    id,
    severity,
    title: 'Test',
    explanation: '',
    tip: '',
    evidence: '',
  };
}

// ===== P4: Score monotonicity =====
describe('P4 – score monotonicity', () => {
  it('adding a finding never lowers the score', () => {
    const findingArb = fc.record({
      id: fc.uuid(),
      severity: fc.constantFrom(1 as const, 2 as const, 3 as const),
      title: fc.constant(''),
      explanation: fc.constant(''),
      tip: fc.constant(''),
      evidence: fc.constant(''),
    });

    fc.assert(
      fc.property(fc.array(findingArb), findingArb, (findings, extra) => {
        const base = score(findings).score;
        const withExtra = score([...findings, extra]).score;
        expect(withExtra).toBeGreaterThanOrEqual(base);
      }),
      { numRuns: 500 },
    );
  });
});

// ===== P5: Determinism =====
describe('P5 – determinism', () => {
  it('two runs of the sync pipeline on the same input produce identical findings', () => {
    fc.assert(
      fc.property(fc.string(), (input) => {
        const r1 = analyseSync(input);
        const r2 = analyseSync(input);
        expect(r1.verdict).toEqual(r2.verdict);
        expect(r1.findings.map((f) => f.id)).toEqual(r2.findings.map((f) => f.id));
      }),
      { numRuns: 300 },
    );
  });
});

// ===== Unit tests =====
describe('score', () => {
  it('empty findings → SAFE score 0', () => {
    expect(score([])).toEqual({ label: 'SAFE', score: 0 });
  });

  it('score = sum of severity × 10, capped at 100', () => {
    const findings = [makeFinding(3), makeFinding(3), makeFinding(3), makeFinding(3)];
    // 4 × 30 = 120 → capped to 100
    expect(score(findings).score).toBe(100);
  });

  it('score 10 → SAFE', () => {
    expect(score([makeFinding(1)]).label).toBe('SAFE');
  });

  it('score 20 → SUSPICIOUS', () => {
    expect(score([makeFinding(2)]).label).toBe('SUSPICIOUS');
  });

  it('score 30 → SUSPICIOUS', () => {
    expect(score([makeFinding(3)]).label).toBe('SUSPICIOUS');
  });

  it('score 60 → POSSESSED', () => {
    const findings = [makeFinding(3), makeFinding(3)];
    expect(score(findings).label).toBe('POSSESSED');
  });

  it('severity 1 adds 10, severity 2 adds 20, severity 3 adds 30', () => {
    expect(score([makeFinding(1)]).score).toBe(10);
    expect(score([makeFinding(2)]).score).toBe(20);
    expect(score([makeFinding(3)]).score).toBe(30);
  });
});
