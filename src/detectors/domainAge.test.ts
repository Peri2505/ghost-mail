import { describe, it, expect, vi, beforeEach } from 'vitest';
import { domainAge, _cacheForTesting } from './domainAge.js';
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

function recentDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 5); // 5 days ago
  return d.toISOString();
}

function oldDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 2); // 2 years ago
  return d.toISOString();
}

describe('domainAge detector', () => {
  beforeEach(() => {
    _cacheForTesting.clear();
    vi.restoreAllMocks();
  });

  it('reports a finding when registration date is < 30 days ago', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        events: [{ eventAction: 'registration', eventDate: recentDate() }],
      }),
    }));

    const msg = makeMsg({ fromDomain: 'brand-new-domain.com' });
    const findings = await domainAge(msg);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0].severity).toBe(2);
  });

  it('reports no finding when registration date is > 30 days ago', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        events: [{ eventAction: 'registration', eventDate: oldDate() }],
      }),
    }));

    const msg = makeMsg({ fromDomain: 'old-domain.com' });
    const findings = await domainAge(msg);
    expect(findings).toHaveLength(0);
  });

  it('silently skips when fetch fails (network error)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));
    const msg = makeMsg({ fromDomain: 'unreachable.com' });
    const findings = await domainAge(msg);
    expect(findings).toHaveLength(0);
  });

  it('silently skips when response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    const msg = makeMsg({ fromDomain: 'notfound.com' });
    const findings = await domainAge(msg);
    expect(findings).toHaveLength(0);
  });

  it('uses cached result on second call', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        events: [{ eventAction: 'registration', eventDate: recentDate() }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const msg = makeMsg({ fromDomain: 'fresh-domain.com' });
    await domainAge(msg);
    await domainAge(msg);
    // fetch should be called once; second call uses cache
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns empty array when fromDomain is null', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const msg = makeMsg({ fromDomain: null });
    const findings = await domainAge(msg);
    expect(findings).toHaveLength(0);
  });
});
