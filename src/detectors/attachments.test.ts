import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { attachments } from './attachments.js';
import type { Message } from './types.js';

function makeMsg(attList: string[]): Message {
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
    attachments: attList,
  };
}

const DANGEROUS = ['.exe', '.scr', '.js', '.vbs', '.bat', '.cmd', '.iso', '.html', '.htm', '.docm', '.xlsm'];

// ===== P6: Double extension =====
describe('P6 – double extension', () => {
  it('flags any safe-looking base name + dangerous extension as a double extension', () => {
    fc.assert(
      fc.property(
        // safe base: letters/digits + a benign extension
        fc.stringMatching(/^[a-z]{3,10}$/),
        fc.constantFrom(...DANGEROUS),
        (base, dangerExt) => {
          const name = `${base}.pdf${dangerExt}`;
          const findings = attachments(makeMsg([name]));
          expect(findings.length).toBeGreaterThan(0);
          expect(findings.some((f) => f.id.startsWith('attachment:double-ext'))).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('attachments detector – unit', () => {
  it('flags .exe attachment', () => {
    const findings = attachments(makeMsg(['malware.exe']));
    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0].severity).toBe(3);
  });

  it('flags .docm attachment', () => {
    expect(attachments(makeMsg(['report.docm'])).length).toBeGreaterThan(0);
  });

  it('flags double extension invoice.pdf.exe', () => {
    const findings = attachments(makeMsg(['invoice.pdf.exe']));
    expect(findings.some((f) => f.id.startsWith('attachment:double-ext'))).toBe(true);
  });

  it('does not flag safe .pdf attachment', () => {
    expect(attachments(makeMsg(['report.pdf']))).toHaveLength(0);
  });

  it('does not flag safe .docx attachment', () => {
    expect(attachments(makeMsg(['document.docx']))).toHaveLength(0);
  });

  it('reports nothing for empty attachment list', () => {
    expect(attachments(makeMsg([]))).toHaveLength(0);
  });

  it('de-duplicates findings for the same extension', () => {
    const findings = attachments(makeMsg(['a.exe', 'b.exe']));
    const exeFindings = findings.filter((f) => f.id === 'attachment:dangerous-ext:.exe');
    expect(exeFindings).toHaveLength(1);
  });
});
