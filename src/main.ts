// Composition root: wires state, views and input together.
import { Application, Container, RendererType } from 'pixi.js';
import './style.css';
import { type Camera, clampCamera, startCamera } from './camera';
import { DEFAULT_GRID } from './config';
import { sizeOf, toGridPoint, toScreen } from './geometry';
import { bindInput } from './input';
import { createGameMenu } from './render/gameMenu';
import { createHud } from './render/hud';
import { createIcons, toDataUrl } from './render/icons';
import { loadBlueprints, saveBlueprints } from './blueprintStore';
import { createPerfMeter } from './render/perfMeter';
import { createScene, drawPiecesPreview } from './render/scene';
import { createSplash } from './splash';
import { createAbout } from './render/about';
import type { ScreenWindow } from './render/drawables';
import { type HistoryAction, canRedo, canUndo, initialHistory, step } from './history';
import { type SaveEntry, deleteGame, newGameId, readGame, readIndex, readLast, readSettings, storageWorks, renameGame, writeGame, writeLast, writeSettings } from './saveStore';
import { type AutosaveMinutes, type Session, cleanName, freeGameName, isDirty, newSession, piecesLeftOut } from './session';
import { type View, pointFromView, pointToView, sizeInView, toView } from './view';
import { type Blueprint, type GameWorld, type State, coastWorld, emptyWorld, initialState } from './world';
import type { World } from './history';

