import type { Finding, Verdict } from './types.js';

/** Compute a Verdict from a list of findings. Score = Σ (severity × 10), capped at 100. */
export function score(findings: Finding[]): Verdict {
  const raw = findings.reduce((sum, f) => sum + f.severity * 10, 0);
  const total = Math.min(raw, 100);

  if (total >= 60) return { label: 'POSSESSED', score: total };
  if (total >= 20) return { label: 'SUSPICIOUS', score: total };
  return { label: 'SAFE', score: total };
}
