import type { Finding, Message } from './types.js';

/** Brand name → list of legitimate domains for that brand. */
const BRAND_DOMAINS: Array<{ brands: string[]; domains: string[] }> = [
  { brands: ['google', 'gmail', 'youtube'], domains: ['google.com', 'gmail.com', 'youtube.com', 'googlemail.com'] },
  { brands: ['microsoft', 'outlook', 'hotmail', 'live', 'windows', 'office', 'xbox'], domains: ['microsoft.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com'] },
  { brands: ['apple', 'icloud', 'itunes'], domains: ['apple.com', 'icloud.com', 'me.com'] },
  { brands: ['amazon', 'aws'], domains: ['amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de', 'amazon.fr', 'aws.amazon.com'] },
  { brands: ['paypal'], domains: ['paypal.com', 'paypal.co.uk'] },
  { brands: ['facebook', 'instagram', 'whatsapp', 'meta'], domains: ['facebook.com', 'instagram.com', 'whatsapp.com', 'meta.com', 'fb.com'] },
  { brands: ['twitter', 'x.com'], domains: ['twitter.com', 'x.com'] },
  { brands: ['netflix'], domains: ['netflix.com'] },
  { brands: ['chase', 'jpmorgan'], domains: ['chase.com', 'jpmorgan.com'] },
  { brands: ['bank of america', 'bankofamerica'], domains: ['bankofamerica.com', 'bofa.com'] },
  { brands: ['wells fargo', 'wellsfargo'], domains: ['wellsfargo.com'] },
  { brands: ['fedex'], domains: ['fedex.com'] },
  { brands: ['ups'], domains: ['ups.com'] },
  { brands: ['usps', 'postal service'], domains: ['usps.com'] },
  { brands: ['dhl'], domains: ['dhl.com'] },
  { brands: ['irs', 'internal revenue'], domains: ['irs.gov'] },
  { brands: ['ebay'], domains: ['ebay.com', 'ebay.co.uk'] },
  { brands: ['coinbase'], domains: ['coinbase.com'] },
  { brands: ['dropbox'], domains: ['dropbox.com'] },
  { brands: ['linkedin'], domains: ['linkedin.com'] },
];

function nameMentionsBrand(displayName: string): string[] {
  const lower = displayName.toLowerCase();
  const matched: string[] = [];
  for (const entry of BRAND_DOMAINS) {
    if (entry.brands.some((b) => lower.includes(b))) {
      matched.push(entry.brands[0]);
    }
  }
  return matched;
}

function domainBelongsToBrand(domain: string, brandName: string): boolean {
  const lower = domain.toLowerCase();
  const entry = BRAND_DOMAINS.find((e) => e.brands.includes(brandName));
  if (!entry) return false;
  return entry.domains.some((d) => lower === d || lower.endsWith(`.${d}`));
}

export function sender(msg: Message): Finding[] {
  const findings: Finding[] = [];

  // Check display name vs from domain
  if (msg.fromName && msg.fromDomain) {
    const matchedBrands = nameMentionsBrand(msg.fromName);
    for (const brand of matchedBrands) {
      if (!domainBelongsToBrand(msg.fromDomain, brand)) {
        findings.push({
          id: `sender:brand-mismatch:${brand}`,
          severity: 3,
          title: 'Sender name does not match domain',
          explanation: `The email claims to be from "${msg.fromName}" but was sent from "${msg.fromDomain}", which is not an official ${brand} domain.`,
          tip: 'Look at the actual email address, not just the display name. Scammers use real-looking names with fake domains.',
          evidence: `Display name: "${msg.fromName}" | From domain: ${msg.fromDomain}`,
        });
      }
    }
  }

  // Check Reply-To domain vs From domain mismatch
  if (msg.replyToDomain && msg.fromDomain) {
    if (msg.replyToDomain.toLowerCase() !== msg.fromDomain.toLowerCase()) {
      findings.push({
        id: `sender:reply-to-mismatch`,
        severity: 2,
        title: 'Reply-To domain differs from sender domain',
        explanation: `Replies to this email would go to "${msg.replyToDomain}" instead of "${msg.fromDomain}".`,
        tip: 'If you reply, your message will go to a different address than who sent the email. This is a classic trick to intercept responses.',
        evidence: `From: ${msg.fromDomain} | Reply-To: ${msg.replyToDomain}`,
      });
    }
  }

  return findings;
}
