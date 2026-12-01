import type { Finding, Message } from './types.js';

interface Category {
  id: string;
  title: string;
  explanation: string;
  tip: string;
  severity: 1 | 2 | 3;
  patterns: RegExp[];
}

const CATEGORIES: Category[] = [
  {
    id: 'language:urgency',
    title: 'Urgency pressure tactics',
    explanation: 'The message tries to make you act quickly without thinking, a hallmark of scam messages.',
    tip: 'Legitimate companies do not demand immediate action under threat of consequences. Take your time.',
    severity: 2,
    patterns: [
      /act\s+now/i,
      /urgent(?:ly)?/i,
      /immediately/i,
      /within\s+\d+\s+hours?/i,
      /expires?\s+(?:today|soon|in\s+\d+)/i,
      /limited\s+time/i,
      /respond\s+(?:now|immediately|urgently)/i,
      /last\s+(?:chance|warning|notice)/i,
      /account\s+will\s+be\s+(?:closed|suspended|terminated|disabled)/i,
      /(?:action|response)\s+required/i,
      /24\s*[-–]?\s*hours?/i,
    ],
  },
  {
    id: 'language:threat',
    title: 'Threatening language',
    explanation: 'The message uses threats to pressure you into compliance.',
    tip: 'Legitimate businesses do not threaten legal action, arrest, or account closure via unsolicited email.',
    severity: 2,
    patterns: [
      /(?:legal\s+)?action\s+will\s+be\s+taken/i,
      /legal\s+action/i,
      /(?:has|have)\s+been\s+(?:suspended|locked|frozen|disabled)/i,
      /arrest(?:ed)?/i,
      /prosecute[d]?/i,
      /(?:account|service)\s+(?:will\s+be\s+)?suspended/i,
      /law\s+enforcement/i,
      /warrant/i,
      /collection\s+agency/i,
      /debt\s+collector/i,
      /sue\s+you/i,
      /civil\s+(?:or\s+)?criminal/i,
    ],
  },
  {
    id: 'language:credentials',
    title: 'Credential or personal data request',
    explanation: 'The message asks for passwords, PINs, or personal information that legitimate organisations never request by email.',
    tip: 'Never share passwords, PINs, Social Security numbers, or bank details over email or text.',
    severity: 3,
    patterns: [
      /(?:verify|confirm|update|provide|enter|submit)\s+(?:your\s+)?(?:password|pin|credentials?|login|username)/i,
      /(?:verify|confirm|provide|enter|submit)[^.\n]{0,40}\b(?:credentials?|password|pin|account\s+number)\b/i,
      /social\s+security\s+number/i,
      /(?:credit|debit)\s+card\s+(?:number|details)/i,
      /bank\s+account\s+(?:number|details)/i,
      /(?:mother['']?s\s+maiden|date\s+of\s+birth|dob)/i,
      /click\s+here\s+to\s+(?:verify|confirm|update)\s+your\s+(?:account|details)/i,
      /sign\s*[-–]?\s*in\s+to\s+(?:verify|confirm|update)/i,
    ],
  },
  {
    id: 'language:fee',
    title: 'Small fee or payment request',
    explanation: 'The message asks you to pay a small fee (customs, redelivery, shipping) to release a parcel or service. Scammers use tiny amounts so you hand over your card details without thinking.',
    tip: 'Check the delivery status on the carrier\'s official website or app. Never pay a fee through a link in a text or email.',
    severity: 2,
    patterns: [
      /\bpay\b[^.\n]{0,30}\bfees?\b/i,
      /(?:customs|redelivery|re-delivery|shipping|handling)\s+fee/i,
    ],
  },
  {
    id: 'language:gift-card',
    title: 'Gift card payment request',
    explanation: 'The message requests payment or reimbursement via gift cards, which is a scam method used to avoid traceability.',
    tip: 'No legitimate company, government agency, or employer asks you to pay with gift cards. It is always a scam.',
    severity: 3,
    patterns: [
      /gift\s*[-–]?\s*card/i,
      /itunes?\s+card/i,
      /google\s+play\s+card/i,
      /amazon\s+gift/i,
      /steam\s+(?:gift|wallet)\s+card/i,
      /prepaid\s+card/i,
      /buy\s+(?:a\s+)?(?:\w+\s+)?gift\s+card/i,
      /scratch\s+(?:off\s+)?card/i,
    ],
  },
  {
    id: 'language:prize',
    title: 'Prize or lottery claim',
    explanation: 'The message claims you have won something. Unexpected prizes by email are almost always scams.',
    tip: 'If you did not enter a competition, you cannot have won it. Delete the message.',
    severity: 2,
    patterns: [
      /you\s+(?:have\s+)?(?:been\s+selected|won|are\s+a\s+winner)/i,
      /congratulations?[.,!]/i,
      /claim\s+your\s+(?:prize|reward|winnings?|gift)/i,
      /lottery\s+winner/i,
      /lucky\s+winner/i,
      /unclaimed\s+(?:prize|reward|funds?)/i,
      /sweepstakes?/i,
    ],
  },
];

export function language(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const text = msg.body;

  for (const cat of CATEGORIES) {
    for (const pattern of cat.patterns) {
      const m = text.match(pattern);
      if (m) {
        findings.push({
          id: cat.id,
          severity: cat.severity,
          title: cat.title,
          explanation: cat.explanation,
          tip: cat.tip,
          evidence: m[0],
        });
        break; // Report each category only once
      }
    }
  }

  return findings;
}
