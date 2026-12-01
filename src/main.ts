import './styles.css';
import { analyse } from './detectors/analyse.js';
import { showProgress, renderResult, hideResult } from './ui/render.js';
import { safeSample } from './samples/safe.js';
import { suspiciousSample } from './samples/suspicious.js';
import { possessedSample } from './samples/possessed.js';
import { initStartMenu, type SampleName } from './ui/startMenu.js';
import { initWindows } from './ui/windows.js';

const MAX_BYTES = 200 * 1024; // 200 KB

// ===== DOM references =====
const messageInput = document.getElementById('message-input') as HTMLTextAreaElement;
const exorciseBtn = document.getElementById('exorcise-btn') as HTMLButtonElement;
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const dropZone = document.getElementById('drop-zone') as HTMLDivElement;
const sizeWarning = document.getElementById('size-warning') as HTMLDivElement;
const clockEl = document.getElementById('taskbar-clock') as HTMLSpanElement;

// ===== Clock =====
function updateClock(): void {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  clockEl.textContent = `${hh}:${mm}`;
}
updateClock();
setInterval(updateClock, 10_000);

// ===== Size check =====
function checkSize(text: string): boolean {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_BYTES) {
    sizeWarning.style.display = 'block';
    sizeWarning.textContent =
      "Yikes! 👻 That's too big for Boo! Please paste messages under 200 KB.";
    return false;
  }
  sizeWarning.style.display = 'none';
  return true;
}

// ===== File loading =====
function loadFile(file: File): void {
  if (!file.name.endsWith('.eml') && !file.name.endsWith('.txt') && file.type !== 'text/plain') {
    sizeWarning.style.display = 'block';
    sizeWarning.textContent = "👻 Boo only accepts .eml and .txt files!";
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target?.result;
    if (typeof text === 'string') {
      if (!checkSize(text)) return;
      messageInput.value = text;
      sizeWarning.style.display = 'none';
    }
  };
  reader.readAsText(file);
}

// ===== Drag & drop =====
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer?.files[0];
  if (file) loadFile(file);
});

// ===== File input =====
fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) loadFile(file);
  fileInput.value = ''; // reset so the same file can be reloaded
});

// ===== Sample buttons =====
const SAMPLES: Record<SampleName, string> = {
  safe: safeSample,
  suspicious: suspiciousSample,
  possessed: possessedSample,
};

function loadSample(name: SampleName): void {
  messageInput.value = SAMPLES[name];
  sizeWarning.style.display = 'none';
}

(Object.keys(SAMPLES) as SampleName[]).forEach((name) => {
  document.getElementById(`sample-${name}`)?.addEventListener('click', () => loadSample(name));
});

// ===== Window controls (minimize / maximize / close) =====
const windows = initWindows(document);

// ===== Start menu =====
initStartMenu(document, {
  onSample: (name) => {
    windows.restore('main-window');
    loadSample(name);
    exorciseBtn.focus();
  },
});

// ===== Main exorcise flow =====
let analysing = false;

async function exorcise(): Promise<void> {
  if (analysing) return;
  const raw = messageInput.value;
  if (!raw.trim()) {
    sizeWarning.style.display = 'block';
    sizeWarning.textContent = "👻 Boo needs something to read! Paste a message first.";
    return;
  }
  if (!checkSize(raw)) return;

  analysing = true;
  exorciseBtn.disabled = true;
  hideResult();

  const steps = [
    'Sniffing the sender…',
    'Checking for possessed links…',
    'Consulting the domain registry…',
    'Tallying the evidence…',
  ];
  let stepIdx = 0;

  showProgress(true, steps[0], 10);

  try {
    const result = await analyse(raw, (msg) => {
      stepIdx++;
      const pct = Math.min(10 + stepIdx * 22, 90);
      showProgress(true, msg, pct);
    });

    showProgress(true, 'All done!', 100);
    await delay(400);
    showProgress(false);
    windows.restore('result-window');
    renderResult(result);
  } catch (err) {
    showProgress(false);
    sizeWarning.style.display = 'block';
    sizeWarning.textContent = "👻 Something went wrong. Please try again.";
    console.error(err);
  } finally {
    analysing = false;
    exorciseBtn.disabled = false;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

exorciseBtn.addEventListener('click', exorcise);

// Keyboard: Enter in textarea does not submit (allow newlines); Ctrl+Enter does
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    void exorcise();
  }
});
