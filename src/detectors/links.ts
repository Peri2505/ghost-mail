import type { Finding, Message } from './types.js';
import { extractDomain } from './parse.js';

/** Extract the domain part from a URL's visible text if it looks like a domain/URL. */
function domainFromText(text: string): string | null {
  const stripped = text.trim();
  if (!stripped) return null;
  // If the text looks like a URL with a scheme, parse it
  if (/^https?:\/\//i.test(stripped)) {
    return extractDomain(stripped);
  }
  // If text looks like a plain domain (contains a dot, no spaces, no HTML)
  if (/^[a-z0-9\-\.]+\.[a-z]{2,}$/i.test(stripped) && !stripped.includes(' ')) {
    return extractDomain(`https://${stripped}`);
  }
  return null;
}

export function links(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const link of msg.links) {
    if (!link.domain) continue;
    const textDomain = domainFromText(link.text);
    if (!textDomain) continue;

    const realDomain = link.domain.toLowerCase();
    const shownDomain = textDomain.toLowerCase();

    if (realDomain !== shownDomain) {
      const id = `link-mismatch:${shownDomain}:${realDomain}`;
      if (!seen.has(id)) {
        seen.add(id);
        findings.push({
          id,
          severity: 3,
          title: 'Link text does not match destination',
          explanation: `The link appears to go to "${shownDomain}" but actually points to "${realDomain}".`,
          tip: 'Hover over links before clicking to verify the real destination. When in doubt, navigate to the site directly.',
          evidence: `Shown: ${link.text} → Actual: ${link.href}`,
        });
      }
    }
  }

  return findings;
}
