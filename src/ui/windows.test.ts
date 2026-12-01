import { describe, it, expect, beforeEach } from 'vitest';
import { initWindows, type WindowController } from './windows.js';
import html from '../../index.html?raw';

function setup(): WindowController {
  const body = html.slice(html.indexOf('<body'), html.lastIndexOf('</body>'));
  document.body.outerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '') + '</body>';
  return initWindows(document);
}

const $ = (id: string) => document.getElementById(id)!;
const btn = (win: string, action: string) =>
  $(win).querySelector<HTMLButtonElement>(`[data-win="${action}"]`)!;
const tasks = () => Array.from($('taskbar-tasks').querySelectorAll('.task-btn'));

describe('Window controls', () => {
  let w: WindowController;
  beforeEach(() => {
    w = setup();
  });

  it('window buttons are real, labelled, focusable buttons', () => {
    for (const id of ['main-window', 'result-window']) {
      for (const a of ['minimize', 'maximize', 'close']) {
        const b = btn(id, a);
        expect(b.tagName).toBe('BUTTON');
        expect(b.getAttribute('aria-label')).toBeTruthy();
        expect(b.tabIndex).not.toBe(-1);
      }
    }
  });

  it('minimize hides the window and adds a taskbar button', () => {
    btn('main-window', 'minimize').click();
    expect($('main-window').classList.contains('minimized')).toBe(true);
    expect(tasks()).toHaveLength(1);
    expect(tasks()[0].textContent).toContain('Ghost Mail');
  });

  it('clicking the taskbar button restores the window', () => {
    btn('main-window', 'minimize').click();
    (tasks()[0] as HTMLButtonElement).click();
    expect($('main-window').classList.contains('minimized')).toBe(false);
    expect(tasks()).toHaveLength(0);
  });

  it('minimizing twice adds only one taskbar button', () => {
    w.minimize('main-window');
    w.minimize('main-window');
    expect(tasks()).toHaveLength(1);
  });

  it('maximize toggles and swaps the icon', () => {
    const b = btn('main-window', 'maximize');
    b.click();
    expect($('main-window').classList.contains('maximized')).toBe(true);
    expect(b.textContent).toBe('❐');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    b.click();
    expect($('main-window').classList.contains('maximized')).toBe(false);
    expect(b.textContent).toBe('□');
  });

  it('only one window is maximized at a time', () => {
    w.toggleMaximize('main-window');
    w.toggleMaximize('result-window');
    expect($('main-window').classList.contains('maximized')).toBe(false);
    expect($('result-window').classList.contains('maximized')).toBe(true);
  });

  it('closing the main window shows the desktop icon, which reopens it', () => {
    btn('main-window', 'close').click();
    expect($('main-window').classList.contains('closed')).toBe(true);
    const icon = $('desktop-icon') as HTMLButtonElement;
    expect(icon.hidden).toBe(false);
    icon.click();
    expect($('main-window').classList.contains('closed')).toBe(false);
    expect(icon.hidden).toBe(true);
  });

  it('closing the Verdict window hides it', () => {
    $('result-window').classList.add('visible');
    btn('result-window', 'close').click();
    expect($('result-window').classList.contains('visible')).toBe(false);
  });

  it('closing a minimized window removes its taskbar button', () => {
    w.minimize('result-window');
    w.close('result-window');
    expect(tasks()).toHaveLength(0);
  });

  it('restore brings back a minimized Verdict for the next scan', () => {
    w.minimize('result-window');
    w.restore('result-window');
    expect($('result-window').classList.contains('minimized')).toBe(false);
  });
});
