/**
 * GhostOS 95 Start menu.
 *
 * Opens a retro Start menu from the taskbar with About / How it works windows,
 * sample shortcuts and a link to the source code. Fully keyboard accessible:
 * Enter/Space/ArrowUp opens it, ArrowUp/ArrowDown/Home/End move between items,
 * Escape closes it and returns focus to the Start button.
 *
 * All content is static markup in index.html; nothing here uses innerHTML.
 */

export type SampleName = 'safe' | 'suspicious' | 'possessed';

export interface StartMenuOptions {
  onSample: (name: SampleName) => void;
}

export interface StartMenuController {
  open: () => void;
  close: (returnFocus?: boolean) => void;
  isOpen: () => boolean;
  showWindow: (id: 'about-window' | 'help-window') => void;
}

export function initStartMenu(doc: Document, opts: StartMenuOptions): StartMenuController | null {
  const btn = doc.getElementById('start-btn') as HTMLButtonElement | null;
  const menu = doc.getElementById('start-menu') as HTMLElement | null;
  if (!btn || !menu) return null;

  const items = (): HTMLElement[] =>
    Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));

  const isOpen = (): boolean => !menu.hidden;

  function focusItem(index: number): void {
    const list = items();
    if (list.length === 0) return;
    const i = ((index % list.length) + list.length) % list.length;
    list[i].focus();
  }

  function open(): void {
    menu!.hidden = false;
    btn!.setAttribute('aria-expanded', 'true');
    btn!.classList.add('pressed');
    focusItem(0);
  }

  function close(returnFocus = true): void {
    if (!isOpen()) return;
    menu!.hidden = true;
    btn!.setAttribute('aria-expanded', 'false');
    btn!.classList.remove('pressed');
    if (returnFocus) btn!.focus();
  }

  function hideAllWindows(): void {
    doc.querySelectorAll<HTMLElement>('.info-window').forEach((w) => {
      w.hidden = true;
    });
  }

  function showWindow(id: 'about-window' | 'help-window'): void {
    hideAllWindows();
    const w = doc.getElementById(id);
    if (!w) return;
    w.hidden = false;
    const ok = w.querySelector<HTMLElement>('.info-ok');
    ok?.focus();
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen()) close();
    else open();
  });

  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      open();
    }
  });

  menu.addEventListener('keydown', (e) => {
    const list = items();
    const current = list.indexOf(doc.activeElement as HTMLElement);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusItem(current + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusItem(current - 1);
        break;
      case 'Home':
        e.preventDefault();
        focusItem(0);
        break;
      case 'End':
        e.preventDefault();
        focusItem(list.length - 1);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        close(false);
        break;
    }
  });

  menu.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[role="menuitem"]');
    if (!target) return;
    const action = target.dataset.action;
    if (!action) {
      // Plain link (GitHub): let the browser open it, just close the menu.
      close(false);
      return;
    }
    close(false);
    if (action === 'about') showWindow('about-window');
    else if (action === 'help') showWindow('help-window');
    else if (action.startsWith('sample-')) {
      hideAllWindows();
      opts.onSample(action.slice('sample-'.length) as SampleName);
    }
  });

  // Click anywhere outside closes the menu.
  doc.addEventListener('click', (e) => {
    if (!isOpen()) return;
    const t = e.target as Node;
    if (!menu.contains(t) && !btn.contains(t)) close(false);
  });

  // Close buttons and OK buttons on the info windows.
  doc.querySelectorAll<HTMLElement>('.info-window').forEach((w) => {
    w.querySelectorAll<HTMLElement>('.info-close, .info-ok').forEach((b) => {
      b.addEventListener('click', () => {
        w.hidden = true;
        btn.focus();
      });
    });
    w.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        w.hidden = true;
        btn.focus();
      }
    });
  });

  return { open, close, isOpen, showWindow };
}
