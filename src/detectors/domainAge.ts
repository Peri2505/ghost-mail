import type { Finding, Message } from './types.js';
import { registrablePart } from './lookalike.js';

const TIMEOUT_MS = 4000;
const DAYS_THRESHOLD = 30;

/** Cache: domain → registration date (or null if unknown) */
const cache = new Map<string, Date | null>();

/** Fetch the RDAP record for a domain and return the registration date. */
async function fetchRegistrationDate(domain: string): Promise<Date | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`https://rdap.org/domain/${domain}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== 'object') return null;
    const events = (data as Record<string, unknown>)['events'];
    if (!Array.isArray(events)) return null;
    for (const ev of events) {
      if (
        ev &&
        typeof ev === 'object' &&
        (ev as Record<string, unknown>)['eventAction'] === 'registration'
      ) {
        const dateStr = (ev as Record<string, unknown>)['eventDate'];
        if (typeof dateStr === 'string') {
          const d = new Date(dateStr);
          if (!isNaN(d.getTime())) return d;
        }
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Returns the registrable domain (e.g. "paypal" from "paypal.com") with TLD for RDAP. */
function rdapDomain(hostname: string): string {
  // Use the full hostname without subdomains: take last two parts
  const parts = hostname.toLowerCase().split('.');
  if (parts.length <= 1) return hostname;
  return parts.slice(-2).join('.');
}

async function checkDomain(domain: string | null): Promise<Finding | null> {
  if (!domain) return null;

  const rdap = rdapDomain(domain);

  if (cache.has(rdap)) {
    const cached = cache.get(rdap);
    if (!cached) return null;
    const ageMs = Date.now() - cached.getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    if (ageDays < DAYS_THRESHOLD) {
      return makeFinding(domain, cached, ageDays);
    }
    return null;
  }

  const regDate = await fetchRegistrationDate(rdap);
  cache.set(rdap, regDate);

  if (!regDate) return null;
  const ageMs = Date.now() - regDate.getTime();
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  if (ageDays < DAYS_THRESHOLD) {
    return makeFinding(domain, regDate, ageDays);
  }
  return null;
}

function makeFinding(domain: string, regDate: Date, ageDays: number): Finding {
  const days = Math.floor(ageDays);
  return {
    id: `domain-age:${domain}`,
    severity: 2,
    title: 'Recently registered domain',
    explanation: `The domain "${domain}" was registered only ${days} day${days === 1 ? '' : 's'} ago. Scam domains are often freshly registered.`,
    tip: 'Be very cautious with emails from newly registered domains, especially those impersonating well-known companies.',
    evidence: `${domain} registered on ${regDate.toISOString().slice(0, 10)} (${days} days ago)`,
  };
}

export const _cacheForTesting = cache;

export async function domainAge(msg: Message): Promise<Finding[]> {
  const domains: Set<string> = new Set();

  if (msg.fromDomain) {
    const reg = registrablePart(msg.fromDomain);
    if (reg) domains.add(rdapDomain(msg.fromDomain));
  }
  for (const link of msg.links) {
    if (link.domain) domains.add(rdapDomain(link.domain));
  }

  const results = await Promise.all(
    Array.from(domains).map((d) => checkDomain(d)),
  );

  return results.filter((f): f is Finding => f !== null);
}
