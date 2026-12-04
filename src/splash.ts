// The splash and loading screen (#54). The splash itself is plain HTML in index.html, so it shows
// before this script has downloaded; this module says what start-up is doing, swaps in a message when
// the game cannot start, and fades it away once the first world frame is drawn. The same screen,
// lighter and over the game, covers loading a save or starting a new game.
export type Splash = {
  // Say what is happening, and let the browser paint it before the work that follows blocks the page
  step: (text: string) => Promise<void>;
  // The game cannot start: show why and offer a reload
  fail: (title: string, detail: string) => void;
  // The first world frame is drawn: fade out (at once when the player prefers reduced motion)
  done: () => void;
  // Cover a slow load (a save or a new game) with a short "Loading" box; it only shows after a moment
  busy: (text: string) => Promise<void>;
};

const painted = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));

export const createSplash = (): Splash => {
  const el = document.getElementById('splash');
  if (!el) return { step: async () => {}, fail: () => {}, done: () => {}, busy: async () => {} };
  const step = el.querySelector<HTMLElement>('.step')!;
  const fail = el.querySelector<HTMLElement>('.fail')!;
  const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The fade's end; cleared when the screen is needed again before it finishes
  let fading: number | undefined;
  const hide = (): void => {
    if (reduced()) { el.hidden = true; return; }
    el.classList.add('gone');
    fading = window.setTimeout(() => { el.hidden = true; el.classList.remove('gone'); }, 350);
  };
  const show = (): void => {
    window.clearTimeout(fading);
    el.classList.remove('gone');
    el.hidden = false;
  };
  return {
    step: async (text) => {
      step.textContent = text;
      await painted();
    },
    fail: (title, detail) => {
      show();
      el.classList.remove('busy');
      el.classList.add('failed');
      step.textContent = title;
      fail.textContent = detail;
    },
    done: () => {
      if (!el.classList.contains('failed')) requestAnimationFrame(hide);
    },
    busy: async (text) => {
      show();
      el.classList.add('busy');
      step.textContent = text;
      await painted();
    },
  };
};
