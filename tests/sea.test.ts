// The sea, stream mouths, and the beach, boats and breakwater tabs (#38)
import { strict as assert } from 'node:assert';
import { CATALOG, CATEGORIES, floats, getItem, isGroundWater, isSea } from '../src/catalog.ts';
import { sizeOf } from '../src/geometry.ts';
import { culvert } from '../src/pieceCodec.ts';
import { CHUNK, GROUND_KIND, STREAM_PX, TERRAIN_PX, chunkPx, regionPixels, terrainGrid } from '../src/render/terrainField.ts';
import { type State, coastWorld, culvertFits, initialState, shapeable } from '../src/world.ts';
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);
const names = (group: string) => CATALOG.filter((i) => i.group === group).map((i) => i.name);

// ===== The catalog =====
assert.equal(getItem('shallow-sea').kind, 'tile');
assert.ok(isGroundWater('shallow-sea') && isGroundWater('deep-sea') && isGroundWater('stream') && !isGroundWater('canal'));
assert.ok(shapeable('shallow-sea') && shapeable('deep-sea'), 'the sea is laid in lines and boxes');
assert.ok(!shapeable('stream') && !shapeable('canal'), 'other water is laid tile by tile');
assert.deepEqual(names('water'), ['Canal', 'Stream', 'Shallow sea', 'Deep sea']);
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
ok('Shallow and deep sea in Water (laid in shapes); Beach, Boats and Breakwater tabs; a stream mouth, a volleyball court and a dune fence');

// ===== Joining water to the sea =====
// a stream at x 5 running into the sea (rows 0 to 3), a canal at x 9 doing the same
const tiles = [
  ...Array.from({ length: 12 }, (_, x) => [0, 1, 2, 3].map((y) => ({ x, y, defId: y < 2 ? 'deep-sea' : 'shallow-sea' }))).flat(),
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
  const water = [...Array.from({ length: 16 }, (_, x) => [0, 1, 2, 3, 4, 5].map((y) => ({ x, y, defId: 'shallow-sea' }))).flat(), ...[6, 7, 8, 9, 10, 11].map((y) => ({ x: 8, y, defId: 'stream' }))];
  return terrainGrid([], 16, 16, () => GROUND_KIND, water, bar ? [{ x: 8, y: 6, side: 'bar-north' }] : [{ x: 8, y: 5, side: 'mouth' }]);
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

// The shore: the sand slopes away under the water for 4 tiles into the shallows; painted deep water
// darkens only past that slope. Down one column from the land (y 12 up): land, then shallow sea for 6
// rows, then deep sea.
{
  const N = 32;
  const sea = Array.from({ length: N }, (_, x) => Array.from({ length: 12 }, (_, y) => ({ x, y, defId: y < 6 ? 'deep-sea' : 'shallow-sea' }))).flat();
  const g = terrainGrid([], N, N, () => GROUND_KIND, sea);
  const img = regionPixels(g, 0, 0, N, N, STREAM_PX, [], { color: SAND });
  const px = (x: number, y: number) => {
    const i = (Math.floor(y * STREAM_PX) * N * STREAM_PX + Math.floor(x * STREAM_PX)) * 4;
    return [img[i]!, img[i + 1]!, img[i + 2]!];
  };
  // (the water shows the point half a tile up and to the left, so look half a tile on)
  const at = (y: number) => px(10.5, y + 0.5);
  const sand = (c: number[]) => c[0]! - c[2]!; // how sandy (red over blue)
  // through the clear water the sand shows less and less over the slope
  const slope = [11.8, 11, 10, 9, 8.2].map(at);
  for (let k = 1; k < slope.length; k++) assert.ok(sand(slope[k]!) < sand(slope[k - 1]!), `the sand fades out over the slope: ${slope.join(' / ')}`);
  assert.ok(isWater(slope[0]!) || sand(slope[0]!) < 40, `water right from the shoreline: ${slope[0]}`);
  // the shallows: turquoise, the same from the end of the slope to where the deep water was painted
  const shallows = [at(7.5), at(6.5)];
  shallows.forEach((c) => assert.ok(c[1]! > 170 && c[2]! > 180, `turquoise shallows: ${c}`));
  // and deep blue a tile and a half into the deep water
  const deep = at(3.5);
  assert.ok(deep[1]! < 110 && deep[2]! > 130, `deep blue: ${deep}`);
  // deep water right at the shore still starts shallow: the slope always ends in shallows
  const steep = terrainGrid([], N, N, () => GROUND_KIND, Array.from({ length: N }, (_, x) => Array.from({ length: 12 }, (_, y) => ({ x, y, defId: 'deep-sea' }))).flat());
  const img2 = regionPixels(steep, 0, 0, N, N, STREAM_PX, [], { color: SAND });
  const near = (() => { const i = (Math.floor(11.5 * STREAM_PX) * N * STREAM_PX + Math.floor(11 * STREAM_PX)) * 4; return [img2[i]!, img2[i + 1]!, img2[i + 2]!]; })();
  assert.ok(near[1]! > 130, `deep sea next to the shore is light there: ${near}`);
  ok(`the shore: sand fading out under the water over 4 tiles (${slope[0]} to ${slope.at(-1)}), turquoise shallows (${shallows[0]}), deep blue (${deep})`);
}

// ===== Open sea =====
// a chunk of sea away from any shore is drawn at the coarse size, the same as the fine one
{
  const N = 3 * CHUNK;
  const all = Array.from({ length: N }, (_, x) => Array.from({ length: N }, (_, y) => ({ x, y, defId: y < 2 * CHUNK + 4 ? (x < N / 2 ? 'deep-sea' : 'shallow-sea') : 'stream' }))).flat();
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
  assert.ok(worst <= 6, `open sea differs from the fine picture by ${worst}`);
  ok(`open sea draws at the coarse size and matches the fine picture (within ${worst})`);
}

// ===== Starting with a sea =====
{
  const w = coastWorld(sizeOf(64, 64), 'dune-grass');
  const seaAt = (x: number, y: number) => w.tiles.some((t) => t.x === x && t.y === y && isSea(t.defId));
  const deepAt = (x: number, y: number) => w.tiles.some((t) => t.x === x && t.y === y && t.defId === 'deep-sea');
  for (let x = 0; x < 64; x++) {
    const shore = Math.max(...w.tiles.filter((t) => t.x === x).map((t) => t.y));
    assert.ok(deepAt(x, 0) && !deepAt(x, shore) && !deepAt(x, shore - 5) && deepAt(x, shore - 6), 'deep further out, six rows of shallows along the shore');
  }
  assert.ok(Array.from({ length: 64 }, (_, x) => seaAt(x, 0) && seaAt(x, 12) && !seaAt(x, 20)).every(Boolean), 'sea along the far edge, about a quarter deep');
  assert.ok(w.terrain.some((t) => t.defId === 'wet-sand') && w.terrain.some((t) => t.defId === 'terrain-sand'), 'wet sand then sand on the shore');
  assert.ok(!w.terrain.some((t) => t.defId === 'dune-grass'), 'the ground itself is never stored');
  const wet = coastWorld(sizeOf(32, 32), 'wet-sand');
  assert.ok(!wet.terrain.some((t) => t.defId === 'wet-sand') && wet.tiles.length > 0);
  const shore = new Set(Array.from({ length: 64 }, (_, x) => w.tiles.filter((t) => t.x === x).length));
  assert.ok(shore.size > 1, 'the shore wanders');
  ok('a Coastal game can start with a sea along the far edge, wet sand and sand on its shore');
}
