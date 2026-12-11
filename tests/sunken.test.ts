import { strict as assert } from 'node:assert';
// (pictures with a stream in them are drawn at STREAM_PX, so that is the pixel size used here)
import { CANAL_DEPTH, STREAM_SINK } from '../src/config.ts';
import { sizeOf } from '../src/geometry.ts';
import { buildDrawables } from '../src/render/drawables.ts';
import { GROUND_KIND, STREAM_PX as TERRAIN_PX, regionPixels, terrainGrid, type TerrainGrid, type TerrainLook } from '../src/render/terrainField.ts';
// the whole map's picture at stream detail (these test maps can be bigger than one chunk)
const chunkPixels = (g: TerrainGrid, _cx: number, _cy: number, looks: readonly TerrainLook[], ground: TerrainLook) => regionPixels(g, 0, 0, g.w, g.h, TERRAIN_PX, looks, ground);
import { type State, initialState } from '../src/world.ts';
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);

// ===== The stream sinks =====
// a straight stream 4 tiles wide running along x (rows 10 to 13) on a 32 by 32 map of grass
const GRASS = 0x3a7d44;
const streams = []; for (let x = 0; x < 32; x++) for (let y = 10; y < 14; y++) streams.push({ x, y });
const g = terrainGrid([], 32, 32, () => GROUND_KIND, streams);
const img = chunkPixels(g, 0, 0, [], { color: GRASS });
const W = 32 * TERRAIN_PX;
const px = (x: number, y: number) => Array.from(img.slice((y * W + x) * 4, (y * W + x) * 4 + 3));
const isGrass = (c: number[]) => Math.abs(c[0]! - 0x3a) < 6 && Math.abs(c[1]! - 0x7d) < 6 && Math.abs(c[2]! - 0x44) < 6;
const isWater = (c: number[]) => c[2]! > c[0]! + 40 && c[2]! > 110;
const isBank = (c: number[]) => !isGrass(c) && !isWater(c) && c[0]! > c[2]!;
// walk down one column (x fixed, so the wobble is the same on both sides' terms) and classify
const col = 16 * TERRAIN_PX + 3;
const kinds = Array.from({ length: 32 * TERRAIN_PX }, (_, y) => { const c = px(col, y); return isWater(c) ? 'w' : isBank(c) ? 'b' : isGrass(c) ? 'g' : '?'; }).join('');
assert.ok(kinds.slice(0, 7 * TERRAIN_PX).split('').every((k) => k === 'g'), 'grass well above the stream');
assert.ok(kinds.slice(18 * TERRAIN_PX).split('').every((k) => k === 'g'), 'grass well below the stream');
assert.ok(kinds.includes('w'), 'water in the middle');
// the far bank (smaller y, above the water on screen) faces the camera and shows wider than the near bank
const firstW = kinds.indexOf('w'), lastW = kinds.lastIndexOf('w');
const farBank = kinds.slice(0, firstW).split('').filter((k) => k === 'b').length;
const nearBank = kinds.slice(lastW).split('').filter((k) => k === 'b').length;
assert.ok(farBank > nearBank, `far bank ${farBank} px, near bank ${nearBank} px`);
ok(`a stream sinks: grass, an earth bank, water; the far bank's slope shows wider (${farBank} px) than the near one (${nearBank} px)`);

// the water shows lower than the tiles: its middle sits a little past the tiles' middle toward the camera
const mid = (firstW + lastW) / 2 / TERRAIN_PX;
assert.ok(mid > 12 && mid < 13, `water middle at ${mid.toFixed(2)}`);
ok('the water is drawn lowered (its middle shows past the tiles\' middle, toward the camera)');

// a lone stream tile is still a small pond, not nothing
const pond = chunkPixels(terrainGrid([], 16, 16, () => GROUND_KIND, [{ x: 8, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 9 }, { x: 9, y: 9 }]), 0, 0, [], { color: GRASS });
let wet = 0;
for (let i = 0; i < pond.length; i += 4) if (pond[i + 2]! > pond[i]! + 40 && pond[i + 2]! > 110) wet++;
assert.ok(wet > TERRAIN_PX * TERRAIN_PX, `${wet} water px`);
ok('a 2 by 2 stream is a small pond with water in it');

// ===== Floating things =====
const on = (defId: string, tile: string | null): number => {
  const s: State = {
    ...initialState, size: sizeOf(20, 20),
    tiles: tile ? [{ x: 5, y: 5, defId: tile }, { x: 5, y: 6, defId: tile }, { x: 5, y: 7, defId: tile }] : [],
    objects: [{ id: 1, defId, x: 5, y: 5, w: 1, h: defId === 'footbridge' ? 3 : defId === 'rowboat' ? 2 : 1, rotation: 0 }],
    nextId: 2,
  };
  const d = buildDrawables(s).sorted.find((x) => x.kind === 'object') as { sink?: number } | undefined;
  return d?.sink ?? 0;
};
assert.equal(on('duck', 'canal'), CANAL_DEPTH);
assert.equal(on('lily-pads', 'stream'), STREAM_SINK);
assert.equal(on('rowboat', 'canal'), CANAL_DEPTH);
assert.equal(on('duck', null), 0);
assert.equal(on('footbridge', 'stream'), 0);
assert.equal(on('oak', 'canal'), 0);
ok('things that float sit at the water\'s surface on a canal or stream, stand on the ground on land, and the footbridge never sinks');

