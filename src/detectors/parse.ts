import type { Link, Message } from './types.js';
import { decodeBody, decodeEncodedWords, stripStyleAndScript } from './mime.js';

/** Extract the registrable domain from a URL string. Returns null on failure. */
export function extractDomain(raw: string): string | null {
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    const hostname = url.hostname.toLowerCase();
    if (!hostname) return null;
    return hostname;
  } catch {
    return null;
  }
}

/** Pull the first header value for a given name (case-insensitive). */
function getHeader(headers: string, name: string): string {
  // Unfold RFC 5322 folded headers (CRLF followed by whitespace continues the line).
  const unfolded = headers.replace(/\r?\n[ \t]+/g, ' ');
  const re = new RegExp(`^${name}:[ \\t]*(.+)$`, 'im');
  const m = unfolded.match(re);
  return m ? m[1].trim() : '';
}

/** Parse a From header value like "Display Name <addr@domain>" or bare "addr@domain". */
function parseFrom(value: string): { name: string; address: string; domain: string | null } {
  const angleMatch = value.match(/^(.*?)<([^>]+)>\s*$/);
  if (angleMatch) {
    const name = angleMatch[1].trim().replace(/^["']|["']$/g, '').trim();
    const address = angleMatch[2].trim();
    const domain = extractDomain(`https://${address.split('@').pop() ?? ''}`);
    return { name, address, domain };
  }
  const bare = value.trim();
  const atIdx = bare.lastIndexOf('@');
  if (atIdx !== -1) {
    const domain = extractDomain(`https://${bare.slice(atIdx + 1)}`);
    return { name: '', address: bare, domain };
  }
  return { name: bare, address: '', domain: null };
}

/** Extract the domain from a header that contains an email address. */
function domainFromEmailHeader(value: string): string | null {
  const angleMatch = value.match(/<([^>]+)>/);
  const addr = angleMatch ? angleMatch[1] : value.trim();
  const atIdx = addr.lastIndexOf('@');
  if (atIdx === -1) return null;
  return extractDomain(`https://${addr.slice(atIdx + 1)}`);
}

/**
 * Extract HTML anchor links: <a href="...">visible text</a>
 * Uses a simple regex to avoid DOM usage in detectors (and any XSS risk).
 * Per security steering: only parse links as strings with new URL() inside try/catch.
 */
function extractHtmlLinks(text: string): Link[] {
  const links: Link[] = [];
  // Non-greedy, no nested quantifiers on user data
  const anchorRe = /<a\s[^>]*?href\s*=\s*["']([^"']{1,2000})["'][^>]*?>([\s\S]{0,500}?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorRe.exec(text)) !== null) {
    const href = m[1].trim();
    const rawText = m[2].replace(/<[^>]{0,2000}>/g, '').trim();
    links.push({ text: rawText, href, domain: extractDomain(href) });
  }
  return links;
}

/** Extract bare URLs from plain text (not inside HTML attributes). */
function extractBareUrls(text: string): Link[] {
  const links: Link[] = [];
  // Match http(s):// URLs; limit length to avoid catastrophic backtracking
  const urlRe = /https?:\/\/[^\s<>"']{1,500}/gi;
  let m: RegExpExecArray | null;
  while ((m = urlRe.exec(text)) !== null) {
    const href = m[0];
    // Skip if already captured as an anchor href (allow some duplicates; dedup in caller)
    links.push({ text: href, href, domain: extractDomain(href) });
  }
  return links;
}

/** Extract attachment filenames from Content-Disposition and name= parameters. */
function extractAttachments(raw: string): string[] {
  const attachments: string[] = [];
  // Content-Disposition: attachment; filename="something.exe"
  const dispositionRe = /Content-Disposition:\s*attachment[^;\n]{0,100};?\s*(?:.*?filename\s*=\s*["']?([^"'\r\n;]{1,200})["']?)/gi;
  let m: RegExpExecArray | null;
  while ((m = dispositionRe.exec(raw)) !== null) {
    attachments.push(m[1].trim());
  }
  // name= parameter (MIME)
  const nameRe = /(?:^|;)\s*name\s*=\s*["']?([^"'\r\n;]{1,200})["']?/gim;
  while ((m = nameRe.exec(raw)) !== null) {
    const name = m[1].trim();
    if (!attachments.includes(name)) attachments.push(name);
  }
  return attachments;
}

/**
 * Detect whether the input looks like it has RFC 5322 headers.
 * We look for at least two lines that follow "Name: value" at the very start.
 */
function hasHeaders(raw: string): boolean {
  const lines = raw.slice(0, 2000).split(/\r?\n/);
  let count = 0;
  for (const line of lines) {
    if (line === '' || line === '\r') break;
    if (/^[A-Za-z\-]+:\s/.test(line)) count++;
  }
  return count >= 2;
}

/**
 * Split a raw email into header block and body.
 * The blank line after headers separates them.
 */
function splitHeadersBody(raw: string): { headers: string; body: string } {
  const sep = raw.match(/\r?\n\r?\n/);
  if (!sep || sep.index === undefined) return { headers: '', body: raw };
  return {
    headers: raw.slice(0, sep.index),
    body: raw.slice(sep.index + sep[0].length),
  };
}

/**
 * Parse a raw email or SMS/text message into a structured Message.
 * This function MUST NEVER THROW.
 */
export function parse(raw: string): Message {
  try {
    const isEmail = hasHeaders(raw);
    const split = isEmail ? splitHeadersBody(raw) : { headers: '', body: raw };
    const headers = split.headers;
    // Decode quoted-printable / base64 / multipart so scam text and links are visible.
    const body = isEmail ? stripStyleAndScript(decodeBody(headers, split.body)) : split.body;

    const fromValue = decodeEncodedWords(getHeader(headers, 'From'));
    const { name: fromName, address: fromAddress, domain: fromDomain } = parseFrom(fromValue);

    const replyToValue = getHeader(headers, 'Reply-To');
    const replyToDomain = replyToValue ? domainFromEmailHeader(replyToValue) : null;

    const returnPathValue = getHeader(headers, 'Return-Path');
    const returnPathDomain = returnPathValue ? domainFromEmailHeader(returnPathValue) : null;

    const subject = decodeEncodedWords(getHeader(headers, 'Subject'));
    const authResults = getHeader(headers, 'Authentication-Results');

    // Links: HTML anchors first, then bare URLs in body (anchors take priority)
    const anchorLinks = extractHtmlLinks(body);
    const anchorHrefs = new Set(anchorLinks.map((l) => l.href));
    const bareLinks = extractBareUrls(body).filter((l) => !anchorHrefs.has(l.href));
    const links: Link[] = [...anchorLinks, ...bareLinks];

    const attachments = extractAttachments(raw).map(decodeEncodedWords);

    return {
      fromName,
      fromAddress,
      fromDomain,
      replyToDomain,
      returnPathDomain,
      subject,
      authResults,
      body,
      links,
      attachments,
    };
  } catch {
    // Fallback: return an empty Message so the app never crashes
    return {
      fromName: '',
      fromAddress: '',
      fromDomain: null,
      replyToDomain: null,
      returnPathDomain: null,
      subject: '',
      authResults: '',
      body: raw,
      links: [],
      attachments: [],
    };
  }
}
