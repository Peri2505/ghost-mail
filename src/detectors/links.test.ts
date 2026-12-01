import { describe, it, expect } from 'vitest';
import { links } from './links.js';
import type { Message, Link } from './types.js';

function makeMsg(linkList: Link[]): Message {
  return {
    fromName: '',
    fromAddress: '',
    fromDomain: null,
    replyToDomain: null,
    returnPathDomain: null,
    subject: '',
    authResults: '',
    body: '',
    links: linkList,
    attachments: [],
  };
}

describe('links detector', () => {
  it('flags a link where visible text domain differs from href domain', () => {
    const msg = makeMsg([
      {
        text: 'https://paypal.com/login',
        href: 'https://evil-phish.com/steal',
        domain: 'evil-phish.com',
      },
    ]);
    const findings = links(msg);
    expect(findings.length).toBe(1);
    expect(findings[0].severity).toBe(3);
  });

  it('does not flag a link where text and href domains match', () => {
    const msg = makeMsg([
      {
        text: 'https://paypal.com/login',
        href: 'https://paypal.com/login',
        domain: 'paypal.com',
      },
    ]);
    expect(links(msg)).toHaveLength(0);
  });

  it('does not flag a link where text is not a URL or domain', () => {
    const msg = makeMsg([
      {
        text: 'Click here to login',
        href: 'https://paypal.com/login',
        domain: 'paypal.com',
      },
    ]);
    expect(links(msg)).toHaveLength(0);
  });

  it('does not flag when domain is null', () => {
    const msg = makeMsg([
      { text: 'https://paypal.com', href: 'not-a-url', domain: null },
    ]);
    expect(links(msg)).toHaveLength(0);
  });

  it('de-duplicates identical mismatches', () => {
    const msg = makeMsg([
      {
        text: 'https://paypal.com',
        href: 'https://evil.com',
        domain: 'evil.com',
      },
      {
        text: 'https://paypal.com',
        href: 'https://evil.com',
        domain: 'evil.com',
      },
    ]);
    expect(links(msg)).toHaveLength(1);
  });
});