// ===== Canal outlets and inlets (#17c) =====
{
  const { initialHistory, step } = await import('../src/history.ts');
  const { culvertFits, culvertRun, emptyWorld, eraseTarget } = await import('../src/world.ts');
  const { toView, fromView } = await import('../src/view.ts');
  const { encodeGame, decodeGame } = await import('../src/saveStore.ts');
  type A = Parameters<typeof step>[1];
  const run = (h: ReturnType<typeof step>, ...a: A[]) => a.reduce(step, h);
  const pt = (x: number, y: number) => ({ cell: { x: Math.floor(x), y: Math.floor(y) }, point: { x, y } });
  const drag = (a: [number, number], b: [number, number]): A[] => [{ type: 'hover', ...pt(...a) }, { type: 'press', ...pt(...a) }, { type: 'hover', ...pt(...b) }, { type: 'release' }];
  // a canal (x 4..7) meeting a stream (x 8..10), rows 5..7; the edge between them is x = 8
  let h = step(initialHistory, { type: 'replaceWorld', world: emptyWorld(sizeOf(20, 20)) });
  h = run(h, { type: 'select', id: 'canal' }, ...[5, 6, 7].flatMap((y) => drag([4.5, y + 0.5], [7.5, y + 0.5])));
  h = run(h, { type: 'select', id: 'stream' }, ...[5, 6, 7].flatMap((y) => drag([8.5, y + 0.5], [10.5, y + 0.5])));
  const s0 = h.state;
  const joint = { axis: 'y' as const, x: 8, y: 6 };
  assert.ok(culvertFits(s0, { ...joint, kind: 'outlet' }) && culvertFits(s0, { ...joint, kind: 'inlet' }));
  assert.ok(!culvertFits(s0, joint), 'a plain culvert needs land on one side');
  assert.ok(!culvertFits(s0, { axis: 'y', x: 4, y: 6, kind: 'outlet' }), 'an outlet needs a stream on the other side');
  ok('an outlet or inlet fits only where a canal meets a stream, and a plain culvert does not fit there');

  h = run(h, { type: 'select', id: 'canal-outlet' }, ...drag([8, 5.2], [8, 7.8]), { type: 'cancel' });
  assert.equal(h.state.culverts.length, 3);
  assert.ok(h.state.culverts.every((c) => c.kind === 'outlet'));
  // a plain culvert across the canal's other end is its own run
  h = run(h, { type: 'select', id: 'culvert' }, ...drag([4, 5.2], [4, 7.8]), { type: 'cancel' });
  assert.equal(culvertRun(h.state, joint).length, 3);
  assert.equal(culvertRun(h.state, { axis: 'y', x: 4, y: 6 }).length, 3);
  ok('dragging an outlet places a run of outlet edges, and a culvert run beside it stays separate');

  [1, 2, 3].forEach((v) => {
    const seen = toView({ ...h.state, view: v as 1 });
    assert.equal(seen.culverts.filter((c) => c.kind === 'outlet').length, 3, `view ${v}`);
    assert.equal(fromView(seen).culverts, h.state.culverts);
  });
  ok('outlets keep their kind through camera turns');

  const back = decodeGame(encodeGame({ ...emptyWorld(sizeOf(20, 20)), tiles: h.state.tiles, culverts: h.state.culverts }))!.world;
  assert.deepEqual(back.culverts.map((c) => c.kind ?? 'culvert').sort(), ['culvert', 'culvert', 'culvert', 'outlet', 'outlet', 'outlet']);
  const odd = JSON.parse(encodeGame({ ...emptyWorld(sizeOf(20, 20)), culverts: [{ axis: 'x', x: 3, y: 3 }] }));
  odd.culverts[0].kind = 'teleporter';
  assert.equal(decodeGame(JSON.stringify(odd))!.world.culverts[0]!.kind, undefined);
  ok('saves keep outlets and inlets; an unknown kind reads as a plain culvert');

  const picked = eraseTarget({ ...h.state, tool: 'picker' }, { x: 8, y: 6 }, { x: 8.02, y: 6.5 });
  assert.equal(picked?.kind, 'culvert');
  assert.equal((picked as { target: { kind?: string } }).target.kind, 'outlet');
  ok('pointing at an outlet picks it');
}

