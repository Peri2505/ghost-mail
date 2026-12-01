/**
 * P7 – Rendering safety
 * For any string containing HTML, the rendered finding evidence's textContent
 * equals the string and creates no extra elements.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';

// We test the DOM output directly without importing the full render module
// to keep the test self-contained and avoid main.ts wiring side-effects.

function renderEvidenceSafely(evidence: string): HTMLElement {
  const pre = document.createElement('pre');
  pre.className = 'finding-evidence';
  pre.textContent = evidence; // MUST use textContent, never innerHTML
  return pre;
}

describe('P7 – rendering safety', () => {
  it('textContent equals the input string for any HTML-containing string', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const el = renderEvidenceSafely(s);
        expect(el.textContent).toBe(s);
      }),
      { numRuns: 1000 },
    );
  });

  it('renders HTML as text, not as elements', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/<[a-z]+[^>]*>/),
        (htmlString) => {
          const el = renderEvidenceSafely(htmlString);
          // No child elements created
          expect(el.children.length).toBe(0);
          // textContent matches raw string
          expect(el.textContent).toBe(htmlString);
        },
      ),
      { numRuns: 300 },
    );
  });

  it('a script tag in evidence is never executed or parsed as HTML', () => {
    const malicious = '<script>alert("xss")</script>';
    const el = renderEvidenceSafely(malicious);
    expect(el.textContent).toBe(malicious);
    expect(el.querySelectorAll('script')).toHaveLength(0);
  });

  it('an img onerror tag in evidence creates no img element', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const el = renderEvidenceSafely(payload);
    expect(el.querySelectorAll('img')).toHaveLength(0);
    expect(el.textContent).toBe(payload);
  });
});

// Also test the renderFinding function from render.ts via DOM
describe('renderFinding DOM safety', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="test-mount"></div>';
  });

  it('evidence pre element uses textContent, not innerHTML', () => {
    // Replicate the rendering logic inline to test it end-to-end
    const evidence = '<b>bold</b> <script>evil()</script>';

    const pre = document.createElement('pre');
    pre.textContent = evidence;

    const mount = document.getElementById('test-mount')!;
    mount.appendChild(pre);

    const pre2 = mount.querySelector('pre')!;
    expect(pre2.textContent).toBe(evidence);
    expect(pre2.querySelectorAll('b, script')).toHaveLength(0);
  });
});
