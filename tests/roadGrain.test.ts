// Road grain and the kept road layer (#55): the grain is tied to the world, so its picture maps onto the
// same screen point from every camera side; placed flat pieces get the same looks the frame's drawables
// give them, and the kept list is made once per objects list.
import { strict as assert } from 'node:assert';
import { toScreen } from '../src/geometry.ts';
import { type View, pointFromView, pointToView, sizeInView } from '../src/view.ts';
import { RES, grainMatrix } from '../src/render/roadGrain.ts';
import { buildDrawables, placedFlats } from '../src/render/drawables.ts';
import { type History, type HistoryAction, initialHistory, step } from '../src/history.ts';
import { toView } from '../src/view.ts';
import { sizeOf } from '../src/geometry.ts';
const run = (h: History, ...a: HistoryAction[]) => a.reduce(step, h);
const pt = (x: number, y: number) => ({ cell: { x: Math.floor(x), y: Math.floor(y) }, point: { x, y } });
const click = (x: number, y: number): HistoryAction[] => [{ type: 'hover', ...pt(x, y) }, { type: 'press', ...pt(x, y) }, { type: 'release' }];
const drag = (a: [number, number], b: [number, number]): HistoryAction[] =>
  [{ type: 'hover', ...pt(...a) }, { type: 'press', ...pt(...a) }, { type: 'hover', ...pt(...b) }, { type: 'release' }];
const put = (id: string, x: number, y: number): HistoryAction[] => [{ type: 'select', id }, ...click(x, y)];
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);

// ===== The grain is tied to the world =====
const size = sizeOf(40, 24); // not square, so the odd views swap width and height
for (const v of [0, 1, 2, 3] as View[]) {
  const world = sizeInView(size, v);
  const frame = { toWorld: (x: number, y: number) => pointFromView({ x, y }, v, world), toView: (x: number, y: number) => pointToView({ x, y }, v, world) };
  const m = grainMatrix(frame);
  for (const [u, w] of [[0, 0], [3.25, 7.5], [17, 2], [39.9, 23.1]]) {
    const onScreen = m.apply({ x: u * RES, y: w * RES });
    const p = frame.toView(u, w), s = toScreen(p.x, p.y);
    assert.ok(Math.abs(onScreen.x - s.sx) < 1e-6 && Math.abs(onScreen.y - s.sy) < 1e-6, `view ${v} at ${u},${w}`);
  }
}
ok('the grain picture lands on the same world point from every camera side');

// ===== The kept road layer =====
let h = run(initialHistory,
  { type: 'select', id: 'wide-straight' }, ...drag([10.5, 12], [20.5, 12]),
  ...put('crosswalk', 14.5, 12), ...put('arrow-straight', 17.5, 11.5),
  { type: 'select', id: 'median' }, ...drag([12.5, 12.5], [16.5, 12.5]),
  ...put('oak', 30.5, 30.5));
const flats = placedFlats(h.state);
assert.ok(flats.length > 10 && flats.every((o) => o.defId !== 'oak'), 'flat pieces only');
assert.equal(placedFlats(h.state), flats, 'made once per objects list');
// roads first, then markings, then medians
const order = flats.map((o) => ['road', 'marking', 'median'].indexOf(o.defId === 'median' ? 'median' : o.defId === 'wide-straight' ? 'road' : 'marking'));
assert.deepEqual(order, [...order].sort((a, b) => a - b));
// the same looks the frame's drawables give (median joins and refuges, the arrow's fit), from every side
for (const v of [0, 1, 2, 3] as View[]) {
  const s = toView({ ...h.state, view: v, hover: null, point: null }, v);
  const key = ({ sink: _, ...o }: { sink?: number }) => JSON.stringify(o); // sink is only for things that stand
  assert.deepEqual(new Set(placedFlats(s).map(key)), new Set(buildDrawables(s, null).flats.map(key)), `view ${v}`);
}
const median = flats.filter((o) => o.defId === 'median');
assert.ok(median.some((o) => o.paved) && median.some((o) => o.joins?.[1]), 'medians join and pave under the crosswalk');
assert.ok(flats.some((o) => o.defId === 'arrow-straight' && o.paint === 'wide'), 'the arrow fits its road');
ok('placed flat pieces keep their looks, in layer order, from every camera side');
