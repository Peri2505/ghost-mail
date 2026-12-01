import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { decodeQuotedPrintable, decodeBase64, decodeEncodedWords, decodeBody } from './mime.js';
import { parse } from './parse.js';
import { analyseSync } from './analyse.js';

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

describe('MIME decoding', () => {
  it('decodes quoted-printable, including soft line breaks and UTF-8', () => {
    expect(decodeQuotedPrintable('<a href=3D"https://x.com">Hi=\n there</a> caf=C3=A9')).toBe(
      '<a href="https://x.com">Hi there</a> café',
    );
  });

  it('decodes base64 and leaves non-base64 text alone', () => {
    expect(decodeBase64(b64('Verify your password'))).toBe('Verify your password');
    expect(decodeBase64('hello world!')).toBe('hello world!');
  });

  it('decodes RFC 2047 encoded-word subjects', () => {
    expect(decodeEncodedWords(`=?UTF-8?B?${b64('URGENT: account suspended')}?=`)).toBe('URGENT: account suspended');
    expect(decodeEncodedWords('=?utf-8?Q?Final_notice=3A_pay_now?=')).toBe('Final notice: pay now');
  });

  it('keeps only text parts of a multipart message', () => {
    const headers = 'Content-Type: multipart/mixed; boundary="b1"';
    const body = [
      '--b1',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64('plain part'),
      '--b1',
      'Content-Type: application/pdf; name="x.pdf"',
      'Content-Disposition: attachment; filename="x.pdf"',
      'Content-Transfer-Encoding: base64',
      '',
      b64('%PDF binary'),
      '--b1--',
    ].join('\n');
    const out = decodeBody(headers, body);
    expect(out).toContain('plain part');
    expect(out).not.toContain('%PDF');
  });

  it('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (h, b) => {
        decodeBody(h, b);
        decodeEncodedWords(h);
        decodeQuotedPrintable(b);
        decodeBase64(b);
      }),
      { numRuns: 500 },
    );
  });
});

describe('Encoded scams are no longer hidden', () => {
  const html =
    '<p>Your account has been suspended. Verify your password immediately.</p>' +
    '<a href="https://evil-login.example.net/reset">https://www.paypal.com/security</a>';

  const raw = (cte: string, encoded: string) =>
    [
      'From: "PayPal" <service@paypal.com>',
      `Subject: =?UTF-8?B?${b64('Action required')}?=`,
      'MIME-Version: 1.0',
      'Content-Type: multipart/alternative; boundary="zz"',
      '',
      '--zz',
      'Content-Type: text/html; charset=UTF-8',
      `Content-Transfer-Encoding: ${cte}`,
      '',
      encoded,
      '--zz--',
    ].join('\n');

  it('base64 HTML body: link mismatch and scam language are found', () => {
    const r = analyseSync(raw('base64', b64(html)));
    const ids = r.findings.map((f) => f.id);
    expect(ids.some((id) => id.startsWith('link-mismatch:'))).toBe(true);
    expect(ids).toContain('language:urgency');
    expect(r.verdict.label).not.toBe('SAFE');
  });

  it('quoted-printable HTML body: same result', () => {
    const qp = html.replace(/=/g, '=3D');
    const r = analyseSync(raw('quoted-printable', qp));
    expect(r.findings.some((f) => f.id.startsWith('link-mismatch:'))).toBe(true);
    expect(r.verdict.label).not.toBe('SAFE');
  });

  it('decodes the encoded subject', () => {
    expect(parse(raw('base64', b64(html))).subject).toBe('Action required');
  });
});
