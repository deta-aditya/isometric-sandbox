// The About popup (#48): what the game is, which build this is (the stamp from #54), the save and
// blueprint format versions, how much browser storage the game uses, credits, and a button that copies
// the build information for a bug report. Opened from the help panel; Esc, Close or a click outside close it.
import { BLUEPRINT_VERSION } from '../blueprintStore';
import { SAVE_VERSION } from '../saveStore';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};

export const buildLabel = (): string =>
  __BUILD__.version === 'dev' ? 'dev' : [`v${__BUILD__.version}`, __BUILD__.date, __BUILD__.commit].filter(Boolean).join(' · ');

// What the game keeps in this browser: every key it owns, counted as the browser stores text (2 bytes a character)
const storageUsed = (): number | null => {
  try {
    let n = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith('iso-sandbox:')) n += (k.length + (localStorage.getItem(k)?.length ?? 0)) * 2;
    }
    return n;
  } catch {
    return null;
  }
};

const size = (bytes: number): string =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const MARK = `<svg width="66" height="42" viewBox="0 6 64 40" aria-hidden="true">
  <path d="M32 12 62 27 32 42 2 27Z" fill="#334155" />
  <path d="M17 19.5 47 34.5M47 19.5 17 34.5M24.5 15.75 54.5 30.75M39.5 15.75 9.5 30.75M9.5 23.25 39.5 38.25M54.5 23.25 24.5 38.25" stroke="#475569" stroke-width="0.8" />
  <path d="M32 27 39.5 30.75 32 34.5 24.5 30.75Z" fill="#7dd3a8" opacity="0.35" />
  <path d="M32 27 39.5 30.75 32 34.5 24.5 30.75Z" fill="none" stroke="#7dd3a8" stroke-width="1.2" />
  <path d="M32 14 39.5 17.75 39.5 24 32 27.75Z" fill="#e7a95b" />
  <path d="M32 14 24.5 17.75 24.5 24 32 27.75Z" fill="#f2c98a" />
  <path d="M32 14 39.5 17.75 32 21.5 24.5 17.75Z" fill="#fbe3b8" />
  <path d="M32 31 32 38" stroke="#7dd3a8" stroke-width="1" stroke-dasharray="1.5 1.5" />
</svg>`;

export const createAbout = (renderer: () => string): { open: () => void } => {
  let layer: HTMLElement | null = null;
  const close = (): void => {
    layer?.remove();
    layer = null;
    removeEventListener('keydown', onKey, true);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    close();
  };
  const open = (): void => {
    if (layer) return;
    const used = storageUsed();
    const dialog = el('div', 'game-dialog about');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'About');
    const head = el('div', 'about-head');
    head.innerHTML = MARK;
    const title = el('div');
    title.append(el('h2', 'about-name', 'Isometric Sandbox'), el('p', 'about-line', 'A calm place to build little worlds, one tile at a time.'));
    head.append(title);
    const rows: [string, string][] = [
      ['Build', buildLabel()],
      ['Formats', `save ${SAVE_VERSION} · blueprints ${BLUEPRINT_VERSION}`],
      ['Storage', used === null ? 'not available in this browser' : `${size(used)} used by your saves and blueprints`],
      ['Drawing', renderer()],
    ];
    const facts = el('dl', 'about-facts');
    for (const [k, v] of rows) facts.append(el('dt', '', k), el('dd', '', v));
    const credits = el('p', 'about-credits', 'Made by Deta, with Claude. Drawn with PixiJS.');
    const copy = el('button', 'game-action', 'Copy build info');
    copy.type = 'button';
    copy.addEventListener('click', () => {
      const text = [`Isometric Sandbox ${buildLabel()}`, ...rows.slice(1).map(([k, v]) => `${k}: ${v}`), `Browser: ${navigator.userAgent}`, `Screen: ${innerWidth} × ${innerHeight}`].join('\n');
      void navigator.clipboard?.writeText(text).then(
        () => { copy.textContent = 'Copied'; },
        () => { copy.textContent = "Couldn't copy"; },
      );
    });
    const shut = el('button', 'game-primary', 'Close');
    shut.type = 'button';
    shut.addEventListener('click', close);
    const buttons = el('div', 'game-buttons');
    buttons.append(copy, shut);
    dialog.append(head, facts, credits, buttons);
    layer = el('div', 'game-backdrop');
    layer.append(dialog);
    layer.addEventListener('pointerdown', (e) => { if (e.target === layer) close(); });
    document.body.append(layer);
    addEventListener('keydown', onKey, true);
    shut.focus();
  };
  return { open };
};
