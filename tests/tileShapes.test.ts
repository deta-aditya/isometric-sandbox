// Lines and boxes of floor, path and field (#58)
import { strict as assert } from 'node:assert';
import { type History, type HistoryAction, initialHistory, step } from '../src/history.ts';
const run = (h: History, ...a: HistoryAction[]) => a.reduce(step, h);
const pt = (x: number, y: number) => ({ cell: { x: Math.floor(x), y: Math.floor(y) }, point: { x, y } });
const drag = (...path: [number, number][]): HistoryAction[] =>
  [{ type: 'hover', ...pt(...path[0]!) }, { type: 'press', ...pt(...path[0]!) }, ...path.slice(1).map((p): HistoryAction => ({ type: 'hover', ...pt(...p) })), { type: 'release' }];
const at = (h: History, x: number, y: number) => h.state.tiles.find((t) => t.x === x && t.y === y)?.defId;
const count = (h: History) => h.state.tiles.length;
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);

// Box fills the rectangle between the corners, in one undo step
let h = run(initialHistory, { type: 'select', id: 'wood-floor' }, { type: 'setTileShape', shape: 'box' }, ...drag([10.5, 10.5], [12.5, 11.5], [14.5, 13.5]));
assert.equal(count(h), 5 * 4);
assert.equal(at(h, 14, 13), 'wood-floor');
assert.equal(at(h, 12, 11), 'wood-floor');
h = step(h, { type: 'undo' });
assert.equal(count(h), 0);
ok('Box lays the whole rectangle as one undo step');

// a drag that wanders lays nothing until it is let go, and only the final shape
h = run(initialHistory, { type: 'select', id: 'wood-floor' }, { type: 'setTileShape', shape: 'box' },
  { type: 'hover', ...pt(5.5, 5.5) }, { type: 'press', ...pt(5.5, 5.5) }, { type: 'hover', ...pt(20.5, 20.5) });
assert.equal(count(h), 0);
h = run(h, { type: 'hover', ...pt(6.5, 6.5) }, { type: 'release' });
assert.equal(count(h), 4);
ok('nothing is laid until the drag ends');

// Line runs along whichever axis the pointer moved further on, from the start
h = run(initialHistory, { type: 'select', id: 'stone' }, { type: 'setTileShape', shape: 'line' }, ...drag([3.5, 3.5], [9.5, 5.5]));
assert.equal(count(h), 7);
assert.ok([3, 4, 5, 6, 7, 8, 9].every((x) => at(h, x, 3) === 'stone'));
h = run(h, ...drag([3.5, 6.5], [4.5, 12.5]));
assert.ok([6, 7, 8, 9, 10, 11, 12].every((y) => at(h, 3, y) === 'stone'));
assert.equal(at(h, 4, 12), undefined);
ok('Line lays a straight run along the longer direction');

// fields take their rows from R; the mode is one setting for floors, paths and fields; T steps through
h = run(initialHistory, { type: 'select', id: 'field-wheat' }, { type: 'rotate', dir: 1 }, { type: 'setTileShape', shape: 'box' }, ...drag([2.5, 2.5], [3.5, 3.5]));
assert.equal(at(h, 3, 3), 'field-wheat-y');
h = run(h, { type: 'select', id: 'marble' });
assert.equal(h.state.tileShape, 'box');
h = run(h, { type: 'cycleTileShape' });
assert.equal(h.state.tileShape, 'brush');
h = run(h, { type: 'cycleTileShape' });
assert.equal(h.state.tileShape, 'line');
ok('fields keep their rows, and the mode carries across items');

// Brush is unchanged, water is always brushed, and T does nothing off a floor
h = run(initialHistory, { type: 'select', id: 'canal' }, { type: 'setTileShape', shape: 'box' }, ...drag([2.5, 2.5], [4.5, 2.5]));
assert.equal(count(h), 3); // the trail, as before
h = run(h, { type: 'select', id: 'oak' }, { type: 'cycleTileShape' });
assert.equal(h.state.tileShape, 'box');
ok('water keeps the brush, and T only works with a floor, path or field in hand');

// it works the same from a turned camera, and keeps to the map
h = run(initialHistory, { type: 'rotateView', dir: 1 }, { type: 'select', id: 'wood-floor' }, { type: 'setTileShape', shape: 'box' }, ...drag([1.5, 1.5], [-3.5, -3.5]));
assert.equal(count(h), 4);
assert.ok(h.state.tiles.every((t) => t.x >= 0 && t.y >= 0));
ok('a box from a turned camera stays on the map');

// walls keep Line and Square, set from the chip (setWallMode) or with M, and T leaves them alone
h = run(initialHistory, { type: 'select', id: 'brick' }, { type: 'setWallMode', mode: 'square' });
assert.equal(h.state.wallMode, 'square');
h = run(h, { type: 'cycleTileShape' }, { type: 'toggleWallMode' });
assert.equal(h.state.wallMode, 'line');
assert.equal(h.state.tileShape, 'brush');
ok('walls switch Line and Square on their own setting');
