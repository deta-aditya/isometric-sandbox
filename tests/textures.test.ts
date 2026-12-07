import { strict as assert } from 'node:assert';
import { CATALOG, getTileDef, isPiece, itemsIn } from '../src/catalog.ts';
import { type FloorPiece, type WorldTile, floorPieces, isPlain } from '../src/render/floors.ts';
import { clip } from '../src/render/diagonals.ts';
import { BLENDS_INTO_GROUND, PATTERNS } from '../src/render/patterns.ts';
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);

// a little world of floors from a picture: one letter per tile, '.' for bare ground
const world = (rows: readonly string[], ids: Readonly<Record<string, string>>) => {
  const at = new Map<string, string>();
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') at.set(`${x},${y}`, ids[ch]!); }));
  const tiles: WorldTile[] = [...at].map(([k, defId]) => {
    const [wx, wy] = k.split(',').map(Number) as [number, number];
    return { wx, wy, defId, color: getTileDef(defId).color };
  });
  return floorPieces(tiles, (x, y) => at.get(`${x},${y}`));
};
const pieceAt = (ps: readonly FloorPiece[], x: number, y: number) => ps.filter((p) => p.wx === x && p.wy === y);
const isSquare = (p: FloorPiece) => p.outline.length === 4 && p.outline.every(([u, v]) => (u === 0 || u === 1) && (v === 0 || v === 1));
const area = (pts: readonly (readonly [number, number])[]) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const lab = (c: number) => {
  const f = (u: number) => (u > 0.04045 ? ((u + 0.055) / 1.055) ** 2.4 : u / 12.92);
  const [r, g, b] = [16, 8, 0].map((s) => f(((c >> s) & 255) / 255)) as [number, number, number];
  const h = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [(r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, r * 0.2126 + g * 0.7152 + b * 0.0722, (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883];
  return [116 * h(y) - 16, 500 * (h(x) - h(y)), 200 * (h(y) - h(z))];
};
const dist = (a: number, b: number) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));

// ===== Items (#11) =====
{
  const paths = itemsIn('paths').map((i) => i.id);
  assert.equal(paths[paths.indexOf('running-track') + 1], 'overgrown-path');
  assert.equal(getTileDef('overgrown-path').name, 'Overgrown');
  const floors = itemsIn('floors').map((i) => i.id);
  assert.equal(floors[floors.indexOf('turf-grass') + 1], 'turf-grass-dark');
  assert.equal(getTileDef('turf-grass').name, 'Turf grass light');
  assert.equal(getTileDef('turf-grass-dark').name, 'Turf grass dark');
  for (const id of ['overgrown-path', 'turf-grass', 'turf-grass-dark']) assert.ok(getTileDef(id).name.length <= 16);
  // the dark turf pairs with the light one but stands apart from the lawn and every other ground
  const grounds = CATALOG.filter((i) => i.kind === 'tile' || i.kind === 'terrain').map((i) => [i.id, (i as { color: number }).color] as const);
  const dark = getTileDef('turf-grass-dark').color;
  assert.ok(grounds.filter(([id]) => id !== 'turf-grass-dark').every(([, c]) => dist(dark, c) > 12), 'dark turf apart from every ground');
  // the overgrown path is old stone: related to the Stone path on purpose, apart from the rest
  const og = getTileDef('overgrown-path').color;
  assert.ok(grounds.filter(([id]) => !['overgrown-path', 'stone', 'crazy-paving'].includes(id)).every(([, c]) => dist(og, c) > 14));
  assert.ok(dist(og, getTileDef('crazy-paving').color) > 10, 'and apart from the crazy paving, another stone');
}
ok('Overgrown path follows Running track; Turf grass light (same id) and Turf grass dark sit side by side');

