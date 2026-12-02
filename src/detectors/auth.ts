import type { Finding, Message } from './types.js';

/**
 * True when an ARC result shows the message passed DMARC before it was forwarded,
 * e.g. "arc=pass (i=3 spf=pass ... dmarc=pass fromdomain=gmail.com)".
 */
export function forwardedButOriginallyPassed(ar: string): boolean {
  const m = ar.match(/arc\s*=\s*pass\s*\(([^)]{0,500})\)/);
  return !!m && /dmarc\s*=\s*pass/.test(m[1]);
}

export function auth(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const ar = msg.authResults.toLowerCase();

  if (!ar) return findings;

  if (/spf\s*=\s*fail/.test(ar)) {
    findings.push({
      id: 'auth:spf-fail',
      severity: 2,
      title: 'SPF authentication failed',
      explanation: 'The sending mail server is not authorised to send email on behalf of this domain.',
      tip: 'Legitimate senders pass SPF checks. A failure suggests the email may not have come from who it claims.',
      evidence: msg.authResults,
    });
  }

  if (/dkim\s*=\s*fail/.test(ar)) {
    findings.push({
      id: 'auth:dkim-fail',
      severity: 2,
      title: 'DKIM signature invalid',
      explanation: 'The email\'s cryptographic signature does not match, meaning it may have been altered in transit or forged.',
      tip: 'DKIM failures on important emails (banks, payment services) are a strong warning sign.',
      evidence: msg.authResults,
    });
  }

  if (/dmarc\s*=\s*fail/.test(ar) && forwardedButOriginallyPassed(ar)) {
    // Mailing lists and forwarders break DMARC. ARC records what the first hop saw:
    // if that says dmarc=pass, the original sender was genuine, so this is a weak signal.
    findings.push({
      id: 'auth:dmarc-forwarded',
      severity: 1,
      title: 'DMARC failed after forwarding',
      explanation:
        'This email was forwarded (for example through a mailing list or group), which breaks DMARC. The forwarding record (ARC) shows the original message passed, so the sender address itself is probably real.',
      tip: 'A real sender address does not make the message trustworthy. Judge it by what it asks you to do.',
      evidence: msg.authResults,
    });
  } else if (/dmarc\s*=\s*fail/.test(ar)) {
    findings.push({
      id: 'auth:dmarc-fail',
      severity: 3,
      title: 'DMARC policy failed',
      explanation: 'The domain owner\'s anti-spoofing policy rejected this email, which strongly suggests it was forged.',
      tip: 'Do not reply to or act on this email. Contact the company directly using contact details from their official website.',
      evidence: msg.authResults,
    });
  }

  return findings;
}
