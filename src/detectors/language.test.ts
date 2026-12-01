import { describe, it, expect } from 'vitest';
import { language } from './language.js';
import type { Message } from './types.js';

function makeMsg(body: string): Message {
  return {
    fromName: '',
    fromAddress: '',
    fromDomain: null,
    replyToDomain: null,
    returnPathDomain: null,
    subject: '',
    authResults: '',
    body,
    links: [],
    attachments: [],
  };
}

describe('language detector', () => {
  it('detects urgency', () => {
    const f = language(makeMsg('Act now or your account will be suspended!'));
    expect(f.some((x) => x.id === 'language:urgency')).toBe(true);
  });

  it('detects threats', () => {
    const f = language(makeMsg('Legal action will be taken against you.'));
    expect(f.some((x) => x.id === 'language:threat')).toBe(true);
  });

  it('detects credential request', () => {
    const f = language(makeMsg('Please verify your password to continue.'));
    expect(f.some((x) => x.id === 'language:credentials')).toBe(true);
  });

  it('detects gift card request', () => {
    const f = language(makeMsg('Buy a gift card and send us the code.'));
    expect(f.some((x) => x.id === 'language:gift-card')).toBe(true);
  });

  it('detects prize claim', () => {
    const f = language(makeMsg('Congratulations! You have been selected as a winner.'));
    expect(f.some((x) => x.id === 'language:prize')).toBe(true);
  });

  it('reports each category only once even if multiple phrases match', () => {
    const body = 'Act now! Urgent! Respond immediately! You have 24 hours!';
    const f = language(makeMsg(body));
    const urgencyFindings = f.filter((x) => x.id === 'language:urgency');
    expect(urgencyFindings).toHaveLength(1);
  });

  it('evidence contains the matched phrase', () => {
    const f = language(makeMsg('Act now before it is too late.'));
    const urgency = f.find((x) => x.id === 'language:urgency');
    expect(urgency?.evidence).toBeTruthy();
    expect(typeof urgency?.evidence).toBe('string');
  });

  it('reports nothing for a clean message', () => {
    const f = language(makeMsg('Hi! Hope you are doing well. See you tomorrow!'));
    expect(f).toHaveLength(0);
  });
});

describe('fee requests', () => {
  it('flags a small customs-fee request', async () => {
    const { parse } = await import('./parse.js');
    const ids = language(parse('Your parcel is held. Pay the outstanding customs fee of £1.49 to release it.')).map((f) => f.id);
    expect(ids).toContain('language:fee');
  });
});
