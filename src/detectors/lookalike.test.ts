import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { lookalike, KNOWN_DOMAINS, skeleton, registrablePart } from './lookalike.js';
import type { Message } from './types.js';

function makeMsg(overrides: Partial<Message> = {}): Message {
  return {
    fromName: '',
    fromAddress: '',
    fromDomain: null,
    replyToDomain: null,
    returnPathDomain: null,
    subject: '',
    authResults: '',
    body: '',
    links: [],
    attachments: [],
    ...overrides,
  };
}

// ===== P2: Lookalike detection =====
describe('P2 – lookalike detection', () => {
  // A substitution set that changes at least one char but preserves skeleton
  const substitutions: Array<[string, string]> = [
    ['o', '0'],
    ['e', '3'],
    ['s', '5'],
    ['l', '1'],
    ['a', 'а'], // Cyrillic а
  ];

  it('reports a finding when a known domain has confusable characters applied', () => {
    // Pick domains that contain at least one substitutable character in their registrable part
    const substitutableDomains = KNOWN_DOMAINS.filter((d) => {
      const reg = registrablePart(d);
      return substitutions.some(([orig]) => reg.includes(orig));
    });

    // Extract the TLD portion (everything after the registrable part)
    function tldPart(domain: string): string {
      const reg = registrablePart(domain);
      const idx = domain.indexOf(reg);
      // Return everything after the registrable part (including the dot before TLD)
      return domain.slice(idx + reg.length);
    }

    fc.assert(
      fc.property(
        fc.constantFrom(...substitutableDomains),
        fc.constantFrom(...substitutions),
        (domain, [orig, sub]) => {
          const reg = registrablePart(domain);
          if (!reg.includes(orig)) return; // skip if char not present

          const tld = tldPart(domain); // e.g. '.com' or '.co.uk'
          const fakeReg = reg.replace(orig, sub);
          if (fakeReg === reg) return; // substitution had no effect (char appears elsewhere but not as orig)
          const fakeDomain = `${fakeReg}${tld}`;

          // Confirm the fake domain is actually different from the known domain
          if (fakeDomain.toLowerCase() === domain.toLowerCase()) return;

          const msg = makeMsg({ fromDomain: fakeDomain });
          const findings = lookalike(msg);
          expect(findings.length).toBeGreaterThan(0);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ===== P3: No self-flag =====
describe('P3 – no self-flag for known domains', () => {
  it('reports nothing when the domain exactly matches a known domain', () => {
    fc.assert(
      fc.property(fc.constantFrom(...KNOWN_DOMAINS), (domain) => {
        const msg = makeMsg({ fromDomain: domain });
        const findings = lookalike(msg);
        expect(findings).toHaveLength(0);
      }),
      { numRuns: KNOWN_DOMAINS.length },
    );
  });
});

// ===== Unit tests =====
describe('lookalike – specific cases', () => {
  it('flags paypa1.com as lookalike of paypal.com', () => {
    const msg = makeMsg({ fromDomain: 'paypa1.com' });
    expect(lookalike(msg).length).toBeGreaterThan(0);
  });

  it('flags rnicrosoft.com as lookalike of microsoft.com', () => {
    const msg = makeMsg({ fromDomain: 'rnicrosoft.com' });
    expect(lookalike(msg).length).toBeGreaterThan(0);
  });

  it('does not flag unrelated domains', () => {
    const msg = makeMsg({ fromDomain: 'example.com' });
    expect(lookalike(msg)).toHaveLength(0);
  });

  it('flags lookalike in link domain', () => {
    const msg = makeMsg({
      links: [{ text: 'click', href: 'https://app1e.com/login', domain: 'app1e.com' }],
    });
    expect(lookalike(msg).length).toBeGreaterThan(0);
  });

  it('de-duplicates findings for the same domain appearing multiple times', () => {
    const msg = makeMsg({
      fromDomain: 'paypa1.com',
      replyToDomain: 'paypa1.com',
    });
    // Should report at most 2 (from + replyTo have different IDs) but not duplicate the same ID
    const findings = lookalike(msg);
    const ids = findings.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('skeleton function maps known confusables', () => {
    expect(skeleton('paypa1')).toBe('paypal');
    expect(skeleton('g00gle')).toBe('google');
    expect(skeleton('аpple')).toBe('apple'); // Cyrillic а
    expect(skeleton('rnicrosoft')).toBe('microsoft');
  });
});
