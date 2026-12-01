import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { parse } from './parse.js';

// ===== P1: Parser totality =====
describe('P1 – parser totality', () => {
  it('never throws and always returns a Message for any string', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        let result: ReturnType<typeof parse> | undefined;
        expect(() => {
          result = parse(s);
        }).not.toThrow();
        expect(result).toBeDefined();
        expect(typeof result!.body).toBe('string');
        expect(Array.isArray(result!.links)).toBe(true);
        expect(Array.isArray(result!.attachments)).toBe(true);
      }),
      { numRuns: 1000 },
    );
  });
});

// ===== Unit tests =====
describe('parse – full RFC 5322 email', () => {
  const raw = `From: "PayPal Support" <support@paypal.com>
Reply-To: collect@evil.ru
Return-Path: <bounce@paypal.com>
Subject: Your account
Authentication-Results: spf=pass; dkim=pass; dmarc=pass

Hello, click <a href="https://evil.com/steal">https://paypal.com/login</a>
Also visit https://google.com for info.`;

  const msg = parse(raw);

  it('extracts fromName', () => {
    expect(msg.fromName).toBe('PayPal Support');
  });

  it('extracts fromAddress', () => {
    expect(msg.fromAddress).toBe('support@paypal.com');
  });

  it('extracts fromDomain', () => {
    expect(msg.fromDomain).toBe('paypal.com');
  });

  it('extracts replyToDomain', () => {
    expect(msg.replyToDomain).toBe('evil.ru');
  });

  it('extracts returnPathDomain', () => {
    expect(msg.returnPathDomain).toBe('paypal.com');
  });

  it('extracts subject', () => {
    expect(msg.subject).toBe('Your account');
  });

  it('extracts authResults', () => {
    expect(msg.authResults).toContain('spf=pass');
  });

  it('extracts anchor links', () => {
    const href = msg.links.find((l) => l.href === 'https://evil.com/steal');
    expect(href).toBeDefined();
    expect(href?.text).toContain('paypal.com');
  });

  it('extracts bare URLs', () => {
    const bare = msg.links.find((l) => l.href === 'https://google.com');
    expect(bare).toBeDefined();
  });
});

describe('parse – SMS (no headers)', () => {
  const raw = 'Your parcel is waiting. Click https://track-pkg.example.com/abc to confirm.';
  const msg = parse(raw);

  it('treats whole input as body', () => {
    expect(msg.body).toContain('Your parcel');
  });

  it('has empty fromName and fromAddress', () => {
    expect(msg.fromName).toBe('');
    expect(msg.fromAddress).toBe('');
  });

  it('extracts bare URL from body', () => {
    const link = msg.links.find((l) => l.href.includes('track-pkg'));
    expect(link).toBeDefined();
  });
});

describe('parse – attachments', () => {
  const raw = `From: attacker@evil.com

MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="b1"

--b1
Content-Type: application/octet-stream
Content-Disposition: attachment; filename="invoice.pdf.exe"

data
--b1--`;

  it('extracts attachment filename', () => {
    const msg = parse(raw);
    expect(msg.attachments.some((a) => a.includes('invoice.pdf.exe'))).toBe(true);
  });
});

describe('parse – edge cases', () => {
  it('handles empty string', () => {
    const msg = parse('');
    expect(msg.body).toBe('');
    expect(msg.links).toHaveLength(0);
  });

  it('handles null-byte and unicode', () => {
    expect(() => parse('\u0000\uFFFD\u{1F600}')).not.toThrow();
  });

  it('handles extremely long line without hanging', () => {
    const big = 'a'.repeat(50_000);
    expect(() => parse(big)).not.toThrow();
  });
});

describe('folded headers', () => {
  it('unfolds a multi-line Authentication-Results header', () => {
    const raw = [
      'From: a@example.com',
      'Authentication-Results: mx.example.com;',
      '  spf=fail (bad sender);',
      '  dmarc=fail (p=REJECT)',
      'Subject: hi',
      '',
      'body',
    ].join('\n');
    const msg = parse(raw);
    expect(msg.authResults).toContain('spf=fail');
    expect(msg.authResults).toContain('dmarc=fail');
    expect(msg.subject).toBe('hi');
  });
});
