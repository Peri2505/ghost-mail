import type { Finding, Message } from './types.js';

/**
 * Cold sales spam: an unsolicited business pitch (SEO, "rank on Google",
 * web redesign, lead generation…) sent from a free personal email account.
 * Real agencies write from their company domain. These pitches are at best
 * low-quality services and often lead to scams, so they deserve a warning.
 */

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'outlook.com', 'hotmail.com',
  'live.com', 'msn.com', 'aol.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com',
  'mail.com', 'gmx.com', 'gmx.net', 'yandex.com', 'yandex.ru', 'zoho.com', 'rediffmail.com',
]);

const PITCH_PATTERNS: RegExp[] = [
  /\bseo\b/i,
  /search engine optimi[sz]ation/i,
  /(?:google|search)\s+(?:top\s+)?(?:ranking|rankings|visibility|first page)/i,
  /first page of google/i,
  /keyword\s+rankings?/i,
  /website\s+(?:report|audit|redesign|analysis)/i,
  /improve\s+(?:its|your)\s+search\s+performance/i,
  /boost\s+(?:your\s+)?(?:traffic|sales|visibility|google)/i,
  /lead\s+generation/i,
  /digital\s+marketing\s+services/i,
  /reply\s+["*]{0,3}(?:send\s+cost|interested)/i,
];

const FOLLOW_UP_PATTERNS: RegExp[] = [
  /final\s+follow[- ]?up/i,
  /haven'?t\s+heard\s+back/i,
  /following\s+up\s+on\s+my\s+(?:last|previous|earlier)\s+(?:email|message)/i,
  /(?:bumping|resending)\s+this\s+to\s+the\s+top/i,
];

function firstMatch(text: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
}

export function coldPitch(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const text = `${msg.subject}\n${msg.body}`;
  const domain = (msg.fromDomain ?? '').toLowerCase();

  const pitch = firstMatch(text, PITCH_PATTERNS);
  if (pitch && FREE_MAIL.has(domain)) {
    findings.push({
      id: 'cold-pitch:free-mail',
      severity: 2,
      title: 'Business pitch from a personal email account',
      explanation: `This is an unsolicited sales offer ("${pitch}") sent from a free ${domain} address. Real marketing agencies email from their own company domain. These offers are usually low-quality and are often a first step towards a scam.`,
      tip: 'Do not reply, not even "no thanks": replying confirms your address is active. Mark it as spam.',
      evidence: `From: ${msg.fromAddress} | Pitch: "${pitch}"`,
    });
  }

  const followUp = firstMatch(text, FOLLOW_UP_PATTERNS);
  if (followUp && (pitch || /^re:/i.test(msg.subject.trim()))) {
    findings.push({
      id: 'cold-pitch:follow-up',
      severity: 1,
      title: 'Fake follow-up pressure',
      explanation: `The message says "${followUp}" to make you feel you owe a reply to a conversation you never started. Spammers add "Re:" to the subject for the same reason.`,
      tip: 'If you never wrote to this sender, there is nothing to follow up on. Ignore it.',
      evidence: `Subject: ${msg.subject}`,
    });
  }

  return findings;
}