// the stream is flattened against stonework: along a pinned bank the water starts right at the stone, in
// a straight line, where a natural bank wanders and slopes
{
  const strip = []; for (let x = 0; x < 16; x++) for (let y = 6; y < 8; y++) strip.push({ x, y });
  const W2 = 16 * TERRAIN_PX;
  const starts = (pins: { x: number; y: number; side: 'north' }[]) => {
    const img = chunkPixels(terrainGrid([], 16, 16, () => GROUND_KIND, strip, pins), 0, 0, [], { color: GRASS });
    return [6.5, 7.5, 8.5].map((cx) => {
      const col = Math.round(cx * TERRAIN_PX);
      for (let y = 4 * TERRAIN_PX; y < 9 * TERRAIN_PX; y++) { const i = (y * W2 + col) * 4; if (img[i + 2]! > img[i]! + 40) return y / TERRAIN_PX; }
      return -1;
    });
  };
  const natural = starts([]), pinned = starts([6, 7, 8, 9].map((x) => ({ x, y: 6, side: 'north' as const })));
  assert.ok(pinned.every((v) => Math.abs(v - 6) < 0.13), `pinned ${pinned}`);
  assert.ok(Math.max(...natural) - Math.min(...natural) > Math.max(...pinned) - Math.min(...pinned), `natural ${natural}`);
  ok(`next to a culvert or outlet the water reaches straight up to the stone (starts at ${pinned.map((v) => v.toFixed(2)).join(', ')}; a natural bank wanders: ${natural.map((v) => v.toFixed(2)).join(', ')})`);
}

// A changed part of a chunk is redrawn on its own: its picture must match the whole chunk's there exactly
{
  const { regionPixels, chunkPx, STREAM_PX: SP } = await import('../src/render/terrainField.ts');
  const tiles = [] as { x: number; y: number }[];
  for (let x = 2; x < 20; x++) for (let y = 8; y < 11; y++) tiles.push({ x, y });
  for (let y = 0; y < 24; y++) tiles.push({ x: 12, y });
  const terr = [{ x: 5, y: 5, defId: 'moss' }, { x: 6, y: 5, defId: 'moss' }, { x: 14, y: 14, defId: 'moss' }];
  const kinds = (id: string) => (id === 'moss' ? 0 : GROUND_KIND);
  const looks = [{ color: 0x557744 }];
  const g = terrainGrid(terr, 32, 32, kinds, tiles, [{ x: 12, y: 11, side: 'north' }, { x: 12, y: 11, side: 'pool' }, { x: 12, y: 11, side: 'raise' }]);
  assert.equal(chunkPx(g, 0, 0), SP);
  const whole = chunkPixels(g, 0, 0, looks, { color: GRASS });
  for (const [rx, ry, rw, rh] of [[9, 6, 7, 7], [0, 0, 5, 4], [10, 9, 1, 1], [20, 20, 12, 12]] as const) {
    const part = regionPixels(g, rx, ry, rw, rh, SP, looks, { color: GRASS });
    let worst = 0;
    for (let y = 0; y < rh * SP; y++)
      for (let x = 0; x < rw * SP; x++)
        for (let n = 0; n < 3; n++) worst = Math.max(worst, Math.abs(part[(y * rw * SP + x) * 4 + n]! - whole[((ry * SP + y) * 32 * SP + rx * SP + x) * 4 + n]!));
    assert.ok(worst <= 1, `part at ${rx},${ry} differs by ${worst}`);
  }
  ok('a part of a chunk redrawn on its own matches the whole chunk\'s picture there');
}

// Painting one stream tile redraws only the patch around it, and quickly (it used to redraw whole chunks)
{
  const { regionPixels, changedBox, INFLUENCE, STREAM_PX: SP } = await import('../src/render/terrainField.ts');
  const before = [] as { x: number; y: number }[];
  for (let x = 2; x < 20; x++) for (let y = 8; y < 11; y++) before.push({ x, y });
  const a = terrainGrid([], 32, 32, () => GROUND_KIND, before, []);
  const b = terrainGrid([], 32, 32, () => GROUND_KIND, [...before, { x: 20, y: 9 }], []);
  const box = changedBox(a, b, -INFLUENCE, -INFLUENCE, 32 + INFLUENCE, 32 + INFLUENCE)!;
  assert.deepEqual(box, { x0: 20, y0: 9, x1: 21, y1: 10, sea: false });
  const side = 1 + 2 * INFLUENCE;
  assert.ok((side * side) / (32 * 32) < 0.1, 'the patch is under a tenth of a chunk');
  regionPixels(b, 16, 5, side, side, SP, [], { color: GRASS }); // warm up
  const t0 = performance.now();
  for (let i = 0; i < 3; i++) regionPixels(b, 16, 5, side, side, SP, [], { color: GRASS });
  const ms = (performance.now() - t0) / 3;
  assert.ok(ms < 120, `a one-tile patch took ${ms.toFixed(0)} ms`);
  ok(`painting one stream tile redraws a ${side} by ${side} tile patch, not the whole chunk (${ms.toFixed(0)} ms)`);
}