// The splash in index.html is already showing; from here it says what start-up is doing (#54). Anything
// that goes wrong before the first frame is shown there instead of leaving a blank page.
const splash = createSplash();
let started = false;
const startFailed = (e: unknown): void => {
  if (started) return;
  splash.fail("The game couldn't start", `${e instanceof Error ? e.message : String(e)}. Reloading may help; if not, try another browser.`);
};
addEventListener('error', (e) => startFailed(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => startFailed(e.reason));

await splash.step('Starting the renderer');
const app = new Application();
try {
  await app.init({ background: '#1e293b', resizeTo: window, antialias: true });
} catch (e) {
  startFailed(e);
  throw e;
}
// Opening the game with ?perf in the address shows how long each frame takes (#53)
const perf = new URLSearchParams(location.search).has('perf') ? createPerfMeter(app) : null;
document.body.prepend(app.canvas);

const world = new Container();
app.stage.addChild(world);
// Input is read on the stage (input.ts), so nothing in the world needs hit testing: on a big map,
// testing the pointer against every drawn shape on each move was most of the frame
world.eventMode = 'none';
world.interactiveChildren = false;
const screen = () => ({ w: app.screen.width, h: app.screen.height });
const setCamera = (c: Camera): void => {
  world.scale.set(c.scale);
  world.x = c.x;
  world.y = c.y;
};
// A fresh look at the map in the state's view: centered, zoomed for the screen (on a new game or load)
const resetCamera = (s: State): void => {
  setCamera(startCamera(sizeInView(s.size, s.view), screen()));
  drawn = null;
};

// ===== What part of the world is drawn =====
// The screen plus half a screen on every side, in the world container's own pixels. Panning, or
// zooming in, inside it needs no redraw; leaving it (a long pan, zooming out, a resize) draws afresh
// around the new view. A turn of the camera moves everything, so it starts a new window too.
let drawn: ScreenWindow | null = null;
const onScreen = (): ScreenWindow => {
  const a = world.toLocal({ x: 0, y: 0 }), b = world.toLocal({ x: app.screen.width, y: app.screen.height });
  return { left: a.x, top: a.y, right: b.x, bottom: b.y };
};
const holds = (outer: ScreenWindow, inner: ScreenWindow): boolean =>
  inner.left >= outer.left && inner.right <= outer.right && inner.top >= outer.top && inner.bottom <= outer.bottom;
const drawWindow = (): ScreenWindow => {
  const v = onScreen();
  if (drawn && holds(drawn, v)) return drawn;
  const [w, h] = [v.right - v.left, v.bottom - v.top];
  drawn = { left: v.left - w / 2, right: v.right + w / 2, top: v.top - h / 2, bottom: v.bottom + h / 2 };
  return drawn;
};

// The only mutable binding in the app: the history, which holds the current state
let history = initialHistory;

const dispatch = (action: HistoryAction): void => {
  const next = step(history, action);
  if (next === history) return;
  if (next.state.view !== history.state.view) {
    keepCenter(history.state.view, next.state.view);
    drawn = null;
  }
  if (next.state.blueprints !== history.state.blueprints) saveBlueprints(next.state.blueprints);
  const turned = next.state.view !== history.state.view;
  history = next;
  view(history.state, turned);
};

// Turning the view keeps the spot in the middle of the screen where it is, so the map turns in place
const keepCenter = (from: View, to: View): void => {
  const middle = { x: app.screen.width / 2, y: app.screen.height / 2 };
  const local = world.toLocal(middle);
  const size = history.state.size;
  const there = pointToView(pointFromView(toGridPoint(local.x, local.y), from, size), to, size);
  const s = toScreen(there.x, there.y);
  setCamera(clampCamera({ x: middle.x - s.sx * world.scale.x, y: middle.y - s.sy * world.scale.y, scale: world.scale.x }, sizeInView(size, to), screen()));
};

const scene = createScene(world);

// Blueprint cards show their pieces drawn as the game would, rendered once per blueprint and facing.
// The library itself is drawn in the turned (view) state, so a turned view gets its own picture.
const previews = new WeakMap<Blueprint, string>();
const preview = (b: Blueprint): string => {
  const known = previews.get(b);
  if (known) return known;
  const url = toDataUrl(app.renderer, (g) => drawPiecesPreview(g, { ...initialState, wallView: 'cutaway' }, b.pieces));
  previews.set(b, url);
  return url;
};

await splash.step('Drawing the item icons');
const hud = createHud(dispatch, createIcons(app.renderer), preview);
// Both draw the world as the camera sees it (see view.ts)
// Several pointer events often arrive within one screen frame; the world is drawn once per frame, from
// the latest state. But when the camera jumps at the same time (a turn, a new game or a load), the
// world is drawn at once, so the new camera never shows the old picture for a frame.
let pending: State | null = null;
const view = (s: State, now = false): void => {
  if (pending === null && !now) requestAnimationFrame(drawPending);
  pending = s;
  if (now) drawPending();
};
const drawPending = (): void => {
  const s = pending;
  pending = null;
  if (s === null) return;
  const t0 = performance.now();
  const seen = toView(s);
  scene.render(seen, drawWindow());
  hud.render(seen, { canUndo: canUndo(history), canRedo: canRedo(history) });
  refreshMenu();
  perf?.game(performance.now() - t0);
  aheadSoon();
};

// ===== Drawing the other camera sides ahead (#53b) =====
// A side seen for the first time has to draw all its ground pictures, floors and standing things, which
// on a busy map is one long frame. So while nothing happens, the three other sides are drawn ahead in
// small steps (a few ms each, between frames), around the spot each would show after turning there.
// Any new frame stops it and it starts again once things are quiet.
const AHEAD_QUIET = 300; // ms without a drawn frame before drawing ahead
const AHEAD_STEP = 6; // ms of work per step
let aheadTimer: ReturnType<typeof setTimeout> | undefined;
const aheadSoon = (): void => {
  clearTimeout(aheadTimer);
  aheadTimer = setTimeout(drawAheadStep, AHEAD_QUIET);
};
// the window a side would draw after turning to it: around where the middle of the screen would be
const windowIn = (v: View): ScreenWindow => {
  const s = history.state;
  const middle = { x: app.screen.width / 2, y: app.screen.height / 2 };
  const local = world.toLocal(middle);
  const there = pointToView(pointFromView(toGridPoint(local.x, local.y), s.view, s.size), v, s.size);
  const c = toScreen(there.x, there.y);
  const [w, h] = [app.screen.width / world.scale.x, app.screen.height / world.scale.y];
  return { left: c.sx - w, right: c.sx + w, top: c.sy - h, bottom: c.sy + h };
};
// the state as each other side sees it, without the pointer (made once per state)
const quiet = new WeakMap<State, Map<View, State>>();
const seenFrom = (s: State, v: View): State => {
  let m = quiet.get(s);
  if (!m) quiet.set(s, (m = new Map()));
  let t = m.get(v);
  // (with its `view` set to that side, as a state drawn on screen has: floors start over when it changes)
  if (!t) m.set(v, (t = toView({ ...s, hover: null, point: null, view: v }, v)));
  return t;
};
const drawAheadStep = (): void => {
  const s = history.state;
  if (s.drag || pending !== null) return;
  // (tools/bench.py sets a longer step: the test browser draws each frame in software, about half a
  // second, and steps only run between frames)
  const until = performance.now() + ((window as unknown as { __aheadStep?: number }).__aheadStep ?? AHEAD_STEP);
  for (const k of [1, 3, 2]) {
    const v = ((s.view + k) % 4) as View;
    if (!scene.drawAhead(seenFrom(s, v), v, windowIn(v), until)) {
      aheadTimer = setTimeout(drawAheadStep, 0);
      return;
    }
  }
};

// ===== The game being played =====
// The second mutable binding: which game this is and what was last written (see session.ts). Undo history
// stays apart from it. Saving always writes the committed world, so a group held mid-move is saved where
// it was picked up from.
let session: Session = newSession('Game 1', readSettings().autosaveMinutes);
let index: readonly SaveEntry[] = readIndex();
let notice: string | null = null;
let noticeTimer: number | undefined;

const committedGame = (): GameWorld => ({ ...history.committed, size: history.state.size, rotation: history.state.rotation });

const refreshMenu = (): void =>
  menu.render({
    session,
    dirty: isDirty(session, history.committed),
    saves: index,
    notice,
    now: Date.now(),
    suggestedName: freeGameName(index.map((e) => e.name)),
  });

const showNotice = (text: string): void => {
  notice = text;
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice = null;
    refreshMenu();
  }, 5000);
};

