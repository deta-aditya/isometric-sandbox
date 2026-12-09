// Farm fields (#41): painted tiles like Canal, each crop with rows along world x or y
import { strict as assert } from 'node:assert';
import { getObjectDef, getTileDef, itemsIn, partsOf, trayItemOf } from '../src/catalog.ts';
import { type History, type HistoryAction, initialHistory, step } from '../src/history.ts';
import { floorPieces } from '../src/render/floors.ts';
import { PATTERNS } from '../src/render/patterns.ts';
const run = (h: History, ...a: HistoryAction[]) => a.reduce(step, h);
const pt = (x: number, y: number) => ({ cell: { x: Math.floor(x), y: Math.floor(y) }, point: { x, y } });
const drag = (...path: [number, number][]): HistoryAction[] =>
  [{ type: 'hover', ...pt(...path[0]!) }, { type: 'press', ...pt(...path[0]!) }, ...path.slice(1).map((p): HistoryAction => ({ type: 'hover', ...pt(...p) })), { type: 'release' }];
const click = (x: number, y: number) => drag([x, y]);
const tileAt = (h: History, x: number, y: number) => h.state.tiles.find((t) => t.x === x && t.y === y)?.defId;
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);

// the tray shows one item per crop, all names short enough for a phone
const tray = itemsIn('fields').map((i) => i.id);
assert.equal(tray.length, 9);
assert.ok(tray.every((id) => !id.endsWith('-y')));
itemsIn('fields').forEach((i) => assert.ok(i.name.length <= 16, i.name));
assert.equal(trayItemOf('field-wheat-y'), 'field-wheat');
ok('Fields has 9 crops in the tray, the second direction of each hidden');

// painted by dragging, rows along x; R turns the rows for the next strokes
let h = run(initialHistory, { type: 'select', id: 'field-wheat' }, ...drag([5.5, 5.5], [8.5, 5.5]));
assert.deepEqual([5, 6, 7, 8].map((x) => tileAt(h, x, 5)), ['field-wheat', 'field-wheat', 'field-wheat', 'field-wheat']);
h = run(h, { type: 'rotate', dir: 1 }, ...drag([5.5, 7.5], [6.5, 7.5]));
assert.deepEqual([tileAt(h, 5, 7), tileAt(h, 6, 7)], ['field-wheat-y', 'field-wheat-y']);
h = run(h, { type: 'rotate', dir: 1 }, ...click(9.5, 9.5));
assert.equal(tileAt(h, 9, 9), 'field-wheat');
h = step(h, { type: 'undo' });
assert.equal(tileAt(h, 9, 9), undefined);
ok('a drag paints a field, R turns its rows, one undo step a stroke');

// the build facing belongs to the world, like an object's: from a turned camera the rows still run
// along world x, and turning the camera never changes a field
h = run(initialHistory, { type: 'rotateView', dir: 1 }, { type: 'select', id: 'field-corn' }, ...click(10.5, 10.5));
const placed = h.state.tiles[0]!;
assert.equal(placed.defId, 'field-corn');
h = run(h, { type: 'rotateView', dir: 1 }, { type: 'rotateView', dir: 1 }, { type: 'rotateView', dir: 1 });
assert.equal(h.state.view, 0);
assert.equal(h.state.tiles[0]!.defId, 'field-corn');
ok('rows keep their world direction from every camera side');

// the picker takes the crop and its rows
h = run(initialHistory, { type: 'select', id: 'field-tea' }, { type: 'rotate', dir: 1 }, ...click(3.5, 3.5), { type: 'rotate', dir: 1 },
  { type: 'select', id: 'oak' }, { type: 'togglePicker' }, ...click(3.5, 3.5));
assert.equal(h.state.selectedId, 'field-tea');
assert.equal(h.state.rotation % 2, 1);
h = run(h, ...click(4.5, 3.5));
assert.equal(tileAt(h, 4, 3), 'field-tea-y');
ok('the picker picks the crop with its rows the same way');

// the look: a patch's own tiles draw no line between them, and the edge only where the patch ends
const patch = [[0, 0], [1, 0]].map(([wx, wy]) => ({ wx: wx!, wy: wy!, defId: 'field-rice', color: getTileDef('field-rice').color }));
const at = (x: number, y: number) => (y === 0 && (x === 0 || x === 1) ? 'field-rice' : undefined);
const [left] = floorPieces(patch, at);
assert.ok(left!.edges.every(({ a, b }) => !(a[0] === 1 && b[0] === 1)), 'no line where the two tiles meet');
const near = (dx: number, dy: number) => at(dx, dy);
const marks = PATTERNS['field-rice']!(0, 0, 0, near);
assert.ok(marks.some((m) => m.pts.every(([u]) => u <= 0.14)), 'a bank on the open left side');
assert.ok(!marks.some((m) => m.pts.every(([u]) => u >= 0.86) && m.pts.some(([, v]) => v > 0.5) && m.pts.some(([, v]) => v < 0.2) && m.pts.length === 4 && m.pts.every(([u]) => u >= 0.86)), 'no bank on the joined right side');
// every mark of every crop stays in its tile, both ways
for (const id of tray) for (const tile of [id, `${id}-y`]) {
  PATTERNS[tile]!(3, 4, 0, () => undefined).forEach((m) => m.pts.forEach(([u, v]) => assert.ok(u >= -0.2 && u <= 1.2 && v >= -0.2 && v <= 1.2, tile)));
}
ok('a field joins its own tiles and banks only where the patch ends');

// a duck is one item: on land it stands on its legs, afloat it swims, at the same size either way
for (const id of ['duck', 'white-duck', 'yellow-duck']) {
  const d = getObjectDef(id);
  assert.equal(d.group, 'animals');
  ([0, 1, 2, 3] as const).forEach((r) => {
    const land = partsOf(d, r), water = partsOf(d, r, true);
    assert.equal(land.length, water.length + 2, 'two legs on land');
    water.forEach((p) => assert.ok(p.dx > -1e-9 && p.dy > -1e-9 && p.dx + p.w < 1 + 1e-9 && p.dy + p.h < 1 + 1e-9 && p.z >= 1));
    const body = (ps: typeof land) => ps.find((p) => p.height === 6 && p.w * p.h > 0.05)!;
    assert.equal(body(land).w * body(land).h, body(water).w * body(water).h, 'the same body');
    assert.equal(Math.min(...land.map((p) => p.z)), 0, 'legs reach the ground');
  });
}
ok('ducks stand on land and swim on water, at one size');
