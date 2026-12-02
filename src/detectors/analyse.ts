import type { Finding, Message, Verdict } from './types.js';
import { parse } from './parse.js';
import { lookalike } from './lookalike.js';
import { links } from './links.js';
import { sender } from './sender.js';
import { auth } from './auth.js';
import { language } from './language.js';
import { attachments } from './attachments.js';
import { coldPitch } from './coldPitch.js';
import { domainAge } from './domainAge.js';
import { score } from './score.js';

export interface AnalysisResult {
  message: Message;
  findings: Finding[];
  verdict: Verdict;
}

/** De-duplicate findings by id, keeping the first occurrence. */
function dedup(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((f) => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

/** Run all sync detectors and return findings + verdict. */
export function analyseSync(raw: string): AnalysisResult {
  const message = parse(raw);
  const allFindings: Finding[] = [
    ...lookalike(message),
    ...links(message),
    ...sender(message),
    ...auth(message),
    ...language(message),
    ...attachments(message),
    ...coldPitch(message),
  ];
  const findings = dedup(allFindings);
  const verdict = score(findings);
  return { message, findings, verdict };
}

/** Run all detectors including the async domain-age check. */
export async function analyse(
  raw: string,
  onProgress?: (msg: string) => void,
): Promise<AnalysisResult> {
  onProgress?.('Sniffing the sender…');
  const message = parse(raw);

  onProgress?.('Checking for possessed links…');
  const syncFindings: Finding[] = [
    ...lookalike(message),
    ...links(message),
    ...sender(message),
    ...auth(message),
    ...language(message),
    ...attachments(message),
    ...coldPitch(message),
  ];

  onProgress?.('Consulting the domain registry…');
  let ageFindings: Finding[] = [];
  try {
    ageFindings = await domainAge(message);
  } catch {
    // Silent skip per requirement 3.7
  }

  onProgress?.('Tallying the evidence…');
  const findings = dedup([...syncFindings, ...ageFindings]);
  const verdict = score(findings);

  return { message, findings, verdict };
}