// One write: the first one gives the game its id. On a full store the old save stays and nothing else changes.
const writeSession = (id: number, name: string): 'ok' | 'full' => {
  const now = Date.now();
  const committed: World = history.committed;
  if (writeGame(id, name, committedGame(), now) === 'full') {
    session = { ...session, problem: 'full' };
    refreshMenu();
    return 'full';
  }
  writeLast(id);
  session = { ...session, gameId: id, name, saved: committed, savedAt: now, problem: null };
  index = readIndex();
  restartAutosave();
  refreshMenu();
  return 'ok';
};

const save = (): 'ok' | 'full' => writeSession(session.gameId ?? newGameId(), session.name);
const saveAs = (name: string): 'ok' | 'full' => writeSession(newGameId(), name);

// Autosave: one timer, restarted whenever the interval changes or a save happens. A drag in progress
// waits 10 seconds; leaving the page saves too (unless autosave is off).
let autosaveTimer: number | undefined;
const restartAutosave = (): void => {
  window.clearTimeout(autosaveTimer);
  if (session.autosaveMinutes === 0) return;
  autosaveTimer = window.setTimeout(autosave, session.autosaveMinutes * 60_000);
};
const autosave = (): void => {
  if (session.autosaveMinutes === 0) return;
  if (!isDirty(session, history.committed)) return restartAutosave();
  if (history.state.drag !== null) {
    autosaveTimer = window.setTimeout(autosave, 10_000);
    return;
  }
  if (save() === 'full') restartAutosave();
};
const saveOnLeave = (): void => {
  if (session.autosaveMinutes !== 0 && isDirty(session, history.committed)) save();
};
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && saveOnLeave());
window.addEventListener('pagehide', saveOnLeave);
window.setInterval(refreshMenu, 30_000); // keeps "N min ago" current

// Swaps in another world: new game or load. Fresh history, a fresh look at the map, panel closed.
const enter = (game: GameWorld, next: (committed: World) => Session): void => {
  history = step(history, { type: 'replaceWorld', world: game });
  session = next(history.committed);
  index = readIndex();
  if (session.gameId !== null) writeLast(session.gameId);
  resetCamera(history.state);
  restartAutosave();
  menu.closePanel();
  view(history.state, true);
};

// Asks to save first when there is something to lose; true when it is fine to go on
const leave = (): Promise<boolean> =>
  isDirty(session, history.committed) ? menu.askToSave({ name: session.name, neverSaved: session.saved === null, save }) : Promise.resolve(true);

