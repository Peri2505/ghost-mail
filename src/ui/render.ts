import type { AnalysisResult } from '../detectors/analyse.js';
import type { Finding, Verdict } from '../detectors/types.js';
import { createBooSvg } from './boo.js';

/** Re-export Finding type alias used by property test P7 */
export type { Finding } from '../detectors/types.js';

/** Set the progress window state. */
export function showProgress(visible: boolean, msg?: string, pct?: number): void {
  const win = document.getElementById('progress-window');
  const fill = document.querySelector<HTMLElement>('.progress-fill');
  const label = document.querySelector<HTMLElement>('.progress-msg');
  if (!win) return;
  if (visible) {
    win.classList.add('visible');
  } else {
    win.classList.remove('visible');
  }
  if (fill && pct !== undefined) {
    fill.style.width = `${pct}%`;
  }
  if (label && msg) {
    label.textContent = msg; // textContent only – no innerHTML
  }
}

/** Skull icons for severity 1–3. */
function skulls(severity: 1 | 2 | 3): string {
  return '💀'.repeat(severity);
}

/** Render a single finding as a <details> element (no innerHTML, all textContent). */
function renderFinding(finding: Finding): HTMLElement {
  const item = document.createElement('li');
  item.className = 'finding-item';

  const details = document.createElement('details');

  const summary = document.createElement('summary');
  summary.className = 'finding-summary';
  summary.setAttribute('tabindex', '0');

  const skullSpan = document.createElement('span');
  skullSpan.className = 'skulls';
  skullSpan.setAttribute('aria-label', `Severity ${finding.severity}`);
  skullSpan.textContent = skulls(finding.severity);

  const titleSpan = document.createElement('span');
  titleSpan.className = 'finding-title';
  titleSpan.textContent = finding.title;

  summary.appendChild(skullSpan);
  summary.appendChild(titleSpan);

  const detailsContent = document.createElement('div');
  detailsContent.className = 'finding-details';

  const explanation = document.createElement('p');
  explanation.className = 'finding-explanation';
  explanation.textContent = finding.explanation;

  const evidence = document.createElement('pre');
  evidence.className = 'finding-evidence';
  evidence.textContent = finding.evidence; // MUST use textContent – per security steering

  const tip = document.createElement('p');
  tip.className = 'finding-tip';
  tip.textContent = finding.tip;

  detailsContent.appendChild(explanation);
  detailsContent.appendChild(evidence);
  detailsContent.appendChild(tip);

  details.appendChild(summary);
  details.appendChild(detailsContent);
  item.appendChild(details);

  return item;
}

/** Verdict label CSS class. */
function verdictClass(verdict: Verdict): string {
  if (verdict.label === 'SAFE') return 'verdict-safe';
  if (verdict.label === 'SUSPICIOUS') return 'verdict-suspicious';
  return 'verdict-possessed';
}

/** Verdict message from Boo. */
function booMessage(verdict: Verdict, findingCount: number): string {
  if (verdict.label === 'SAFE') {
    return findingCount === 0
      ? "Looks clean to me! I didn't spot anything spooky in here."
      : `Probably fine, but I found ${findingCount} thing${findingCount > 1 ? 's' : ''} worth a look.`;
  }
  if (verdict.label === 'SUSPICIOUS') {
    return `Ooooh, this looks suspicious! I found ${findingCount} red flag${findingCount > 1 ? 's' : ''}. Proceed with caution.`;
  }
  return `BOO! This message looks like a scam! I found ${findingCount} serious red flag${findingCount > 1 ? 's' : ''}. Do NOT click anything!`;
}

/** Render the full analysis result into the result window. */
export function renderResult(result: AnalysisResult): void {
  const win = document.getElementById('result-window');
  if (!win) return;

  const booContainer = document.getElementById('boo-container');
  if (booContainer) {
    // Clear and rebuild Boo + speech bubble
    booContainer.innerHTML = '';

    const booSvg = createBooSvg();
    booContainer.appendChild(booSvg);

    const bubble = document.createElement('div');
    bubble.id = 'speech-bubble';

    const verdictLabel = document.createElement('span');
    verdictLabel.className = `verdict-label ${verdictClass(result.verdict)}`;
    verdictLabel.textContent = result.verdict.label;

    const verdictScore = document.createElement('span');
    verdictScore.className = 'verdict-score';
    verdictScore.textContent = `Spook score: ${result.verdict.score} / 100`;

    const booMsg = document.createElement('p');
    booMsg.textContent = booMessage(result.verdict, result.findings.length);

    bubble.appendChild(verdictLabel);
    bubble.appendChild(verdictScore);
    bubble.appendChild(booMsg);
    booContainer.appendChild(bubble);
  }

  const list = document.getElementById('findings-list');
  if (list) {
    list.innerHTML = '';
    if (result.findings.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No red flags found.';
      empty.style.padding = '8px';
      empty.style.color = 'var(--safe-color)';
      empty.style.fontSize = '10px';
      list.appendChild(empty);
    } else {
      for (const finding of result.findings) {
        list.appendChild(renderFinding(finding));
      }
    }
  }

  win.classList.add('visible');
}

/** Hide the result window. */
export function hideResult(): void {
  const win = document.getElementById('result-window');
  win?.classList.remove('visible');
}