// ===== Patterns =====
{
  // every floor and path has a pattern except the ones left plain on purpose
  const plain = ['epoxy', 'court-blue', 'court-green', 'court-red', 'court-yellow', 'mowed-grass', 'running-track'];
  const tiles = CATALOG.filter((i) => i.kind === 'tile' && (i.group === 'floors' || i.group === 'paths')).map((i) => i.id);
  tiles.forEach((id) => assert.equal(PATTERNS[id] === undefined, plain.includes(id), id));
  assert.ok(isPlain('epoxy') && isPlain('mowed-grass') && !isPlain('running-track') && !isPlain('wood-floor'), 'running track is plain but still a path');
  // a pattern comes from the world tile alone: the same tile always looks the same, neighbors differ
  const none = () => undefined;
  for (const id of Object.keys(PATTERNS)) {
    const a = JSON.stringify(PATTERNS[id]!(5, 7, 0x888888, none));
    assert.equal(a, JSON.stringify(PATTERNS[id]!(5, 7, 0x888888, none)), id);
    // regular patterns (tile grids, plates) repeat on purpose; the rest vary from tile to tile
    if (!['white-tile', 'diamond-plate', 'steel-grating', 'perforated-metal'].includes(id) && !id.startsWith('field-')) assert.ok(a !== JSON.stringify(PATTERNS[id]!(6, 7, 0x888888, none)), `${id} varies`);
  }
  // drawn marks never leave their piece
  const ps = world(['ww.dd', 'bb.oo', 'cc.tt'], { w: 'wood-floor', d: 'dirt', b: 'red-brick', o: 'overgrown-path', c: 'cobblestone', t: 'terrazzo' });
  ps.forEach((p) => p.marks.forEach((m) => m.pts.forEach(([u, v]) => assert.ok(u >= -1e-9 && u <= 1 + 1e-9 && v >= -1e-9 && v <= 1 + 1e-9, `${p.defId} ${u},${v}`))));
}
ok('every floor and path but the plain ones has a pattern, fixed by its world tile, and kept inside its tile');

// bricks run on across tile edges: a brick cut by the edge keeps one shade on both sides
{
  const left = PATTERNS['red-brick']!(3, 2, 0x9a3f28, () => undefined), right = PATTERNS['red-brick']!(4, 2, 0x9a3f28, () => undefined);
  // the row shifted by a quarter tile: its brick across u = 1 on the left is the one from u = 0 on the right
  const atEdge = (marks: typeof left, u: number) => marks.find((m) => m.pts.some(([pu]) => Math.abs(pu - u) < 1e-9) && m.pts.some(([, pv]) => pv > 0.27 && pv < 0.48));
  assert.equal(atEdge(left, 1)?.color, atEdge(right, 0)?.color);
}
ok('a brick crossing a tile edge keeps one shade');