const newGame = async (name: string, w: number, h: number, ground: string, sea = false): Promise<boolean> => {
  if (!(await leave())) return false;
  await splash.busy(`Making ${name}`);
  enter((sea ? coastWorld : emptyWorld)(sizeOf(w, h), ground), () => newSession(name, session.autosaveMinutes));
  splash.done();
  return true;
};

const load = async (id: number): Promise<boolean> => {
  const entry = readIndex().find((e) => e.id === id);
  const loaded = entry ? readGame(id) : null;
  if (!entry || !loaded) {
    showNotice("Couldn't open that save");
    refreshMenu();
    return false;
  }
  if (!(await leave())) return false;
  if (loaded.dropped > 0) showNotice(piecesLeftOut(loaded.dropped));
  else notice = null;
  await splash.busy(`Opening ${entry.name}`);
  enter(loaded.world, (committed) => ({ gameId: id, name: entry.name, saved: committed, savedAt: entry.savedAt, problem: null, autosaveMinutes: session.autosaveMinutes }));
  splash.done();
  return true;
};

const menu = createGameMenu({
  save,
  saveAs,
  newGame,
  load,
  rename: (id, name) => {
    if (renameGame(id, name) === 'full') session = { ...session, problem: 'full' };
    else if (session.gameId === id) session = { ...session, name: cleanName(name, session.name) };
    index = readIndex();
    refreshMenu();
  },
  remove: (id) => {
    deleteGame(id);
    index = readIndex();
    // the game being played goes on, as one that was never saved
    if (session.gameId === id) session = { ...session, gameId: null, saved: null, savedAt: null, problem: null };
    refreshMenu();
  },
  setAutosave: (minutes: AutosaveMinutes) => {
    session = { ...session, autosaveMinutes: minutes };
    writeSettings({ autosaveMinutes: minutes });
    restartAutosave();
    refreshMenu();
  },
});

bindInput(app, world, dispatch, () => history.state);
// The camera moves outside dispatch (pan, zoom, keys); once it leaves the drawn window, draw again
app.ticker.add(() => {
  if (drawn && !holds(drawn, onScreen())) view(history.state);
});

// The blueprint library kept from earlier visits (not an undo step: it is not part of the world)
history = step(history, { type: 'loadBlueprints', blueprints: loadBlueprints() });

// Start where the player left off: the game played last, else the newest save, else a fresh Game 1
// that is not written until something is built or Save is pressed
const boot = (): void => {
  const order = [readLast(), ...index.map((e) => e.id)].filter((id): id is number => id !== null);
  for (const id of order) {
    const entry = index.find((e) => e.id === id);
    const loaded = entry ? readGame(id) : null;
    if (!entry || !loaded) continue;
    if (loaded.dropped > 0) showNotice(piecesLeftOut(loaded.dropped));
    return enter(loaded.world, (committed) => ({ gameId: id, name: entry.name, saved: committed, savedAt: entry.savedAt, problem: null, autosaveMinutes: session.autosaveMinutes }));
  }
  enter(emptyWorld(sizeOf(DEFAULT_GRID, DEFAULT_GRID)), () => newSession(freeGameName(index.map((e) => e.name)), session.autosaveMinutes));
};
await splash.step('Opening your game');
boot();
started = true;
splash.done();
// About (#48), opened from the i button next to help (on phones, from the top of the help panel)
const about = createAbout(() =>
  app.renderer.type === RendererType.CANVAS ? 'Canvas (no WebGL, may be slow)' : app.renderer.type === RendererType.WEBGPU ? 'WebGPU' : 'WebGL');
for (const b of document.querySelectorAll('.about-toggle, .help-about')) b.addEventListener('click', about.open);
// Without WebGL, Pixi falls back to plain Canvas drawing: the game works, but slower and with a few masks
// ignored. Without browser storage it starts with a fresh world that cannot be saved. Neither stops the
// game, so each is a notice, not a failure.
if (!storageWorks()) showNotice('Saves are off: this browser blocks storage');
else if (app.renderer.type === RendererType.CANVAS) showNotice('No WebGL here, so the game may be slow');
