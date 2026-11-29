import { strict as assert } from 'node:assert';
import { CATALOG, CATEGORIES, itemsIn } from '../src/catalog.ts';
let n = 0; const ok = (m: string) => console.log(`ok ${++n} - ${m}`);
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


// ===== Terrain tabs: one per biome (#43) =====
const tabs = CATEGORIES.find((c) => c.id === 'terrain')!.groups;
const names = (g: string) => itemsIn(g).map((i) => i.name);
assert.deepEqual(tabs.map((g) => g.name), ['Grassland', 'Woodland', 'Desert', 'Savanna', 'Tropical', 'Wetland', 'Coastal', 'Cold', 'Alpine']);
assert.deepEqual(names('terrain-woodland'), ['Forest floor', 'Bluebells']);
assert.deepEqual(names('terrain-grassland'), ['Grass', 'Lush grass', 'Turf', 'Meadow', 'Flowery grass', 'Soil', 'Mulch', 'Gravel']);
assert.deepEqual(names('terrain-desert'), ['Sand', 'Red sand', 'Cracked earth']);
assert.deepEqual(names('terrain-savanna'), ['Savanna grass', 'Dry grass', 'Clay']);
assert.deepEqual(names('terrain-tropical'), ['Jungle floor', 'Leaf litter']);
assert.deepEqual(names('terrain-wetland'), ['Marsh grass', 'Mud', 'Peat', 'Moss']);
assert.deepEqual(names('terrain-coastal'), ['Wet sand', 'Pebbles', 'Dune grass']);
assert.deepEqual(names('terrain-cold'), ['Snow', 'Frost', 'Ice']);
assert.deepEqual(names('terrain-alpine'), ['Alpine meadow', 'Scree', 'Bare rock']);
assert.ok(tabs.every((g) => itemsIn(g.id).length <= 9 && itemsIn(g.id).every((i) => i.name.length <= 16)));
ok('Terrain has a tab per biome, Grassland first with Grass, then Woodland (#51); 31 terrains, every tab 9 or fewer, names within 16 characters');

// ===== Colors =====
// New terrains keep a measured distance from every terrain, floor and path; the closest pairs among
// the twelve older terrains (Grass and Flowery grass, Grass and Lush grass) were there before #43
const OLD = new Set(['grass', 'lush-grass', 'dry-grass', 'turf', 'meadow', 'moss', 'flowery-grass', 'soil-dirt', 'mulch', 'clay', 'terrain-gravel', 'terrain-sand']);
const grounds = CATALOG.flatMap((i) => (i.kind === 'terrain' || i.kind === 'tile' ? [{ id: i.id, name: i.name, color: i.color }] : []));
const fresh = grounds.filter((g) => CATALOG.find((i) => i.id === g.id)!.kind === 'terrain' && !OLD.has(g.id));
assert.equal(fresh.length, 19); // 17 from #43a, 2 from #51
const closest = fresh
  .flatMap((a) => grounds.filter((b) => b.id !== a.id).map((b) => ({ d: dist(a.color, b.color), pair: `${a.name} / ${b.name}` })))
  .sort((x, y) => x.d - y.d)[0]!;