// ===== Diagonal paths =====
const S = { s: 'stone' };
{
  // a lone tile, a straight path's end, a right-angle turn and a plaza's corners stay square
  assert.ok(isSquare(pieceAt(world(['...', '.s.', '...'], S), 1, 1)[0]!));
  const straight = world(['.....', '.sss.', '.....'], S);
  assert.ok(straight.every(isSquare) && straight.length === 3);
  const turn = world(['sss', '..s', '..s'], S);
  assert.ok(turn.every(isSquare) && turn.length === 5);
  const plaza = world(['sss', 'sss', 'sss'], S);
  assert.ok(plaza.every(isSquare) && plaza.length === 9);
}
ok('a lone tile, a path end, a right-angle turn and a plaza stay square');
{
  // a one-tile diagonal: the middle tile loses the two corners off the line, keeps the two on it, and
  // each gap is bridged by two triangles in the bare tiles beside it
  const ps = world(['s..', '.s.', '..s'], S);
  const mid = pieceAt(ps, 1, 1)[0]!;
  assert.equal(mid.outline.length, 6);
  assert.ok(Math.abs(area(mid.outline) - 0.75) < 1e-9);
  assert.equal(pieceAt(ps, 1, 0).length, 1); assert.equal(pieceAt(ps, 0, 1).length, 1);
  assert.equal(pieceAt(ps, 2, 1).length, 1); assert.equal(pieceAt(ps, 1, 2).length, 1);
  assert.equal(pieceAt(ps, 2, 0).length + pieceAt(ps, 0, 2).length, 0);
  // the ends too lose the corners off the line (their far corner stays), so every tile is 0.75 and the
  // band is the same width all along: 3 tiles of 0.75 and 4 triangles of 1/8
  ps.filter((p) => p.outline.length !== 3).forEach((p) => assert.ok(Math.abs(area(p.outline) - 0.75) < 1e-9));
  assert.ok(Math.abs(ps.reduce((s, p) => s + area(p.outline), 0) - (3 * 0.75 + 4 / 8)) < 1e-9);
}
ok('a one-tile diagonal is a straight band: corners cut off the line, gaps bridged');
{
  // a band of steps two wide: outer corners cut, inner notches filled
  const ps = world(['ss....', 'sss...', '.sss..', '..sss.', '...ss.'], S);
  const cuts = ps.filter((p) => !isSquare(p) && p.outline.length > 3);
  const fills = ps.filter((p) => p.outline.length === 3);
  assert.ok(cuts.length >= 4 && fills.length >= 3, `${cuts.length} cut, ${fills.length} filled`);
  // a single jog on a two-wide path: one cut corner and one filled notch on each side
  const jog = world(['sss...', 'ssssss', '...sss'], S);
  assert.equal(jog.filter((p) => p.outline.length === 3).length, 2);
  assert.equal(jog.filter((p) => p.outline.length === 5).length, 2);
}
ok('a band of steps and a single jog take diagonal edges on both sides');
{
  // different paths, and floors that are not paths, never cut or fill
  const mixed = world(['b..', '.c.', '..b'], { b: 'red-brick', c: 'cobblestone' });
  assert.ok(mixed.every(isSquare) && mixed.length === 3);
  const wood = world(['w..', '.w.', '..w'], { w: 'wood-floor' });
  assert.ok(wood.every(isSquare) && wood.length === 3);
  // a jog whose notch holds another floor stays square on that side (the other side still smooths)
  const byFloor = world(['sssw..', 'ssssss', '...sss'], { w: 'wood-floor', s: 'stone' });
  assert.ok(isSquare(pieceAt(byFloor, 2, 0)[0]!));
  assert.equal(pieceAt(byFloor, 3, 0).length, 1, 'the wood tile only, no triangle of stone on it');
  assert.equal(byFloor.filter((p) => p.outline.length === 3).length, 1);
}
ok('only one path type joins itself diagonally; floors stay square');

// ===== The dirt path blends into any ground (#52) =====
{
  const ps = world(['.....', '.ddd.', '.dds.', '.....'], { d: 'dirt', s: 'stone' });
  const top = pieceAt(ps, 2, 1)[0]!, byStone = pieceAt(ps, 2, 2)[0]!, stone = pieceAt(ps, 3, 2)[0]!;
  // an edge facing bare ground has no outline and the earth stops short of it along a ragged line, so the
  // ground shows there; edges against other floors keep the dirt's own outline and a straight fill
  const ragged = (p: FloorPiece) => p.fill.length > p.outline.length;
  assert.ok(ragged(top) && top.edges.length === 3 && top.edges.every((e) => !(e.a[1] === 0 && e.b[1] === 0)));
  assert.ok(ragged(byStone) && byStone.edges.length === 3, 'open only toward the bare ground below');
  assert.ok(area(top.fill) < area(top.outline) && area(top.fill) > 0.85 * area(top.outline));
  assert.ok(top.fill.every(([u, v]) => u >= -1e-9 && u <= 1 + 1e-9 && v >= -1e-9 && v <= 1 + 1e-9), 'inside the tile');
  // no grass is painted on it anywhere
  assert.ok([top, byStone].every((p) => p.marks.every((m) => m.color !== 0x3a7d44)));
  // a stone path keeps every edge and a full fill
  assert.ok(!ragged(stone) && stone.edges.length === 4);
  // diagonal dirt edges are ragged too
  const diag = world(['d..', '.d.', '..d'], { d: 'dirt' });
  assert.ok(ragged(pieceAt(diag, 1, 1)[0]!));
}
ok('the dirt path is ragged and open on edges facing bare ground, straight or diagonal, and nowhere else');

