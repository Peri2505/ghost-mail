import type { Finding, Message } from './types.js';

const DANGEROUS_EXTENSIONS = new Set([
  '.exe', '.scr', '.js', '.vbs', '.bat', '.cmd',
  '.iso', '.html', '.htm', '.docm', '.xlsm',
]);

/** Extract the file extension (lowercase) from a filename. */
function ext(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx === -1) return '';
  return filename.slice(idx).toLowerCase();
}

/** Detect double extensions like "invoice.pdf.exe". */
function hasDoubleExtension(filename: string): boolean {
  // Split by dots; if there are >= 2 extensions and the last one is dangerous
  const parts = filename.split('.');
  if (parts.length < 3) return false;
  const lastExt = `.${parts[parts.length - 1].toLowerCase()}`;
  const secondLastExt = `.${parts[parts.length - 2].toLowerCase()}`;
  // Dangerous last extension + any second extension = double extension trick
  return DANGEROUS_EXTENSIONS.has(lastExt) && secondLastExt.length > 1;
}

export function attachments(msg: Message): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const name of msg.attachments) {
    const extension = ext(name);
    const double = hasDoubleExtension(name);

    if (double) {
      const id = `attachment:double-ext:${name}`;
      if (!seen.has(id)) {
        seen.add(id);
        findings.push({
          id,
          severity: 3,
          title: 'Double-extension attachment',
          explanation: `"${name}" uses a double extension to disguise an executable as a harmless file.`,
          tip: 'Never open attachments with double extensions. The real file type is the last extension.',
          evidence: name,
        });
      }
    } else if (DANGEROUS_EXTENSIONS.has(extension)) {
      const id = `attachment:dangerous-ext:${extension}`;
      if (!seen.has(id)) {
        seen.add(id);
        findings.push({
          id,
          severity: 3,
          title: `Dangerous attachment type (${extension})`,
          explanation: `The attachment "${name}" has a file type that can run code on your device.`,
          tip: 'Do not open this attachment. If you were not expecting it, delete the email.',
          evidence: name,
        });
      }
    }
  }

  return findings;
}
