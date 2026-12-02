import { describe, it, expect } from 'vitest';
import { coldPitch } from './coldPitch.js';
import { auth, forwardedButOriginallyPassed } from './auth.js';
import { parse } from './parse.js';
import { analyseSync } from './analyse.js';
import { safeSample } from '../samples/safe.js';
// Anonymized copy of a real SEO-spam email from a Gmail spam folder.
import seoSpam from '../../tests/fixtures/seo-spam.eml?raw';

const msg = (from: string, subject: string, body: string) =>
  parse(`From: ${from}\nSubject: ${subject}\n\n${body}`);

describe('Cold sales spam', () => {
  it('flags an SEO pitch from a free email account', () => {
    const ids = coldPitch(msg('Sam <seo.offers.demo@gmail.com>', 'Google Top Ranking Offer', 'We can boost your traffic with SEO.')).map((f) => f.id);
    expect(ids).toContain('cold-pitch:free-mail');
  });

  it('does not flag the same pitch from a company domain', () => {
    expect(coldPitch(msg('Acme <hello@acme-agency.com>', 'SEO services', 'We offer SEO.'))).toHaveLength(0);
  });

  it('does not flag a normal note from a friend on Gmail', () => {
    expect(coldPitch(msg('Maya <maya@gmail.com>', 'Coffee?', 'Are we still on for Saturday? Send me the pricing for the cake.'))).toHaveLength(0);
  });

  it('flags fake follow-up pressure on a Re: subject', () => {
    const ids = coldPitch(msg('X <x@yahoo.com>', 'Re: Offer', "This will be my final follow-up, as I haven't heard back.")).map((f) => f.id);
    expect(ids).toContain('cold-pitch:follow-up');
  });

  it('keeps the built-in Safe sample SAFE', () => {
    expect(analyseSync(safeSample).verdict.label).toBe('SAFE');
  });
});

describe('DMARC after forwarding (ARC)', () => {
  const forwarded =
    'mx.google.com; dkim=pass header.i=@list.example; arc=pass (i=3 spf=pass spfdomain=gmail.com dkim=pass dkdomain=gmail.com dmarc=pass fromdomain=gmail.com); spf=none; dmarc=fail (p=NONE) header.from=gmail.com';

  it('recognises a forwarded message whose original passed', () => {
    expect(forwardedButOriginallyPassed(forwarded)).toBe(true);
    expect(forwardedButOriginallyPassed('dmarc=fail (p=REJECT)')).toBe(false);
    expect(forwardedButOriginallyPassed('arc=pass (i=1 dmarc=fail)')).toBe(false);
  });

  it('downgrades DMARC fail to a small flag when ARC shows the original passed', () => {
    const m = parse(`From: a@gmail.com\nAuthentication-Results: ${forwarded}\n\nhi`);
    const f = auth(m);
    expect(f.map((x) => x.id)).toEqual(['auth:dmarc-forwarded']);
    expect(f[0].severity).toBe(1);
  });

  it('still treats a plain DMARC failure as serious', () => {
    const m = parse('From: a@paypal.com\nAuthentication-Results: mx; dmarc=fail (p=REJECT)\n\nhi');
    expect(auth(m)[0]).toMatchObject({ id: 'auth:dmarc-fail', severity: 3 });
  });
});

describe('Real spam email from the inbox (fixture)', () => {
  it('is SUSPICIOUS for the right reasons', () => {
    const r = analyseSync(seoSpam);
    const ids = r.findings.map((f) => f.id);
    expect(r.verdict.label).toBe('SUSPICIOUS');
    expect(ids).toContain('cold-pitch:free-mail');
    expect(ids).toContain('cold-pitch:follow-up');
    expect(ids).toContain('auth:dmarc-forwarded');
    expect(ids).not.toContain('auth:dmarc-fail');
  });
});
