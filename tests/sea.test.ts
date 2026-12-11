// The sea, stream mouths, and the beach, boats and breakwater tabs (#38)
import { strict as assert } from 'node:assert';
import { CATALOG, CATEGORIES, floats, getItem, isGroundWater } from '../src/catalog.ts';
import { sizeOf } from '../src/geometry.ts';
import { culvert } from '../src/pieceCodec.ts';
import { CHUNK, GROUND_KIND, STREAM_PX, TERRAIN_PX, chunkPx, regionPixels, terrainGrid } from '../src/render/terrainField.ts';
import { type State, coastWorld, culvertFits, initialState, shapeable } from '../src/world.ts';
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);
const names = (group: string) => CATALOG.filter((i) => i.group === group).map((i) => i.name);

// ===== The catalog =====
assert.equal(getItem('sea').kind, 'tile');
assert.ok(isGroundWater('sea') && isGroundWater('stream') && !isGroundWater('canal'));
assert.ok(shapeable('sea'), 'the sea is laid in lines and boxes');
assert.ok(!shapeable('stream') && !shapeable('canal'), 'other water is laid tile by tile');
assert.deepEqual(names('water'), ['Canal', 'Stream', 'Sea']);
const scenery = CATEGORIES.find((c) => c.id === 'scenery')!.groups.map((g) => g.id);
assert.deepEqual(scenery.slice(scenery.indexOf('beach'), scenery.indexOf('beach') + 4), ['beach', 'boats', 'breakwater', 'woodland']);
assert.deepEqual(names('beach'), ['Beach umbrella', 'Sun lounger', 'Beach towel', 'Sandcastle', 'Lifeguard tower', 'Volleyball net', 'Surfboard', 'Beach ball', 'Buoy']);
assert.deepEqual(names('boats'), ['Rowboat', 'Swan boat', 'Pedal boat', 'Banana boat', 'Kayak', 'Canoe', 'Sailboat', 'Jet ski', 'Paddle board']);
assert.deepEqual(names('breakwater'), ['Tetrapods', 'Armour rocks', 'Wooden groyne', 'Seawall']);
assert.ok(!names('waterside').includes('Rowboat'), 'the rowboat moved to Boats');
assert.ok(names('waterside').includes('Stream mouth'));
assert.ok(names('courts').includes('Volleyball court') && names('fences').at(-1) === 'Dune fence');
for (const g of ['boats', 'breakwater']) CATALOG.filter((i) => i.group === g).forEach((i) => assert.ok(floats(i.id), `${i.name} sits in the water`));
assert.ok(floats('buoy') && !floats('sandcastle'));
ok('Sea in Water (laid in shapes); Beach, Boats and Breakwater tabs; a stream mouth, a volleyball court and a dune fence');

// ===== Joining water to the sea =====
// a stream at x 5 running into the sea (rows 0 to 3), a canal at x 9 doing the same
const tiles = [
  ...Array.from({ length: 12 }, (_, x) => [0, 1, 2, 3].map((y) => ({ x, y, defId: 'sea' }))).flat(),
  ...[4, 5, 6].map((y) => ({ x: 5, y, defId: 'stream' })),
  ...[4, 5, 6].map((y) => ({ x: 9, y, defId: 'canal' })),
  { x: 2, y: 4, defId: 'stream' }, { x: 2, y: 5, defId: 'canal' },
];
const s: State = { ...initialState, size: sizeOf(12, 12), tiles };
const streamEdge = { axis: 'x' as const, x: 5, y: 4 }, canalEdge = { axis: 'x' as const, x: 9, y: 4 }, joint = { axis: 'x' as const, x: 2, y: 5 };
assert.ok(culvertFits(s, { ...streamEdge, kind: 'mouth' }), 'a mouth opens a stream into the sea');
assert.ok(!culvertFits(s, { ...canalEdge, kind: 'mouth' }) && !culvertFits(s, { ...joint, kind: 'mouth' }), 'a mouth goes only between a stream and the sea');
assert.ok(culvertFits(s, { ...canalEdge, kind: 'outlet' }), 'a canal outlet opens into the sea');
assert.ok(!culvertFits(s, { ...canalEdge, kind: 'inlet' }), 'the sea does not run up into a canal');
assert.ok(culvertFits(s, { ...joint, kind: 'outlet' }) && culvertFits(s, { ...joint, kind: 'inlet' }), 'outlets and inlets still join canals and streams');
assert.deepEqual(culvert({ axis: 'x', x: 5, y: 4, kind: 'mouth' }), { axis: 'x', x: 5, y: 4, kind: 'mouth' });
ok('a stream mouth fits between a stream and the sea, a canal outlet between a canal and the sea, and saves');

