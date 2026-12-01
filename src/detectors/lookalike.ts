import type { Finding, Message } from './types.js';

/** ~40 commonly impersonated domains */
export const KNOWN_DOMAINS: readonly string[] = [
  // Big tech
  'google.com',
  'gmail.com',
  'youtube.com',
  'microsoft.com',
  'outlook.com',
  'live.com',
  'hotmail.com',
  'apple.com',
  'icloud.com',
  'amazon.com',
  'facebook.com',
  'instagram.com',
  'whatsapp.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'dropbox.com',
  'netflix.com',
  // Banks / payment
  'paypal.com',
  'chase.com',
  'bankofamerica.com',
  'wellsfargo.com',
  'citibank.com',
  'hsbc.com',
  'barclays.co.uk',
  'lloydsbank.com',
  'santander.co.uk',
  // Shipping
  'fedex.com',
  'ups.com',
  'usps.com',
  'dhl.com',
  'royalmail.com',
  // Gov / utilities
  'irs.gov',
  'gov.uk',
  'hmrc.gov.uk',
  'ssa.gov',
  // Retail / other
  'ebay.com',
  'walmart.com',
  'target.com',
  'bestbuy.com',
  'coinbase.com',
];

/** Confusable character skeleton map */
const CONFUSABLE_MAP: Array<[RegExp, string]> = [
  [/0/g, 'o'],
  [/1/g, 'l'],
  [/3/g, 'e'],
  [/5/g, 's'],
  [/8/g, 'b'],
  // rn → m must come before n to avoid double-replacement
  [/rn/g, 'm'],
  [/vv/g, 'w'],
  // Cyrillic look-alikes
  [/а/g, 'a'], // Cyrillic а → a
  [/е/g, 'e'], // Cyrillic е → e
  [/о/g, 'o'], // Cyrillic о → o
  [/р/g, 'p'], // Cyrillic р → p
  [/с/g, 'c'], // Cyrillic с → c
  [/х/g, 'x'], // Cyrillic х → x
  [/ν/g, 'v'], // Greek ν → v
  [/I/g, 'l'], // uppercase I → l
];

/** Build the skeleton of a string by applying all confusable substitutions. */
export function skeleton(s: string): string {
  let result = s.toLowerCase();
  for (const [re, replacement] of CONFUSABLE_MAP) {
    result = result.replace(re, replacement);
  }
  return result;
}

/** Pre-compute skeletons for the known domain list (registrable part only). */
const KNOWN_SKELETONS: Map<string, string> = new Map(
  KNOWN_DOMAINS.map((d) => [skeleton(registrablePart(d)), d]),
);

/** Extract the registrable part of a domain (e.g. "paypal" from "paypal.com"). */
export function registrablePart(domain: string): string {
  const parts = domain.toLowerCase().split('.');
  if (parts.length <= 1) return domain.toLowerCase();
  // Handle two-part TLDs like co.uk, gov.uk, co.nz
  const twoPartTlds = new Set(['co.uk', 'org.uk', 'me.uk', 'gov.uk', 'net.uk', 'co.nz', 'com.au', 'gov.au', 'co.jp']);
  if (parts.length >= 3) {
    const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (twoPartTlds.has(lastTwo)) {
      return parts[parts.length - 3];
    }
  }
  return parts[parts.length - 2];
}

/**
 * Punycode-decode a hostname using the browser's URL parser.
 * Returns the decoded hostname or the original if parsing fails.
 */
export function punydecode(domain: string): string {
  try {
    const url = new URL(`https://${domain}`);
    return url.hostname;
  } catch {
    return domain;
  }
}

/** Check a single domain for lookalike matches. */
function checkDomain(domain: string | null, context: string): Finding | null {
  if (!domain) return null;

  // Strategy: check the skeleton of the raw domain AND the punycode-decoded domain.
  // This handles: Cyrillic/Greek confusables, digit confusables, and punycode IDNs.

  // 1. Try skeleton on the raw domain (catches Cyrillic/Greek/digit confusables)
  const rawReg = registrablePart(domain);
  const rawSkel = skeleton(rawReg);
  const rawMatch = KNOWN_SKELETONS.get(rawSkel);

  if (rawMatch) {
    // Confirm the domain is NOT already the exact known domain
    if (domain.toLowerCase() !== rawMatch.toLowerCase()) {
      return {
        id: `lookalike:${context}:${domain}`,
        severity: 3,
        title: 'Lookalike domain detected',
        explanation: `"${domain}" looks like it could be impersonating "${rawMatch}" but is a different domain.`,
        tip: 'Do not click links or reply. Contact the real company directly using their official website.',
        evidence: `${domain} (looks like ${rawMatch})`,
      };
    }
    return null;
  }

  // 2. Try punycode-decoded form (catches xn-- encoded IDN domains)
  const decoded = punydecode(domain);
  if (decoded !== domain) {
    // Flag raw punycode (xn--) labels
    if (/xn--/i.test(domain)) {
      const decReg = registrablePart(decoded);
      const decSkel = skeleton(decReg);
      const decMatch = KNOWN_SKELETONS.get(decSkel);
      if (decMatch) {
        return {
          id: `lookalike:punycode:${domain}`,
          severity: 3,
          title: 'Punycode lookalike domain',
          explanation: `The domain "${domain}" uses internationalized characters to impersonate "${decMatch}".`,
          tip: 'Do not click any links in this message. The sender is likely impersonating a well-known company.',
          evidence: domain,
        };
      }
    }

    const decReg = registrablePart(decoded);
    const decSkel = skeleton(decReg);
    const decMatch = KNOWN_SKELETONS.get(decSkel);
    if (decMatch && decoded.toLowerCase() !== decMatch.toLowerCase()) {
      return {
        id: `lookalike:${context}:${domain}`,
        severity: 3,
        title: 'Lookalike domain detected',
        explanation: `"${domain}" looks like it could be impersonating "${decMatch}" but is a different domain.`,
        tip: 'Do not click links or reply. Contact the real company directly using their official website.',
        evidence: `${domain} (looks like ${decMatch})`,
      };
    }
  }

  return null;
}

export function lookalike(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  function add(f: Finding | null): void {
    if (f && !seen.has(f.id)) {
      seen.add(f.id);
      findings.push(f);
    }
  }

  add(checkDomain(msg.fromDomain, 'from'));
  add(checkDomain(msg.replyToDomain, 'replyTo'));
  add(checkDomain(msg.returnPathDomain, 'returnPath'));

  for (const link of msg.links) {
    add(checkDomain(link.domain, `link`));
  }

  return findings;
}
