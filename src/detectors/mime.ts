/**
 * Minimal, defensive MIME decoding for pasted/uploaded emails.
 *
 * Real emails are rarely plain text: bodies are often quoted-printable or
 * base64 encoded, split into multipart sections (text/plain + text/html +
 * attachments), and subjects may use RFC 2047 "encoded words". Without
 * decoding, scam phrases and <a href> tricks hide inside the encoding.
 *
 * Rules (see .kiro/steering/security.md):
 * - never throws (callers still wrap in try/catch)
 * - no nested quantifiers on user input; all repetition is bounded
 * - recursion depth is capped
 */

const MAX_DEPTH = 5;

function bytesToText(bytes: Uint8Array, charset = 'utf-8'): string {
  try {
    return new TextDecoder(charset.toLowerCase(), { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

/** Decode a quoted-printable string (RFC 2045 §6.7). */
export function decodeQuotedPrintable(input: string, charset = 'utf-8'): string {
  // Remove soft line breaks: "=" at end of line.
  const s = input.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '=' && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
      bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const code = ch.charCodeAt(0);
      if (code < 0x80) bytes.push(code);
      else bytes.push(...new TextEncoder().encode(ch));
    }
  }
  return bytesToText(new Uint8Array(bytes), charset);
}

/** Decode base64 text into a string. Returns the input unchanged if it is not valid base64. */
export function decodeBase64(input: string, charset = 'utf-8'): string {
  const clean = input.replace(/[\r\n\t ]/g, '');
  if (!clean || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return input;
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytesToText(bytes, charset);
  } catch {
    return input;
  }
}

/** Decode RFC 2047 encoded words, e.g. =?UTF-8?B?...?= or =?utf-8?Q?...?= */
export function decodeEncodedWords(value: string): string {
  return value
    .replace(/\?=\s{1,20}=\?/g, '?==?') // whitespace between adjacent encoded words is ignored
    .replace(/=\?([A-Za-z0-9_\-]{1,40})\?([BbQq])\?([^?\s]{0,2000})\?=/g, (_m, cs: string, enc: string, text: string) => {
      if (enc.toUpperCase() === 'B') return decodeBase64(text, cs);
      return decodeQuotedPrintable(text.replace(/_/g, ' '), cs);
    });
}

function headerValue(headers: string, name: string): string {
  const unfolded = headers.replace(/\r?\n[ \t]+/g, ' ');
  const m = unfolded.match(new RegExp(`^${name}:[ \\t]*(.+)$`, 'im'));
  return m ? m[1].trim() : '';
}

function param(value: string, name: string): string {
  const m = value.match(new RegExp(`${name}\\s*=\\s*"?([^";]{1,200})"?`, 'i'));
  return m ? m[1].trim() : '';
}

function splitPart(part: string): { headers: string; body: string } {
  const sep = part.match(/\r?\n\r?\n/);
  if (!sep || sep.index === undefined) return { headers: part, body: '' };
  return { headers: part.slice(0, sep.index), body: part.slice(sep.index + sep[0].length) };
}

function decodeTransfer(body: string, cte: string, charset: string): string {
  const enc = cte.toLowerCase();
  if (enc.includes('quoted-printable')) return decodeQuotedPrintable(body, charset || 'utf-8');
  if (enc.includes('base64')) return decodeBase64(body, charset || 'utf-8');
  return body;
}

/**
 * Decode an email body given its top-level headers.
 * Returns the readable text of all text/* parts joined together
 * (attachments and other binary parts are skipped).
 */
export function decodeBody(headers: string, body: string, depth = 0): string {
  if (depth > MAX_DEPTH) return body;
  const ctype = headerValue(headers, 'Content-Type');
  const cte = headerValue(headers, 'Content-Transfer-Encoding');
  const charset = param(ctype, 'charset');

  if (/^multipart\//i.test(ctype)) {
    const boundary = param(ctype, 'boundary');
    if (!boundary) return body;
    const out: string[] = [];
    const parts = body.split(`--${boundary}`);
    // parts[0] is the preamble; a part starting with "--" is the closing delimiter.
    for (let i = 1; i < parts.length && i < 200; i++) {
      const p = parts[i];
      if (p.startsWith('--')) break;
      const { headers: ph, body: pb } = splitPart(p.replace(/^\r?\n/, ''));
      const pType = headerValue(ph, 'Content-Type') || 'text/plain';
      const disp = headerValue(ph, 'Content-Disposition');
      if (/^multipart\//i.test(pType)) {
        out.push(decodeBody(ph, pb, depth + 1));
      } else if (/^text\//i.test(pType) && !/attachment/i.test(disp)) {
        out.push(decodeTransfer(pb, headerValue(ph, 'Content-Transfer-Encoding'), param(pType, 'charset')));
      }
    }
    return out.join('\n');
  }

  if (!ctype || /^text\//i.test(ctype)) return decodeTransfer(body, cte, charset);
  return body;
}

/** Remove <style> and <script> blocks so CSS/JS text does not count as message wording. */
export function stripStyleAndScript(html: string): string {
  return html
    .replace(/<style\b[^>]{0,500}>[\s\S]{0,200000}?<\/style>/gi, ' ')
    .replace(/<script\b[^>]{0,500}>[\s\S]{0,200000}?<\/script>/gi, ' ');
}