// ===== The bar =====
// a stream meeting the sea with no mouth keeps a thin bar of land between them; a mouth opens it
const SAND = 0xd8c89a;
const seaGrid = (bar: boolean) => {
  const water = [...Array.from({ length: 16 }, (_, x) => [0, 1, 2, 3, 4, 5].map((y) => ({ x, y, defId: 'sea' }))).flat(), ...[6, 7, 8, 9, 10, 11].map((y) => ({ x: 8, y, defId: 'stream' }))];
  return terrainGrid([], 16, 16, () => GROUND_KIND, water, bar ? [{ x: 8, y: 6, side: 'bar-north' }] : []);
};
const at = (img: Uint8ClampedArray, x: number, y: number) => {
  const i = (Math.floor(y * STREAM_PX) * 16 * STREAM_PX + Math.floor(x * STREAM_PX)) * 4;
  return [img[i]!, img[i + 1]!, img[i + 2]!];
};
const isWater = (c: number[]) => c[2]! > c[0]! + 40;
const shut = regionPixels(seaGrid(true), 0, 0, 16, 16, STREAM_PX, [], { color: SAND });
const open = regionPixels(seaGrid(false), 0, 0, 16, 16, STREAM_PX, [], { color: SAND });
// (the edge at y 6, x 8.5, shows lowered: look a little toward the camera)
const [bx, by] = [8.5 + 0.55, 6 + 0.55];
assert.ok(!isWater(at(shut, bx, by)), `a bar of land at the stream's end: ${at(shut, bx, by)}`);
assert.ok(isWater(at(open, bx, by)), `open water through a mouth: ${at(open, bx, by)}`);
ok('without a mouth a bar of land keeps a stream from the sea; with one the water runs through');

// the shore is a beach: walking down one column from the land (y 6 up) into the sea, the sand turns damp,
// then clear shallow water, turquoise, and deep blue, over two tiles or more of the screen; this side's
// slope faces away from the camera, so it shows at its shortest
const column = Array.from({ length: 6 * STREAM_PX }, (_, i) => at(open, 3.2, 7 - i / STREAM_PX));
const firstWater = column.findIndex(isWater), deepFrom = column.findIndex((c, i) => i > firstWater && c[1]! < 104);
const sandEnds = column.findIndex((c) => c[0]! < 200);
assert.ok(sandEnds > 0 && firstWater > sandEnds && deepFrom > firstWater, `${sandEnds} ${firstWater} ${deepFrom}`);
const span = (deepFrom - sandEnds) / STREAM_PX;
assert.ok(span >= 1.6, `the beach runs ${span} tiles from dry sand to deep water`);
const shallow = column[firstWater + 6]!, deep = column[deepFrom + 8]!;
assert.ok(shallow[1]! > deep[1]! + 30, `shallows ${shallow} lighter and greener than deep water ${deep}`);
ok(`the sea's shore is a beach: ${span.toFixed(2)} tiles on screen from dry sand to deep water, even on its short side, with turquoise shallows (${shallow})`);

// ===== Open sea =====
// a chunk with sea all around is drawn plainly at the coarse size, in the colors the full pass gives
{
  const N = 3 * CHUNK;
  const all = Array.from({ length: N }, (_, x) => Array.from({ length: N }, (_, y) => ({ x, y, defId: y < 2 * CHUNK + 4 ? 'sea' : 'stream' }))).flat();
  const g = terrainGrid([], N, N, () => GROUND_KIND, all);
  assert.equal(chunkPx(g, 1, 0), TERRAIN_PX, 'open sea draws at the coarse size');
  assert.equal(chunkPx(g, 1, 2), STREAM_PX, 'near anything else it draws finely');
  const coarse = regionPixels(g, CHUNK, 0, CHUNK, CHUNK, TERRAIN_PX, [], { color: SAND });
  const fine = regionPixels(g, CHUNK, 0, CHUNK, CHUNK, STREAM_PX, [], { color: SAND });
  let worst = 0;
  for (let y = 0; y < CHUNK * TERRAIN_PX; y++)
    for (let x = 0; x < CHUNK * TERRAIN_PX; x++)
      for (let c = 0; c < 3; c++) {
        const a = coarse[(y * CHUNK * TERRAIN_PX + x) * 4 + c]!;
        const b = fine[((y * 2 + 1) * CHUNK * STREAM_PX + x * 2 + 1) * 4 + c]!;
        worst = Math.max(worst, Math.abs(a - b));
      }
  assert.ok(worst <= 6, `open sea differs from the full pass by ${worst}`);
  ok(`open sea skips the full pass and matches it (within ${worst})`);
}

// ===== Starting with a sea =====
{
  const w = coastWorld(sizeOf(64, 64), 'dune-grass');
  const seaAt = (x: number, y: number) => w.tiles.some((t) => t.x === x && t.y === y && t.defId === 'sea');
  assert.ok(Array.from({ length: 64 }, (_, x) => seaAt(x, 0) && seaAt(x, 12) && !seaAt(x, 20)).every(Boolean), 'sea along the far edge, about a quarter deep');
  assert.ok(w.terrain.some((t) => t.defId === 'wet-sand') && w.terrain.some((t) => t.defId === 'terrain-sand'), 'wet sand then sand on the shore');
  assert.ok(!w.terrain.some((t) => t.defId === 'dune-grass'), 'the ground itself is never stored');
  const wet = coastWorld(sizeOf(32, 32), 'wet-sand');
  assert.ok(!wet.terrain.some((t) => t.defId === 'wet-sand') && wet.tiles.length > 0);
  const shore = new Set(Array.from({ length: 64 }, (_, x) => w.tiles.filter((t) => t.x === x).length));
  assert.ok(shore.size > 1, 'the shore wanders');
  ok('a Coastal game can start with a sea along the far edge, wet sand and sand on its shore');
}
