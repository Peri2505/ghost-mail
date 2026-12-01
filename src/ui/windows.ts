/**
 * GhostOS 95 window controls: minimize (_), maximize (□ / ❐) and close (✕).
 *
 * - Minimize hides the window and adds a button for it to the taskbar;
 *   clicking that taskbar button restores the window.
 * - Maximize toggles the window to fill the desktop.
 * - Close on the main window hides it and shows a desktop icon to reopen it.
 *   Close on the Verdict window just hides it (the next scan shows it again).
 *
 * Taskbar buttons are built with textContent only (no innerHTML).
 */

export type ManagedWindowId = 'main-window' | 'result-window';

const LABELS: Record<ManagedWindowId, string> = {
  'main-window': '👻 Ghost Mail',
  'result-window': '📋 Verdict',
};

export interface WindowController {
  minimize: (id: ManagedWindowId) => void;
  restore: (id: ManagedWindowId) => void;
  toggleMaximize: (id: ManagedWindowId) => void;
  close: (id: ManagedWindowId) => void;
  isMinimized: (id: ManagedWindowId) => boolean;
}

export function initWindows(doc: Document): WindowController {
  const tasks = doc.getElementById('taskbar-tasks');
  const icon = doc.getElementById('desktop-icon') as HTMLButtonElement | null;
  const win = (id: ManagedWindowId) => doc.getElementById(id);

  const taskButton = (id: ManagedWindowId) =>
    tasks?.querySelector<HTMLButtonElement>(`[data-task="${id}"]`) ?? null;

  function isMinimized(id: ManagedWindowId): boolean {
    return win(id)?.classList.contains('minimized') ?? false;
  }

  function minimize(id: ManagedWindowId): void {
    const w = win(id);
    if (!w || isMinimized(id)) return;
    w.classList.add('minimized');
    if (tasks && !taskButton(id)) {
      const b = doc.createElement('button');
      b.className = 'task-btn';
      b.dataset.task = id;
      b.textContent = LABELS[id];
      b.setAttribute('aria-label', `Restore ${LABELS[id].slice(2).trim()} window`);
      b.addEventListener('click', () => restore(id));
      tasks.appendChild(b);
      b.focus();
    }
  }

  function restore(id: ManagedWindowId): void {
    const w = win(id);
    if (!w) return;
    w.classList.remove('minimized', 'closed');
    taskButton(id)?.remove();
    if (id === 'main-window' && icon) icon.hidden = true;
  }

  function setMaxButton(w: HTMLElement, on: boolean): void {
    const b = w.querySelector<HTMLElement>('[data-win="maximize"]');
    if (!b) return;
    b.textContent = on ? '❐' : '□';
    b.setAttribute('aria-pressed', String(on));
    b.title = on ? 'Restore down' : 'Maximize';
  }

  function toggleMaximize(id: ManagedWindowId): void {
    const w = win(id);
    if (!w) return;
    const on = !w.classList.contains('maximized');
    // Only one maximized window at a time.
    doc.querySelectorAll<HTMLElement>('.window.maximized').forEach((o) => {
      o.classList.remove('maximized');
      setMaxButton(o, false);
    });
    if (on) w.classList.add('maximized');
    setMaxButton(w, on);
  }

  function close(id: ManagedWindowId): void {
    const w = win(id);
    if (!w) return;
    taskButton(id)?.remove();
    w.classList.remove('minimized', 'maximized');
    setMaxButton(w, false);
    if (id === 'main-window') {
      w.classList.add('closed');
      if (icon) {
        icon.hidden = false;
        icon.focus();
      }
    } else {
      w.classList.remove('visible');
    }
  }

  (Object.keys(LABELS) as ManagedWindowId[]).forEach((id) => {
    const w = win(id);
    w?.querySelectorAll<HTMLElement>('[data-win]').forEach((b) => {
      b.addEventListener('click', () => {
        const action = b.dataset.win;
        if (action === 'minimize') minimize(id);
        else if (action === 'maximize') toggleMaximize(id);
        else if (action === 'close') close(id);
      });
    });
    // Double-clicking the title bar maximizes, like Windows 95.
    w?.querySelector('.window-titlebar')?.addEventListener('dblclick', (e) => {
      if ((e.target as HTMLElement).closest('[data-win]')) return;
      toggleMaximize(id);
    });
  });

  icon?.addEventListener('click', () => restore('main-window'));

  return { minimize, restore, toggleMaximize, close, isMinimized };
}
