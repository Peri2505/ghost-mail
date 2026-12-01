import { describe, it, expect } from 'vitest';
import { sender } from './sender.js';
import type { Message } from './types.js';

function makeMsg(overrides: Partial<Message>): Message {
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

describe('sender detector', () => {
  it('flags brand name vs wrong domain', () => {
    const msg = makeMsg({ fromName: 'PayPal Security', fromDomain: 'evil-phish.com' });
    const findings = sender(msg);
    expect(findings.some((f) => f.id.includes('brand-mismatch'))).toBe(true);
    expect(findings[0].severity).toBe(3);
  });

  it('does not flag brand name matching its real domain', () => {
    const msg = makeMsg({ fromName: 'PayPal Security', fromDomain: 'paypal.com' });
    expect(sender(msg).filter((f) => f.id.includes('brand-mismatch'))).toHaveLength(0);
  });

  it('flags Reply-To domain different from From domain', () => {
    const msg = makeMsg({ fromDomain: 'paypal.com', replyToDomain: 'evil.ru' });
    const findings = sender(msg);
    expect(findings.some((f) => f.id === 'sender:reply-to-mismatch')).toBe(true);
    expect(findings.find((f) => f.id === 'sender:reply-to-mismatch')?.severity).toBe(2);
  });

  it('does not flag when Reply-To matches From domain', () => {
    const msg = makeMsg({ fromDomain: 'paypal.com', replyToDomain: 'paypal.com' });
    expect(sender(msg).filter((f) => f.id === 'sender:reply-to-mismatch')).toHaveLength(0);
  });

  it('does not flag when fromName has no recognised brand', () => {
    const msg = makeMsg({ fromName: 'Alice Smith', fromDomain: 'evil.com' });
    expect(sender(msg).filter((f) => f.id.includes('brand-mismatch'))).toHaveLength(0);
  });

  it('does not flag when fromDomain is null (no email)', () => {
    const msg = makeMsg({ fromName: 'PayPal Security', fromDomain: null });
    expect(sender(msg).filter((f) => f.id.includes('brand-mismatch'))).toHaveLength(0);
  });
});
