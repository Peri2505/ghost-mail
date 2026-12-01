import { describe, it, expect, beforeEach, vi } from 'vitest';
import { initStartMenu, type SampleName } from './startMenu.js';
// Vite's ?raw import gives the real index.html as a string, so tests track the markup.
import html from '../../index.html?raw';

function setup() {
  // Load the real markup (body only) so tests track index.html.
  const body = html.slice(html.indexOf('<body'), html.lastIndexOf('</body>'));
  document.body.outerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '') + '</body>';
  const onSample = vi.fn();
  const ctrl = initStartMenu(document, { onSample: (n: SampleName) => onSample(n) })!;
  const btn = document.getElementById('start-btn') as HTMLButtonElement;
  const menu = document.getElementById('start-menu') as HTMLElement;
  return { ctrl, btn, menu, onSample };
}

const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('Start menu', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => {
    s = setup();
  });

  it('starts closed', () => {
    expect(s.menu.hidden).toBe(true);
    expect(s.btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens on click and focuses the first item', () => {
    s.btn.click();
    expect(s.menu.hidden).toBe(false);
    expect(s.btn.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toContain('About');
  });

  it('toggles closed on a second click', () => {
    s.btn.click();
    s.btn.click();
    expect(s.menu.hidden).toBe(true);
  });

  it('moves with arrow keys and wraps around', () => {
    s.btn.click();
    key(s.menu, 'ArrowUp');
    expect(document.activeElement?.textContent).toContain('GitHub');
    key(s.menu, 'ArrowDown');
    expect(document.activeElement?.textContent).toContain('About');
  });

  it('closes on Escape and returns focus to Start', () => {
    s.btn.click();
    key(s.menu, 'Escape');
    expect(s.menu.hidden).toBe(true);
    expect(document.activeElement).toBe(s.btn);
  });

  it('closes when clicking outside', () => {
    s.btn.click();
    document.getElementById('desktop')!.click();
    expect(s.menu.hidden).toBe(true);
  });

  it('opens the About window, and OK closes it', () => {
    s.btn.click();
    (s.menu.querySelector('[data-action="about"]') as HTMLElement).click();
    const about = document.getElementById('about-window')!;
    expect(about.hidden).toBe(false);
    expect(s.menu.hidden).toBe(true);
    (about.querySelector('.info-ok') as HTMLElement).click();
    expect(about.hidden).toBe(true);
  });

  it('shows only one info window at a time', () => {
    s.ctrl.showWindow('about-window');
    s.ctrl.showWindow('help-window');
    expect(document.getElementById('about-window')!.hidden).toBe(true);
    expect(document.getElementById('help-window')!.hidden).toBe(false);
  });

  it.each(['safe', 'suspicious', 'possessed'] as SampleName[])('loads the %s sample', (name) => {
    s.btn.click();
    (s.menu.querySelector(`[data-action="sample-${name}"]`) as HTMLElement).click();
    expect(s.onSample).toHaveBeenCalledWith(name);
    expect(s.menu.hidden).toBe(true);
  });

  it('opens the GitHub link safely in a new tab', () => {
    const a = s.menu.querySelector('a[role="menuitem"]') as HTMLAnchorElement;
    expect(a.href).toBe('https://github.com/Peri2505/ghost-mail');
    expect(a.target).toBe('_blank');
    expect(a.rel).toContain('noopener');
  });
});
