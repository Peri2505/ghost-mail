import { describe, it, expect } from 'vitest';
import { auth } from './auth.js';
import type { Message } from './types.js';

function makeMsg(authResults: string): Message {
  return {
    fromName: '',
    fromAddress: '',
    fromDomain: null,
    replyToDomain: null,
    returnPathDomain: null,
    subject: '',
    authResults,
    body: '',
    links: [],
    attachments: [],
  };
}

describe('auth detector', () => {
  it('flags spf=fail', () => {
    const findings = auth(makeMsg('spf=fail dkim=pass dmarc=pass'));
    expect(findings.some((f) => f.id === 'auth:spf-fail')).toBe(true);
  });

  it('flags dkim=fail', () => {
    const findings = auth(makeMsg('spf=pass dkim=fail dmarc=pass'));
    expect(findings.some((f) => f.id === 'auth:dkim-fail')).toBe(true);
  });

  it('flags dmarc=fail with severity 3', () => {
    const findings = auth(makeMsg('spf=pass dkim=pass dmarc=fail'));
    const f = findings.find((x) => x.id === 'auth:dmarc-fail');
    expect(f).toBeDefined();
    expect(f?.severity).toBe(3);
  });

  it('reports all three failures simultaneously', () => {
    const findings = auth(makeMsg('spf=fail dkim=fail dmarc=fail'));
    expect(findings).toHaveLength(3);
  });

  it('reports nothing on passing authentication', () => {
    expect(auth(makeMsg('spf=pass dkim=pass dmarc=pass'))).toHaveLength(0);
  });

  it('reports nothing on empty authResults', () => {
    expect(auth(makeMsg(''))).toHaveLength(0);
  });

  it('is case-insensitive', () => {
    const findings = auth(makeMsg('SPF=FAIL DKIM=FAIL DMARC=FAIL'));
    expect(findings).toHaveLength(3);
  });
});