assert.ok(closest.d >= 8.5, `closest new terrain pair ${closest.pair} at ${closest.d.toFixed(1)}`);
ok(`every new terrain keeps apart from all other grounds (closest ${closest.pair} at ${closest.d.toFixed(1)})`);
// ===== Plants: a Scenery tab per biome (#43) =====
{
  const scenery = CATEGORIES.find((c) => c.id === 'scenery')!.groups.map((g) => g.id);
  assert.deepEqual(scenery.slice(-8), ['woodland', 'desert', 'savanna', 'tropical', 'wetland', 'coastal', 'cold', 'alpine']);
  assert.deepEqual(names('desert'), ['Saguaro cactus', 'Barrel cactus', 'Prickly pear', 'Agave', 'Joshua tree', 'Dry bush', 'Dead tree', 'Boulder']);
  assert.deepEqual(names('cold'), ['Snowy pine', 'Snowy tall pine', 'Bare tree', 'Snowy bush', 'Snowy rock', 'Log pile', 'Snowman']);
  assert.deepEqual(names('savanna'), ['Acacia', 'Baobab', 'Thorn bush', 'Golden grass', 'Termite mound', 'Kopje rock']);
  assert.deepEqual(names('tropical'), ['Banana plant', 'Fern', 'Monstera', 'Bird of paradise', 'Jungle tree', 'Tree fern', 'Banyan', 'Jackfruit tree', 'Areca palm']);
  assert.deepEqual(names('wetland'), ['Cattails', 'Weeping willow', 'Swamp cypress', 'Mangrove', 'Young mangrove', 'Alder', 'Sedge clump', 'Fallen log']);
  assert.deepEqual(names('alpine'), ['Fir', 'Larch', 'Dwarf pine', 'Rowan', 'Alpine flowers', 'Granite boulder', 'Stone cairn']);
  assert.deepEqual(names('coastal'), ['Marram grass', 'Wind-bent pine', 'Coconut palm', 'Sea grape', 'Driftwood', 'Shore rocks', 'Tide pool', 'Seashells', 'Seaweed', 'Rock arch']);
  assert.deepEqual(names('woodland'), ['Oak', 'Beech', 'Chestnut tree', 'Hazel', 'Holly', 'Toadstools', 'Mossy stump', 'Bramble', 'Woodland fern']);
  const plants = ['woodland', 'desert', 'savanna', 'tropical', 'wetland', 'coastal', 'cold', 'alpine'].flatMap(itemsIn);
  plants.forEach((i) => {
    assert.equal(i.kind, 'object', i.id);
    assert.ok(i.name.length <= 16, i.id);
    assert.equal(CATALOG.filter((o) => o.name === i.name).length, 1, `${i.name} is used once`);
  });
  // bare trees are full of branches: eight limbs, each forking into two twigs
  const parts = (id: string) => (CATALOG.find((i) => i.id === id) as { parts: readonly unknown[] }).parts.length;
  assert.ok(parts('dead-tree') >= 8 * 3 + 1 && parts('bare-tree') > parts('dead-tree'));
  // the big savanna and tropical trees are built from branches ending in leaf clumps, not one crown
  ['acacia', 'baobab', 'jungle-tree', 'banyan', 'jackfruit-tree', 'weeping-willow', 'mangrove', 'young-mangrove', 'swamp-cypress', 'woodland-oak', 'beech', 'chestnut-tree'].forEach((id) => assert.ok(parts(id) >= 20, id));
}
ok('Scenery has Woodland (9), Desert (8), Savanna (6), Tropical (9), Wetland (8), Coastal (10), Cold (7) and Alpine (7) tabs after Sports, unique names within 16 characters; trees branch');
console.log('all passed');

// ===== Every item id is used once (#51: the Round tree's id is 'oak', so the woodland Oak is 'woodland-oak') =====
{
  const ids = CATALOG.map((i) => i.id);
  const dupes = ids.filter((id, k) => ids.indexOf(id) !== k);
  assert.deepEqual(dupes, []);
  ok(`all ${ids.length} catalog ids are unique`);
}

// ===== Grassland's Trees tab is built from branches too (#51), ids unchanged =====
{
  const parts = (id: string) => (CATALOG.find((i) => i.id === id) as { parts: unknown[] }).parts.length;
  assert.deepEqual(names('trees'), ['Pine', 'Tall pine', 'Round tree', 'Birch', 'Palm', 'Cherry blossom', 'Maple', 'Cypress', 'Shade tree']);
  ['oak', 'birch', 'palm', 'cherry-blossom', 'maple', 'shade-tree'].forEach((id) => assert.ok(parts(id) >= 12, id));
  ok('the Trees tab keeps its ids; its leafy trees and the palm are built from limbs, stems and fronds');
}
