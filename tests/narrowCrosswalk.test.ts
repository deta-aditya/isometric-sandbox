// The Narrow crosswalk (#56): a 1 by 2 zebra for 2-wide narrow roads, in Markings (the Bus stop box moved to
// Bus bay to keep Markings at 9), and no crosswalk of any width on a dirt road piece
import { strict as assert } from 'node:assert';
import { getObjectDef, itemsIn, marksOf } from '../src/catalog.ts';
import { canPlaceObject } from '../src/world.ts';
import { type History, type HistoryAction, initialHistory, step } from '../src/history.ts';
const run = (h: History, ...a: HistoryAction[]) => a.reduce(step, h);
const pt = (x: number, y: number) => ({ cell: { x: Math.floor(x), y: Math.floor(y) }, point: { x, y } });
const click = (x: number, y: number): HistoryAction[] => [{ type: 'hover', ...pt(x, y) }, { type: 'press', ...pt(x, y) }, { type: 'release' }];
const drag = (a: [number, number], b: [number, number]): HistoryAction[] =>
  [{ type: 'hover', ...pt(...a) }, { type: 'press', ...pt(...a) }, { type: 'hover', ...pt(...b) }, { type: 'release' }];
const turns = (n: number): HistoryAction[] => Array.from({ length: n }, () => ({ type: 'rotate', dir: 1 }));
const put = (id: string, x: number, y: number, r = 0): HistoryAction[] => [{ type: 'select', id }, ...turns(r), ...click(x, y), ...turns((4 - r) % 4)];
const ids = (h: History, id: string) => h.state.objects.filter((o) => o.defId === id);
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);
const WHITE = 0xf1f5f9;

// ===== Tabs =====
assert.deepEqual(itemsIn('markings').map((i) => i.name),
  ['Crosswalk', 'Medium crosswalk', 'Narrow crosswalk', 'Median strip', 'Straight arrow', 'Left turn arrow', 'Right turn arrow', 'Car bay', 'Loading bay']);
assert.ok(itemsIn('markings').every((i) => i.name.length <= 16));
ok('Markings holds 9 with the Narrow crosswalk third; names fit 16 characters');

// ===== Shape =====
const def = getObjectDef('crosswalk-small');
assert.deepEqual([def.layer, def.w, def.h], ['marking', 1, 2]);
for (const r of [0, 1, 2, 3] as const) {
  const [W, H] = r % 2 ? [def.h, def.w] : [def.w, def.h];
  marksOf(def, r).forEach((m) => m.pts.forEach(([x, y]) => assert.ok(x >= -1e-9 && y >= -1e-9 && x <= W + 1e-9 && y <= H + 1e-9, `r${r}`)));
}
// three white bars centered across the road, clear of the edge lines (which lie 0.18 to 0.26 in from each side)
const bars = marksOf(def, 0).filter((m) => m.color === WHITE);
assert.equal(bars.length, 3);
const ys = bars.flatMap((m) => m.pts.map(([, y]) => y));
assert.ok(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - 1) < 1e-9, 'centered');
assert.ok(Math.min(...ys) > 0.26 && Math.max(...ys) < 2 - 0.26, 'clear of the edge lines');
ok('a 1 by 2 marking of three centered bars, inside its footprint in every facing');

// ===== Placing =====
let a = run(initialHistory, { type: 'select', id: 'small-straight' }, ...drag([10.5, 30.9], [20.5, 30.9]),
  { type: 'select', id: 'dirt-straight' }, ...drag([10.5, 20.9], [20.5, 20.9]));
a = run(a, ...put('crosswalk-small', 14.5, 30.5));
assert.deepEqual(ids(a, 'crosswalk-small').map((o) => [o.x, o.y]), [[14, 30]], 'on a narrow road');
const before = a.state.objects.length;
a = run(a, ...put('crosswalk-small', 14.5, 20.5), ...put('crosswalk-narrow', 16.5, 21.5), ...put('crosswalk', 18.5, 21.5));
assert.equal(a.state.objects.length, before, 'no crosswalk of any width on a dirt road');
// arrows are still kept off dirt too
assert.ok(!canPlaceObject(a.state, { defId: 'arrow-straight', rotation: 0, x: 12, y: 20, w: 3, h: 1 }));
// turned a quarter, it fits a road running the other way
const down = [0, 1, 2].map((k) => ({ id: 900 + k, defId: 'small-straight', rotation: 1 as const, x: 40, y: 10 + k, w: 2, h: 1 }));
assert.ok(canPlaceObject({ ...initialHistory.state, objects: down }, { defId: 'crosswalk-small', rotation: 1, x: 40, y: 11, w: 2, h: 1 }));
ok('it goes on narrow roads in either direction; no crosswalk goes on dirt, and arrows still do not');