// ===== Overgrown paths grow the ground under them (#52) =====
{
  const tiles: WorldTile[] = [{ wx: 3, wy: 3, defId: 'overgrown-path', color: getTileDef('overgrown-path').color }];
  const snow = { color: 0xe4edff };
  const onLawn = floorPieces(tiles, () => undefined)[0]!, onSnow = floorPieces(tiles, () => undefined, () => true, () => snow)[0]!;
  const colors = (p: FloorPiece) => new Set(p.marks.map((m) => m.color));
  assert.ok(colors(onSnow).has(snow.color) && !colors(onSnow).has(0x3a7d44), 'tufts of snow on snow');
  assert.ok(colors(onLawn).has(0x3a7d44), 'tufts of grass on the lawn');
  // a ground with specks scatters a few of them over the stones
  const flowers = { color: 0x4a8a46, specks: [0xf2c94c] };
  const many = Array.from({ length: 12 }, (_, i) => floorPieces([{ ...tiles[0]!, wx: i }], () => undefined, () => true, () => flowers)[0]!);
  assert.ok(many.some((p) => colors(p).has(0xf2c94c)));
}
ok('overgrown paths take their joints and tufts from the ground under them, specks included');

// ===== More paths: Crazy paving, Leafy dirt path and four metal paths =====
const NEW_PATHS = ['crazy-paving', 'leafy-dirt', 'diamond-plate', 'steel-grating', 'perforated-metal', 'rusty-steel'];
{
  const paths = itemsIn('paths').map((i) => i.id);
  assert.deepEqual(paths.slice(-7), ['overgrown-path', ...NEW_PATHS]);
  assert.deepEqual(NEW_PATHS.map((id) => getTileDef(id).name), ['Crazy paving', 'Leafy dirt', 'Diamond plate', 'Steel grating', 'Perforated metal', 'Rusty steel']);
  NEW_PATHS.forEach((id) => { assert.ok(getTileDef(id).name.length <= 16); assert.ok(PATTERNS[id], id); });
  // each stands apart from every other ground by color, the leafy path aside: it is the dirt path's earth
  const grounds = CATALOG.filter((i) => i.kind === 'tile' || i.kind === 'terrain').map((i) => [i.id, (i as { color: number }).color] as const);
  NEW_PATHS.filter((id) => id !== 'leafy-dirt').forEach((id) =>
    grounds.filter(([o]) => o !== id).forEach(([o, c]) => assert.ok(dist(getTileDef(id).color, c) > 8.5, `${id} vs ${o}`)));
}
ok('six more paths end the Paths tab, each with a pattern and a color of its own');
{
  // crazy paving: a stone over a tile edge is the same stone, outline and shade, in the tile beside it
  const left = PATTERNS['crazy-paving']!(4, 4, 0xb9a58c, () => undefined), right = PATTERNS['crazy-paving']!(5, 4, 0xb9a58c, () => undefined);
  // compared where they meet: each stone cut to a strip either side of the edge (each tile works out its
  // stones within reach of itself, so far parts may differ, never the parts near the edge)
  const strip = [[0.8, -0.2], [1.2, -0.2], [1.2, 1.2], [0.8, 1.2]] as const;
  const key = (m: (typeof left)[number], du: number) =>
    `${m.color}:${clip(m.pts.map(([u, v]) => [u + du, v] as const), strip).map(([u, v]) => `${u.toFixed(5)},${v.toFixed(5)}`).sort().join(' ')}`;
  const across = left.slice(1).filter((m) => m.pts.some(([u]) => u > 1) && m.pts.some(([u]) => u < 1));
  assert.ok(across.length >= 2);
  const there = new Set(right.slice(1).map((m) => key(m, 1)));
  across.forEach((m) => assert.ok(there.has(key(m, 0)), 'the same stone on the other side'));
}
ok('crazy paving stones carry on across tile edges');
{
  // leafy dirt: leaves in muted yellows and greens only, more greens than yellows, nearly covering the
  // earth; a leaf over a tile edge is drawn by both tiles; it grows grass at its edges like the dirt path
  const marks = PATTERNS['leafy-dirt']!(3, 3, getTileDef('leafy-dirt').color, () => 'leafy-dirt');
  const leaves = marks.filter((m) => m.pts.length === 10);
  assert.ok(leaves.length >= 40);
  const hue = (c: number) => {
    const [r, g, b] = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((x) => x / 255) as [number, number, number];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: mx === 0 ? 0 : d / mx };
  };
  const tones = new Set(leaves.map((m) => m.color));
  tones.forEach((c) => { const { h, s } = hue(c); assert.ok(h >= 45 && h <= 110 && s < 0.6, `leaf ${c.toString(16)} is a muted yellow or green`); });
  const greens = [...tones].filter((c) => hue(c).h > 62).length;
  assert.ok(greens > tones.size - greens, 'more greens than yellows');
  const at = (m: (typeof marks)[number]) => m.pts.reduce((s, [u, v]) => [s[0] + u / m.pts.length, s[1] + v / m.pts.length], [0, 0]);
  const overEdge = leaves.filter((m) => m.pts.some(([u]) => u > 1) && m.pts.some(([u]) => u < 1));
  const next = PATTERNS['leafy-dirt']!(4, 3, getTileDef('leafy-dirt').color, () => 'leafy-dirt').filter((m) => m.pts.length === 10);
  overEdge.forEach((m) => { const [u, v] = at(m); assert.ok(next.some((o) => { const [ou, ov] = at(o); return Math.abs(ou + 1 - u) < 1e-9 && Math.abs(ov - v) < 1e-9; })); });
  assert.ok(BLENDS_INTO_GROUND.has('leafy-dirt'));
}
ok('leafy dirt: muted yellow and green leaves, mostly green, unbroken across tile edges, grassy edges');
{
  // metal paths take diagonal edges like every path
  for (const id of ['diamond-plate', 'steel-grating', 'perforated-metal', 'rusty-steel']) {
    const ps = world(['m..', '.m.', '..m'], { m: id });
    assert.equal(pieceAt(ps, 1, 1)[0]!.outline.length, 6, id);
    assert.equal(ps.filter((p) => p.outline.length === 3).length, 4, id);
  }
}
ok('metal paths take diagonal edges');

// Path names carry no "path" (Deta's call): Stone, Dirt, Overgrown, Leafy dirt; the Dirt terrain is
// named Soil so the two never share a name. Ids are unchanged, so saves and blueprints still load
{
  assert.ok(itemsIn('paths').every((i) => !/path/i.test(i.name)), 'no path name says "path"');
  assert.deepEqual(['stone', 'dirt', 'overgrown-path', 'leafy-dirt', 'soil-dirt'].map((id) => CATALOG.find((i) => i.id === id)!.name), ['Stone', 'Dirt', 'Overgrown', 'Leafy dirt', 'Soil']);
  const names = CATALOG.filter((i) => (i.kind === 'tile' || i.kind === 'terrain') && !isPiece(i)).map((i) => i.name);
  assert.equal(new Set(names).size, names.length, 'no two grounds share a name');
}
ok('path names drop "path"; the Dirt terrain is Soil');
