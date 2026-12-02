import type { Application } from 'pixi.js';

// A small readout of how long frames take, shown when the game is opened with ?perf in the address
// (#53). "game" is the game's own work for a frame (working out and drawing what changed), "pixi" is
// Pixi turning that into pixels, both the average and the worst over the last half second, plus frames
// per second. Not part of the game's state; it only watches.
export const createPerfMeter = (app: Application) => {
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:50;pointer-events:none;' +
    'font:12px/1.4 ui-monospace,monospace;color:#e2e8f0;background:rgba(15,23,42,.8);padding:3px 8px;border-radius:6px;white-space:nowrap';
  document.body.appendChild(el);

  const game: number[] = [], pixi: number[] = [];
  // every sample, for tools/bench.py to read
  const all = { game: [] as number[], pixi: [] as number[] };
  (window as unknown as { __perf: typeof all }).__perf = all;
  let frames = 0, since = performance.now();

  const render = app.renderer.render.bind(app.renderer) as (...args: unknown[]) => unknown;
  (app.renderer as unknown as { render: (...args: unknown[]) => unknown }).render = (...args: unknown[]) => {
    const t = performance.now();
    const out = render(...args);
    pixi.push(performance.now() - t);
    all.pixi.push(performance.now() - t);
    frames++;
    return out;
  };

  const fmt = (v: number[]) => (v.length ? `${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}/${Math.max(...v).toFixed(0)}` : '-');
  setInterval(() => {
    const now = performance.now();
    el.textContent = `game ${fmt(game)} ms · pixi ${fmt(pixi)} ms · ${Math.round((frames * 1000) / (now - since))} fps`;
    game.length = 0;
    pixi.length = 0;
    frames = 0;
    since = now;
  }, 500);

  return {
    game: (ms: number): void => {
      game.push(ms);
      all.game.push(ms);
    },
  };
};
