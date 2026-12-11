// Catalog: pure data describing everything that can be built.
// Four kinds of items, each placed differently:
//   object:  click to place, has a footprint and visual parts
//   tile:    drag to paint ground cells (paths outside, floors inside)
//   wall:    drag along grid lines to build wall segments, or drag a rectangle to build a room
//            (the building mode lives in State, not in the catalog)
//   opening: click a wall segment to put a door, window or arch in it
import { type Box, boxDrawsBefore } from './depthSort';
import type { Cell } from './geometry';
import type { WallTextureId } from './render/wallTextures';

// Two levels of grouping: categories (bottom bar) contain groups (tabs in the tray).
export type CategoryId = 'scenery' | 'furniture' | 'flooring' | 'terrain' | 'building';
export type GroupId =
  | 'decor'
  | 'outdoor'
  | 'garden'
  | 'trees'
  | 'shrubs'
  | 'lamps'
  | 'waterside'
  | 'sports'
  | 'farm'
  | 'animals'
  | 'crops'
  | 'orchard'
  | 'fields'
  | 'woodland'
  | 'desert'
  | 'cold'
  | 'savanna'
  | 'tropical'
  | 'wetland'
  | 'coastal'
  | 'beach'
  | 'boats'
  | 'breakwater'
  | 'alpine'
  | 'office'
  | 'canteen'
  | 'lab'
  | 'class'
  | 'hallway'
  | 'toilet'
  | 'lounge'
  | 'kitchen'
  | 'gym'
  | 'dorm'
  | 'laundry'
  | 'paths'
  | 'roads'
  | 'narrow'
  | 'busbay'
  | 'small'
  | 'dirtroad'
  | 'markings'
  | 'courts'
  | 'track'
  | 'water'
  | 'walls'
  | 'doors'
  | 'windows'
  | 'arches'
  | 'fences'
  | 'gates'
  | 'paints'
  | 'finishes'
  | 'floors'
  | 'terrain-grassland'
  | 'terrain-woodland'
  | 'terrain-desert'
  | 'terrain-savanna'
  | 'terrain-tropical'
  | 'terrain-wetland'
  | 'terrain-coastal'
  | 'terrain-cold'
  | 'terrain-alpine';

export type Group = Readonly<{ id: GroupId; name: string }>;
export type Category = Readonly<{ id: CategoryId; name: string; icon: string; groups: readonly Group[] }>;

export const CATEGORIES: readonly Category[] = [
  {
    id: 'scenery',
    name: 'Scenery',
    icon: 'pine',
    groups: [
      { id: 'decor', name: 'Decor' },
      { id: 'outdoor', name: 'Outdoor' },
      { id: 'trees', name: 'Trees' },
      { id: 'shrubs', name: 'Shrubs' },
      { id: 'garden', name: 'Garden' }, // flowers first, then arches, the clock and statues
      { id: 'lamps', name: 'Lamps' },
      { id: 'waterside', name: 'Waterside' },
      { id: 'sports', name: 'Sports' },
      { id: 'farm', name: 'Farm' }, // farm props (#41); farm buildings are built with walls
      { id: 'animals', name: 'Animals' },
      { id: 'crops', name: 'Crops' }, // crop plants to place on their own, on a field or in a garden (#41b)
      { id: 'orchard', name: 'Orchard' },
      { id: 'beach', name: 'Beach' }, // beach things for a day by the sea (#38)
      { id: 'boats', name: 'Boats' }, // they float on any water (#38)
      { id: 'breakwater', name: 'Breakwater' },
      { id: 'woodland', name: 'Woodland' },
      { id: 'desert', name: 'Desert' },
      { id: 'savanna', name: 'Savanna' },
      { id: 'tropical', name: 'Tropical' },
      { id: 'wetland', name: 'Wetland' },
      { id: 'coastal', name: 'Coastal' },
      { id: 'cold', name: 'Cold' },
      { id: 'alpine', name: 'Alpine' },
    ],
  },
  {
    id: 'furniture',
    name: 'Furniture',
    icon: 'sofa',
    groups: [
      { id: 'office', name: 'Office' },
      { id: 'canteen', name: 'Canteen' },
      { id: 'lab', name: 'Lab' },
      { id: 'class', name: 'Class' },
      { id: 'hallway', name: 'Hallway' },
      { id: 'toilet', name: 'Toilet' },
      { id: 'lounge', name: 'Lounge' },
      { id: 'kitchen', name: 'Kitchen' },
      { id: 'gym', name: 'Gym' },
      { id: 'dorm', name: 'Dorm' },
      { id: 'laundry', name: 'Laundry' },
    ],
  },
  {
    id: 'flooring',
    name: 'Flooring',
    icon: 'wood-floor',
    groups: [
      { id: 'floors', name: 'Floors' },
      { id: 'paths', name: 'Paths' },
      { id: 'roads', name: 'Wide roads' },
      { id: 'narrow', name: 'Medium roads' },
      { id: 'small', name: 'Narrow roads' },
      { id: 'dirtroad', name: 'Dirt roads' },
      { id: 'busbay', name: 'Bus bay' },
      { id: 'markings', name: 'Markings' },
      { id: 'courts', name: 'Courts' },
      { id: 'track', name: 'Track' },
      { id: 'water', name: 'Water' },
      { id: 'fields', name: 'Fields' }, // farm fields, painted like water (#41)
    ],
  },
  {
    id: 'terrain',
    name: 'Terrain',
    icon: 'soil-dirt',
    groups: [
      { id: 'terrain-grassland', name: 'Grassland' },
      { id: 'terrain-woodland', name: 'Woodland' },
      { id: 'terrain-desert', name: 'Desert' },
      { id: 'terrain-savanna', name: 'Savanna' },
      { id: 'terrain-tropical', name: 'Tropical' },
      { id: 'terrain-wetland', name: 'Wetland' },
      { id: 'terrain-coastal', name: 'Coastal' },
      { id: 'terrain-cold', name: 'Cold' },
      { id: 'terrain-alpine', name: 'Alpine' },
    ],
  },
  {
    id: 'building',
    name: 'Building',
    icon: 'wooden-door',
    groups: [
      { id: 'walls', name: 'Walls' },
      { id: 'paints', name: 'Paints' }, // next to Walls: paints go on walls
      { id: 'finishes', name: 'Finishes' }, // textured paints (#11b)
      { id: 'doors', name: 'Doors' },
      { id: 'windows', name: 'Windows' },
      { id: 'arches', name: 'Arches' },
      { id: 'fences', name: 'Fences' },
      { id: 'gates', name: 'Gates' },
    ],
  },
];

// The order of the bulldoze and select filter toggles and their number keys. It is its own list so
// that Terrain, which sits after Flooring in the category bar, takes the fifth key and the first four
// keep the numbers they always had.
export const FILTER_ORDER: readonly CategoryId[] = ['scenery', 'furniture', 'flooring', 'building', 'terrain'];

export const groupsOf = (category: CategoryId): readonly Group[] =>
  CATEGORIES.find((c) => c.id === category)?.groups ?? [];

export const categoryOf = (group: GroupId): CategoryId =>
  CATEGORIES.find((c) => c.groups.some((g) => g.id === group))?.id ?? 'scenery';

// Round shapes fill the ellipse inside their footprint
export type Shape = 'box' | 'pyramid' | 'cylinder' | 'cone';

// Positioned in tile units relative to the footprint's top corner: dx/dy/w/h in tiles,
// z/height in pixels.
export type Part = Readonly<{
  shape: Shape;
  dx: number;
  dy: number;
  w: number;
  h: number;
  z: number;
  height: number;
  color: number;
}>;

type Base = Readonly<{ id: string; name: string; group: GroupId }>;

// A flat ground piece (a road, a parking bay) is an object drawn as marks instead of parts: polygons
// lying on the ground, in footprint coordinates (0..w, 0..h), drawn back to front as listed. It may
// occupy only some cells of its footprint (`cells`, also in footprint terms), so a curve leaves its
// inside free. Marks and cells turn with the object like parts do.
export type MarkPoint = readonly [number, number];
export type Mark = Readonly<{ pts: readonly MarkPoint[]; color: number; alpha?: number }>;
// Flat pieces lie in one of two ground layers, like floors: road surfaces, and markings painted on top.
// Nothing that stands (furniture, trees, gates) or any wall minds them; a piece only keeps clear of
// pieces in its own layer.
// The median lies above markings, so a crosswalk can run under it (the median shows a refuge there)
export type GroundLayer = 'road' | 'marking' | 'median';
export type ObjectDef = Base &
  Readonly<{
    kind: 'object'; w: number; h: number; parts: readonly Part[];
    // how it looks on water, when it floats there (a duck swims; on land it stands on its legs, #41)
    afloat?: readonly Part[];
    marks?: readonly Mark[]; cells?: readonly Cell[]; layer?: GroundLayer;
    // a smart piece draws itself from its neighbors of the same kind (a median joins up and rounds its
    // ends), and is laid by dragging, a tile at a time
    smart?: 'median';
    // laid by dragging along a straight run (the 1-tile road straights and the bus bay middle)
    run?: true;
    // a median under this marking shows a paved refuge (crosswalks)
    refuge?: true;
    // a lane arrow (#40): it paints itself to fit what it lies on (see arrows.ts); `marks` is its look
    // off road, for the tray icon and anywhere without lanes
    arrow?: ArrowKind;
    // a straight road whose lanes an arrow fits into
    lanes?: RoadClass;
  }>;
export type ArrowKind = 'straight' | 'left' | 'right';
export type RoadClass = 'wide' | 'medium' | 'narrow';
export type ArrowPaint = RoadClass | 'off';
// A tile with a bank color is water: it joins up with neighboring water and draws banks where it doesn't
// stripe: a second color for every other tile, in rows that keep their direction in the world as the
// camera turns (mowed grass)
// field: a farm field (#41), painted like a canal. Its rows run along world x or y; each crop is two
// tiles, one per direction, and only the x one shows in the tray (R picks which one is painted).
export type TileDef = Base & Readonly<{ kind: 'tile'; color: number; bank?: number; stripe?: number; field?: Readonly<{ rows: 'x' | 'y'; pair: string }> }>;
// Terrain is the ground itself, one kind per tile, under floors, paths, water and roads. No entry means
// plain grass (the `grass` item is the eraser). The look (soft blended edges) is drawn from the color.
export type TerrainDef = Base & Readonly<{ kind: 'terrain'; color: number; specks?: readonly number[] }>;
// A culvert sits on a canal bank (a grid edge between water and land), like a door sits on a wall:
// holes in the bank wall and the bank closing in at a V, so the water reads as running under the ground
// An edge piece on water: a plain culvert on a bank, or (#17c) a canal outlet or inlet on the edge where a
// canal meets a stream. `piece` is the kind stored on the edge (none for a plain culvert).
// (#38) a stream mouth opens a stream into the sea; without one a thin bar of land stays between them
export type CulvertPiece = 'outlet' | 'inlet' | 'mouth';
export type CulvertDef = Base & Readonly<{ kind: 'culvert'; piece?: CulvertPiece }>;
// Paint is a color layer on one side of a wall, over the wall's material. A null color is Plain:
// it strips the paint so the side shows its material again.
// A paint goes on one side of a wall. Plain paints set the side's color (null is Plain: the material
// shows). A finish (#11b, coat 'finish') is a second coat on the same side: a texture drawn in the side's
// color, so the two merge (painted brick, striped paper in any color). Under Plain a finish with a natural
// color (brick, stone, block, wood) shows that color; one without shows over the material's color.
// The finish with no texture (No finish) takes the texture off.
export type PaintDef = Base & Readonly<{ kind: 'paint'; color: number | null; coat?: 'finish'; texture?: WallTextureId; natural?: number }>;
// `floor` is the tile laid automatically when walls of this style close off a room
// A fence is a wall style with a fence look. It is built like a wall but never forms a room, stays low
// whatever the wall view, and takes gates instead of doors and windows. The look is plain data that one
// drawer turns into pickets, railings, hedges and so on.
export type FenceLook = Readonly<{
  height: number;
  post: number | null; // post color; posts stand at both ends of every segment
  rails: readonly number[]; // elevations of horizontal rails
  pickets: number; // upright boards or bars per segment
  panel: Readonly<{ alpha: number; thick: number }> | null; // a filled panel: boards, mesh, hedge
  postSize?: number; // thicker posts become capped pillars
  base?: Readonly<{ height: number; color: number; thick: number }>; // a low wall the bars stand on
  rope?: Readonly<{ z: number; sag: number; color: number }>; // hangs from post to post, dipping `sag` in the middle
}>;
// A wall style is a material. Its color shows on any side that has no paint.
// Glass is a see-through material: the pane at `alpha`, with a thin `frame` around it
export type GlassLook = Readonly<{ alpha: number; frame: number }>;
// A pole wall is posts and a beam along the top, no panel: it encloses like a wall (so a walkway ringed
// with poles, or poles against a building, is a room) and any room it bounds gets a canopy on top
export type PoleLook = Readonly<{ post: number; beam: number; canopy: number }>;
export type WallStyle = Base & Readonly<{ kind: 'wall'; color: number; floor?: string; fence?: FenceLook; glass?: GlassLook; pole?: PoleLook }>;
// An opening is a hole in one wall segment: it spans `from`..`to` along the segment (0..1) and
// `bottom`..`top` in height (pixels). The hole holds a door leaf or glass, or stays open (arch).
// Doors, windows and arches are all the same shape of data, differing only in these numbers.
export type OpeningFill = Readonly<{ color: number; alpha: number }>;
// An arched gate (on fences): tall pillars at the run's outer ends and an arch between them. Each piece
// of the span draws its own slice, from its role alone: the start piece rises from its pillar in a
// quarter curve, middle pieces carry the arch's flat top, and the end piece comes down to its pillar.
// Elevations in pixels: the arch springs from the pillars at `spring` and is `rise` higher at the top.
export type ArchLook = Readonly<{ color: number; pillar: number; pillarSize: number; pillarHeight: number; spring: number; rise: number }>;
export type OpeningLook = Readonly<{ from: number; to: number; bottom: number; top: number; fill: OpeningFill | null; role?: SpanRole; arch?: ArchLook }>;
// A wide opening spans several wall segments. The catalog item (shown in the tray) names its three
// pieces; each piece is its own hidden opening that knows its parent and its role in the span.
export type SpanRole = 'start' | 'middle' | 'end';
export type SpanPieces = Readonly<{ start: string; middle: string; end: string }>;
export type OpeningDef = Base &
  OpeningLook &
  Readonly<{ kind: 'opening'; pieces?: SpanPieces; parent?: string; role?: SpanRole; gate?: true }>; // gates go on fences only
export type CatalogItem = ObjectDef | TileDef | TerrainDef | WallStyle | OpeningDef | CulvertDef | PaintDef;

// Small helpers to keep the table below readable
const box = (dx: number, dy: number, w: number, h: number, z: number, height: number, color: number): Part =>
  ({ shape: 'box', dx, dy, w, h, z, height, color });
const cyl = (dx: number, dy: number, w: number, h: number, z: number, height: number, color: number): Part => ({
  shape: 'cylinder', dx, dy, w, h, z, height, color,
});
const cone = (dx: number, dy: number, w: number, h: number, z: number, height: number, color: number): Part => ({
  shape: 'cone', dx, dy, w, h, z, height, color,
});
const pyr = (dx: number, dy: number, w: number, h: number, z: number, height: number, color: number): Part =>
  ({ shape: 'pyramid', dx, dy, w, h, z, height, color });
// A stem with a flower head on top, centered on (cx, cy), growing up from height `base`
// (0 for the ground; the top of the soil for a planter)
// A round crown: five thin round slices sized like a ball (narrow, wide, widest, wide, narrow),
// darker underneath and lighter on top. A ball as tall as it is wide reads full from the camera;
// in pixels that is about 45 per tile of diameter.
const BALL = [0.6, 0.92, 1, 0.92, 0.6];
const crown = (cx: number, cy: number, r: number, z: number, dark: number, mid: number, light: number): Part[] => {
  const height = r * 2 * 45;
  const slice = height / BALL.length;
  const colors = [dark, mid, mid, light, light];
  return BALL.map((k, i) => {
    const rr = r * k;
    return cyl(cx - rr, cy - rr, rr * 2, rr * 2, z + slice * i, slice + 0.5, colors[i] ?? mid);
  });
};

// A dome of rock: six round slices, widest at the ground, lighter toward the top
const dome = (cx: number, cy: number, r: number, z: number, height: number, dark: number, light: number): Part[] =>
  [1, 0.97, 0.91, 0.82, 0.68, 0.46].map((k, i) => {
    const rr = r * k;
    return cyl(cx - rr, cy - rr, rr * 2, rr * 2, z + (height / 6) * i, height / 6, i < 3 ? dark : light);
  });

// A small tree on one tile (#51): a trunk, two limbs to side clumps at different heights along x (or y,
// when `across`), and a leader up the middle to a top clump; side clump boxes stay clear of the leader
const sideTree = (trunk: number, leaf: readonly [number, number, number], top: number, opt: { across?: boolean; z?: number; lean?: readonly [number, number]; r?: number; rt?: number } = {}): Part[] => {
  const { across = false, z = 30, lean = [34, 40], r = 0.23, rt = 0.3 } = opt;
  const at = (u: number): [number, number] => (across ? [0.5, u] : [u, 0.5]);
  return [
    cyl(0.43, 0.43, 0.14, 0.14, 0, z, trunk),
    ...[1, -1].flatMap((c, i) => {
      const [x0, y0] = at(0.5 + c * 0.08), [cx, cy] = at(0.5 + c * 0.27), cz = lean[i]!;
      return [...limbTo(x0, y0, z - 4, cx, cy, cz, 2, trunk, 0.05), ...crown(cx, cy, r, cz, ...leaf)];
    }),
    cyl(0.46, 0.46, 0.08, 0.08, z, top - z, trunk),
    ...crown(0.5, 0.5, rt, top, leaf[0], leaf[1], leaf[2]),
  ];
};

// A conifer: stacked cones, each tier narrower than the one below
const pine = (cx: number, cy: number, r: number, z: number, height: number, color: number, light: number): Part[] =>
  [1, 0.78, 0.55].map((k, i) => {
    const rr = r * k;
    return cone(cx - rr, cy - rr, rr * 2, rr * 2, z + height * 0.27 * i, height * 0.46, i === 1 ? light : color);
  });

// A crooked limb for bare trees and dry bushes: `n` steps from (x, y, z), each moving (dx, dy) along
// the ground and `dz` up. Each step is a box from one point to the next and exactly `dz` tall, so the
// steps touch at their edges but never overlap (overlapping parts cannot be sorted back to front).
// Thinner toward the tip; `snow` turns the top 1.5 px of every step white.
const snap = (v: number): number => Math.round(v * 1024) / 1024; // exact in binary, so touching stays touching
const limb = (x: number, y: number, z: number, dx: number, dy: number, dz: number, n: number, color: number, snow?: number, t0 = 0.06): Part[] =>
  Array.from({ length: n }, (_, i) => {
    const t = snap(Math.max(t0 * 0.55, t0 - i * t0 * 0.15));
    const [xa, xb] = [snap(x + dx * i), snap(x + dx * (i + 1))];
    const [ya, yb] = [snap(y + dy * i), snap(y + dy * (i + 1))];
    const bz = dz >= 0 ? z + dz * i : z + dz * (i + 1); // a negative dz steps down: each step sits below the last
    const span = (p: number, q: number): readonly [number, number] =>
      // a 1/1024 tile gap (about 0.03 px) between steps along the ground, so a step is cleanly behind or
      // in front of the next instead of touching it on a side and the top at once
      Math.abs(q - p) >= t ? [Math.min(p, q), Math.abs(q - p) - 1 / 1024] : [snap((p + q) / 2 - t / 2), t];
    const [bx, w] = span(xa, xb);
    const [by, h] = span(ya, yb);
    const tall = Math.abs(dz);
    return snow === undefined
      ? [box(bx, by, w, h, bz, tall, color)]
      : [box(bx, by, w, h, bz, tall - 1.5, color), box(bx, by, w, h, bz + tall - 1.5, 1.5, snow)];
  }).flat();

// A bare crown: limbs leaving the trunk at different heights, each forking into two shorter twigs at its
// tip (turned 40 degrees either way; the second twig starts one twig-step higher so the two never
// overlap), so the tree reads as branching. Each limb is [angle in degrees, reach per step, height]
const bareCrown = (limbs: readonly (readonly [number, number, number])[], color: number, snow?: number): Part[] =>
  limbs.flatMap(([deg, step, z]) => {
    const a = (deg * Math.PI) / 180, n = 3, dz = 3, r = 0.075; // limbs start just outside the trunk
    const dx = Math.cos(a) * step, dy = Math.sin(a) * step;
    const x0 = 0.5 + Math.cos(a) * r, y0 = 0.5 + Math.sin(a) * r;
    const tip = [x0 + dx * n, y0 + dy * n, z + dz * n] as const;
    const twig = (turn: number, lift: number) => {
      const b = a + (turn * Math.PI) / 180;
      return limb(tip[0], tip[1], tip[2] + lift, Math.cos(b) * 0.06, Math.sin(b) * 0.06, 3, 2, color, snow, 0.026);
    };
    return [...limb(x0, y0, z, dx, dy, dz, n, color, snow, 0.045), ...twig(40, 0), ...twig(-40, 3)];
  });

// A limb from one point to another in `n` steps (see limb), for branches that must end exactly under a
// clump of leaves
const limbTo = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, color: number, t0: number): Part[] =>
  limb(x0, y0, z0, (x1 - x0) / n, (y1 - y0) / n, (z1 - z0) / n, n, color, undefined, t0);

// A frond or broad leaf from (x, y, z) heading out at `deg`: it rises `up` steps of `rise` px, then arches
// down `down` steps of `fall` px, `step` tiles along the ground per step, tapering from width `t0`
const frond = (x: number, y: number, z: number, deg: number, step: number, up: number, rise: number, down: number, fall: number, color: number, t0: number): Part[] => {
  const a = (deg * Math.PI) / 180, dx = Math.cos(a) * step, dy = Math.sin(a) * step;
  return [
    ...limb(x, y, z, dx, dy, rise, up, color, undefined, t0),
    // the arch starts under the last rising step, so the two never share space where they meet
    ...limb(x + dx * up, y + dy * up, z + rise * (up - 1), dx, dy, -fall, down, color, undefined, t0 * 0.8),
  ];
};

const flower = (cx: number, cy: number, stem: number, color: number, head: number, base = 0): Part[] => [
  box(cx - 0.025, cy - 0.025, 0.05, 0.05, base, stem, 0x16a34a),
  box(cx - head / 2, cy - head / 2, head, head, base + stem, Math.max(4, head * 30), color),
];
const fence = (id: string, name: string, color: number, look: FenceLook): WallStyle => ({ kind: 'wall', group: 'fences', id, name, color, fence: look });
const WOOD: OpeningFill = { color: 0x78350f, alpha: 1 };
const GLASS: OpeningFill = { color: 0x7dd3fc, alpha: 0.9 };
const opening = (
  group: GroupId,
  id: string,
  name: string,
  from: number,
  to: number,
  bottom: number,
  top: number,
  fill: OpeningFill | null,
): OpeningDef => ({ kind: 'opening', group, id, name, from, to, bottom, top, fill });
// A spanning opening: the tray item plus its start, middle and end pieces. `margin` is the solid wall
// left at the outer end of the first and last segment; inner ends are open so the run reads as one.
const spanning = (
  group: GroupId,
  id: string,
  name: string,
  bottom: number,
  top: number,
  fill: OpeningFill | null,
  margin: number,
  arch?: ArchLook,
): OpeningDef[] => {
  const piece = (role: SpanRole, from: number, to: number): OpeningDef =>
    ({ ...opening(group, `${id}:${role}`, name, from, to, bottom, top, fill), parent: id, role, ...(arch ? { arch } : {}) });
  return [
    { ...opening(group, id, name, 0, 1, bottom, top, fill), pieces: { start: `${id}:start`, middle: `${id}:middle`, end: `${id}:end` }, ...(arch ? { arch } : {}) },
    piece('start', margin, 1),
    piece('middle', 0, 1),
    piece('end', 0, 1 - margin),
  ];
};
const obj = (group: GroupId,id: string, name: string, w: number, h: number, parts: Part[]): ObjectDef =>
  ({ kind: 'object', group, id, name, w, h, parts });


// ===== Garden pieces =====
const STONE = 0xa8a29e;
const STONE_DARK = 0x78716c;

// An arch across a 2x1 footprint (along x), from x = a to x = b, springing at `spring` and `rise`
// higher in the middle. Steps along x each cover the height the curve passes through, so the band has
// no gaps where it is steep; `top` says where each step's top is, for things set on the arch.
const archSteps = (a: number, b: number, y: number, depth: number, spring: number, rise: number, band: number, color: number, n = 16) =>
  Array.from({ length: n }, (_, i) => {
    const [x0, x1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
    const z = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - ((2 * (x - a)) / (b - a) - 1) ** 2));
    const [lo, hi] = [Math.min(z(x0), z(x1)), Math.max(z(x0), z(x1)) + band];
    return { part: box(x0, y, x1 - x0, depth, lo, hi - lo, color), x0, x1, top: hi };
  });

// A garden clock in stone on one tile: a dark stone ring under a pale stone face, twelve dark hour
// marks (the 12 a little bigger), iron hands showing three o'clock with a brass cap, and a clump of
// flowers in each corner of the tile. "12" is at the top of the screen when unturned. The hands are
// chains of small squares touching at their corners, so they run along the screen's up and right.
const floralClock = (): Part[] => {
  const c = 0.5;
  const up: readonly [number, number] = [-Math.SQRT1_2, -Math.SQRT1_2]; // screen up, in grid terms
  const right: readonly [number, number] = [Math.SQRT1_2, -Math.SQRT1_2]; // screen right
  const R = 0.25;
  const marks = Array.from({ length: 12 }, (_, h) => {
    const t = (h * Math.PI) / 6;
    const [x, y] = [c + R * (up[0] * Math.cos(t) + right[0] * Math.sin(t)), c + R * (up[1] * Math.cos(t) + right[1] * Math.sin(t))];
    const s = h === 0 ? 0.07 : 0.05;
    return box(x - s / 2, y - s / 2, s, s, 9, 1.5, h === 0 ? 0x292524 : 0x57534e);
  });
  const S = 0.04;
  const hand = (dx: number, dy: number, n: number) =>
    Array.from({ length: n }, (_, k) => box(c + dx * S * (k + 0.5) - S / 2, c + dy * S * (k + 0.5) - S / 2, S, S, 9, 1.2, 0x1c1917));
  const clump = (x: number, y: number) => [
    box(x, y, 0.1, 0.1, 0, 4, 0x15803d),
    box(x + 0.01, y + 0.01, 0.04, 0.04, 4, 3, 0xec4899),
    box(x + 0.055, y + 0.055, 0.035, 0.035, 4, 3, 0xfbbf24),
  ];
  return [
    ...clump(0.005, 0.005), // flowers in the corners, outside the stone
    ...clump(0.89, 0.005),
    ...clump(0.005, 0.89),
    ...clump(0.89, 0.89),
    cyl(0.12, 0.12, 0.76, 0.76, 0, 7, STONE_DARK), // stone drum
    cyl(0.17, 0.17, 0.66, 0.66, 7, 2, 0xe7e5e4), // pale stone face
    ...marks,
    ...hand(-1, -1, 3), // minute hand to 12
    ...hand(1, -1, 2), // hour hand to 3
    cyl(0.465, 0.465, 0.07, 0.07, 10.2, 1.5, 0xb45309),
  ];
};


// ===== Road pieces =====
// Two families: wide roads, 5 tiles across (two lanes of 2 and a middle row that holds a median), and
// narrow roads, 3 across. Every piece has white edge lines 0.22 in from its sides and a dashed white
// center line, dashes half a tile on and half off, so pieces line up in any order. A straight is one
// tile long and runs along x; a curve enters at x = 0 (the outer edge at y = 0) and turns toward +y.
export const ASPHALT = 0x44444c; // the Asphalt path's color, so roads and asphalt paths join without a seam
const ROAD_LINE = 0xf1f5f9;
const BAY_YELLOW = 0xfacc15;
const LINE = 0.08; // line width, in tiles
const EDGE = [0.18, 0.26] as const; // where an edge line lies, in from the road's side
const WIDE = 5;
const NARROW = 3; // medium roads (named narrow before #31, so their ids still say narrow)
const SMALL = 2; // narrow roads and dirt roads (#31)

const rectMark = (x0: number, y0: number, x1: number, y1: number, color: number, alpha?: number): Mark =>
  ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color, ...(alpha !== undefined ? { alpha } : {}) });

// A band about (cx, cy) between two radii that may change along it (r0(t), r1(t) for t from 0 to 1),
// from angle a0 to a1 (radians; 0 is +x, -PI/2 is -y), sampled finely enough to look round
const band = (cx: number, cy: number, r0: (t: number) => number, r1: (t: number) => number, a0: number, a1: number, color: number): Mark => {
  const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * r1(0.5) * 4));
  const at = (r: (t: number) => number, i: number): MarkPoint => {
    const t = i / n;
    const a = a0 + (a1 - a0) * t;
    return [cx + r(t) * Math.cos(a), cy + r(t) * Math.sin(a)];
  };
  const outer = Array.from({ length: n + 1 }, (_, i) => at(r1, i));
  const inner = Array.from({ length: n + 1 }, (_, i) => at(r0, n - i));
  return { pts: [...outer, ...inner], color };
};
// A ring sector of fixed radii
const sector = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, color: number): Mark =>
  band(cx, cy, () => r0, () => r1, a0, a1, color);

// The cells a piece stands on: those with some sample point inside its asphalt
const cellsWhere = (w: number, h: number, inside: (x: number, y: number) => boolean): Cell[] =>
  Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })).filter(({ x, y }) =>
    [0.1, 0.35, 0.65, 0.9].some((sx) => [0.1, 0.35, 0.65, 0.9].some((sy) => inside(x + sx, y + sy))));

// The lines inside a road, across its width from y = 0: a narrow road has a dashed center line; a
// wide road has four 1-tile lanes, dashed lane lines 1 tile in from each side, and a middle divider row
// between two solid lines (where a median goes)
type LaneLine = Readonly<{ at: number; dashed: boolean }>;
const laneLines = (width: number): readonly LaneLine[] =>
  width === SMALL ? [] : width === WIDE
    ? [{ at: 1, dashed: true }, { at: 2, dashed: false }, { at: 3, dashed: false }, { at: 4, dashed: true }]
    : [{ at: width / 2, dashed: true }];

// A quarter turn about (0, cy) whose inner and outer radii (rIn(t), rOut(t), t from 0 at the entry to
// 1 at the exit) may change along it: a plain curve keeps them, a turn transition narrows the road.
// ===== Lane arrows (#40) =====
// Where the middle of each lane lies across a straight road of a class, from its y = 0 side: halfway
// between the lines that bound it (edge lines, lane lines; a wide road's middle divider row is no lane).
// Each lane is given as [from, to, middle].
export const laneSpans = (cls: RoadClass): readonly (readonly [number, number, number])[] => {
  const width = cls === 'wide' ? WIDE : cls === 'medium' ? NARROW : SMALL;
  // a narrow road has no center line, but its two lanes still meet in the middle
  const inner = cls === 'narrow' ? [SMALL / 2] : laneLines(width).map((l) => l.at);
  const bounds = [(EDGE[0] + EDGE[1]) / 2, ...inner, width - (EDGE[0] + EDGE[1]) / 2];
  return bounds.slice(1).map((to, i) => [bounds[i] ?? 0, to, ((bounds[i] ?? 0) + to) / 2] as const)
    .filter(([from, to]) => !(cls === 'wide' && from === 2 && to === 3));
};
// One shape for all three arrows in a paint, so heads match: length along +x, width across (the whole
// arrow, turns included, fits in it), shaft thickness, and the head's length and width
const ARROW_SIZE: Record<ArrowPaint, Readonly<{ len: number; across: number; shaft: number; headLen: number; headW: number }>> = {
  wide: { len: 1.5, across: 0.46, shaft: 0.08, headLen: 0.26, headW: 0.24 },
  narrow: { len: 1.5, across: 0.46, shaft: 0.08, headLen: 0.26, headW: 0.24 },
  medium: { len: 1.7, across: 0.56, shaft: 0.09, headLen: 0.3, headW: 0.28 },
  off: { len: 1.5, across: 0.46, shaft: 0.08, headLen: 0.26, headW: 0.24 },
};
// A thick line along a path of points, as one polygon (left side out, right side back)
const thickPath = (path: readonly MarkPoint[], t: number): MarkPoint[] => {
  const side = (sign: number) => path.map(([x, y], i) => {
    const [ax, ay] = path[Math.max(i - 1, 0)] ?? [x, y];
    const [bx, by] = path[Math.min(i + 1, path.length - 1)] ?? [x, y];
    const n = Math.hypot(bx - ax, by - ay) || 1;
    return [x - ((by - ay) / n) * sign * t / 2, y + ((bx - ax) / n) * sign * t / 2] as const;
  });
  return [...side(1), ...side(-1).reverse()];
};
// An arrow of a kind in a paint, in a 3 by 1 row pointing along +x, centered in the row. A turn's shaft
// runs along the side away from its turn, then bends in a quarter circle; its head is the straight
// arrow's head, pointing across.
const arrowMarksCache = new Map<string, Mark[]>();
export function arrowMarks(kind: ArrowKind, paint: ArrowPaint): Mark[] {
  const key = `${kind}:${paint}`;
  const cached = arrowMarksCache.get(key);
  if (cached) return cached;
  const { len, across, shaft, headLen, headW } = ARROW_SIZE[paint];
  const x0 = (3 - len) / 2;
  const cy = 0.5;
  const head = (tx: number, ty: number, dx: number, dy: number): Mark => {
    const bx = tx - dx * headLen;
    const by = ty - dy * headLen;
    return { pts: [[tx, ty], [bx - dy * headW / 2, by + dx * headW / 2], [bx + dy * headW / 2, by - dx * headW / 2]], color: ROAD_LINE };
  };
  let marks: Mark[];
  if (kind === 'straight') {
    marks = [
      { pts: thickPath([[x0, cy], [x0 + len - headLen + 0.01, cy]], shaft), color: ROAD_LINE },
      head(x0 + len, cy, 1, 0),
    ];
  } else {
    const s = kind === 'left' ? -1 : 1; // a left turn bends toward -y
    const ys = cy - s * (across / 2 - shaft / 2);
    const r = across - shaft / 2 - headLen - 0.02;
    const xb = x0 + len - headW / 2 - r;
    const bend = Array.from({ length: 12 }, (_, i) => {
      const a = ((i + 1) * Math.PI) / 24;
      return [xb + r * Math.sin(a), ys + s * r * (1 - Math.cos(a))] as const;
    });
    const path: MarkPoint[] = [[x0, ys], [xb, ys], ...bend];
    const [ex] = path[path.length - 1] ?? [xb, ys];
    marks = [{ pts: thickPath(path, shaft), color: ROAD_LINE }, head(ex, cy + s * across / 2, 0, s)];
  }
  arrowMarksCache.set(key, marks);
  return marks;
}

// Edge lines follow both sides; `lines` gives the lines inside, each at a radius along the turn, dashed
// ones half a tile on, half off.
type TurnLine = Readonly<{ r: (t: number) => number; dashed: boolean }>;
const quarterTurn = (
  cy: number, rIn: (t: number) => number, rOut: (t: number) => number,
  lines: readonly TurnLine[] = [{ r: (t) => (rIn(t) + rOut(t)) / 2, dashed: true }],
): { marks: Mark[]; inside: (x: number, y: number) => boolean } => {
  const [a0, a1] = [-Math.PI / 2, 0];
  const lineMarks = lines.flatMap(({ r, dashed }) => {
    if (!dashed) return [band(0, cy, (t) => r(t) - LINE / 2, (t) => r(t) + LINE / 2, a0, a1, ROAD_LINE)];
    const length = ((r(0) + r(1)) / 2) * (Math.PI / 2);
    return Array.from({ length: Math.ceil(length) }, (_, k) => [0.25 + k, 0.75 + k] as const)
      .filter(([, b]) => b <= length - 0.1)
      .map(([a, b]) => {
        // a dash covers t from ta to tb of the turn; the band walks its own 0..1, so map it back
        const [ta, tb] = [a / length, b / length];
        const at = (u: number) => r(ta + (tb - ta) * u);
        return band(0, cy, (u) => at(u) - LINE / 2, (u) => at(u) + LINE / 2, a0 + ta * (a1 - a0), a0 + tb * (a1 - a0), ROAD_LINE);
      });
  });
  const marks = [
    band(0, cy, rIn, rOut, a0, a1, ASPHALT),
    band(0, cy, (t) => rOut(t) - EDGE[1], (t) => rOut(t) - EDGE[0], a0, a1, ROAD_LINE),
    band(0, cy, (t) => Math.max(0, rIn(t) + EDGE[0]), (t) => rIn(t) + EDGE[1], a0, a1, ROAD_LINE),
    ...lineMarks,
  ];
  const inside = (x: number, y: number) => {
    const a = Math.atan2(y - cy, x);
    if (a < a0 || a > a1) return false;
    const t = (a - a0) / (a1 - a0);
    const r = Math.hypot(x, y - cy);
    return r > rIn(t) && r < rOut(t);
  };
  return { marks, inside };
};
// A plain curve of a road `width` wide with the given inner radius, on a square footprint
const curve = (width: number, inner: number) => {
  const size = inner + width;
  // y = 0 of a straight is the outer side of the curve, so a line `at` in lies at radius size - at
  const lines = laneLines(width).map(({ at, dashed }) => ({ r: () => size - at, dashed }));
  const { marks, inside } = quarterTurn(size, () => inner, () => size, lines);
  return { marks, cells: cellsWhere(size, size, inside), size };
};
// A turn that narrows a road `from` across to `to` across about a tight inside corner: it enters at
// x = 0 and leaves through y = from, turning right (toward +y). Mirrored, it turns left. Wide to medium
// and, since #31b, medium to narrow.
const turnTransition = (from: number, to: number) => {
  // the outer edge draws in from `from` to `to`, but never past x = to, so near the exit it runs straight
  const out = (t: number) => Math.min(from - (from - to) * t, to / Math.max(1e-6, Math.sin((t * Math.PI) / 2)));
  // a narrow road has no center line, so a turn down to one carries none
  const { marks, inside } = to === SMALL ? quarterTurn(from, () => 0, out, []) : quarterTurn(from, () => 0, out);
  return { marks, cells: cellsWhere(to, from, inside) };
};
const wideTurn = turnTransition(WIDE, NARROW);
const mediumTurn = turnTransition(NARROW, SMALL);
const mirrorY = (h: number) => (m: Mark): Mark => ({ ...m, pts: m.pts.map(([x, y]) => [x, h - y] as MarkPoint) });

// A straight line of width w from (x0, y0) to (x1, y1), as a thin quad
const segMark = (x0: number, y0: number, x1: number, y1: number, w: number, color: number): Mark => {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / len) * (w / 2), ((x1 - x0) / len) * (w / 2)];
  return { pts: [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], color };
};
// A road edge line turning a junction's corner at (cx, cy): a quarter ring at the edge line's
// distance, starting at angle a0 (0 is +x, PI/2 is +y)
const cornerLine = (cx: number, cy: number, a0: number): Mark => sector(cx, cy, EDGE[0], EDGE[1], a0, a0 + Math.PI / 2, ROAD_LINE);
const flat = (layer: GroundLayer, group: GroupId, id: string, name: string, w: number, h: number, marks: Mark[], cells?: Cell[]): ObjectDef =>
  ({ kind: 'object', group, id, name, w, h, parts: [], marks, layer, ...(cells ? { cells } : {}) });

// Road pieces of a width: one tile long straights (with the +y side, or both sides, dashed where a
// bay opens off them), a junction square with edge lines turning its open corners, and a road end
// with rounded corners
const edgeLine = (y0: number, y1: number, dashed: boolean): Mark => (dashed ? rectMark(0.25, y0, 0.75, y1, ROAD_LINE) : rectMark(0, y0, 1, y1, ROAD_LINE));
const straight = (width: number, dashed: 0 | 1 | 2 = 0): Mark[] => [
  rectMark(0, 0, 1, width, ASPHALT),
  edgeLine(EDGE[0], EDGE[1], dashed === 2),
  edgeLine(width - EDGE[1], width - EDGE[0], dashed >= 1),
  ...laneLines(width).map(({ at, dashed: d }) => edgeLine(at - LINE / 2, at + LINE / 2, d)),
];
// A junction of w along x by h along y. `closedTop` keeps the edge line along y = 0 (a T); the open
// corners get small curves joining the edge lines of the roads that meet there.
const junction = (w: number, h: number, closedTop: boolean): Mark[] => [
  rectMark(0, 0, w, h, ASPHALT),
  ...(closedTop ? [rectMark(0, EDGE[0], w, EDGE[1], ROAD_LINE)] : [cornerLine(0, 0, 0), cornerLine(w, 0, 0.5 * Math.PI)]),
  cornerLine(w, h, Math.PI),
  cornerLine(0, h, 1.5 * Math.PI),
];
// Points along an arc about (cx, cy) of radius r from angle a0 to a1
const arcPoints = (cx: number, cy: number, r: number, a0: number, a1: number, n = 8): MarkPoint[] =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + ((a1 - a0) * i) / n), cy + r * Math.sin(a0 + ((a1 - a0) * i) / n)]);
// The end of a road: one tile long, its far corners rounded with radius r, the edge lines following
const roadEnd = (width: number, r: number): Mark[] => {
  const a = Math.PI / 2;
  return [
    { pts: [[0, 0], ...arcPoints(1 - r, r, r, -a, 0), ...arcPoints(1 - r, width - r, r, 0, a), [0, width]], color: ASPHALT },
    rectMark(0, EDGE[0], 1 - r, EDGE[1], ROAD_LINE),
    sector(1 - r, r, r - EDGE[1], r - EDGE[0], -a, 0, ROAD_LINE),
    rectMark(1 - EDGE[1], r, 1 - EDGE[0], width - r, ROAD_LINE),
    sector(1 - r, width - r, r - EDGE[1], r - EDGE[0], 0, a, ROAD_LINE),
    rectMark(0, width - EDGE[1], 1 - r, width - EDGE[0], ROAD_LINE),
  ];
};

// ===== Narrow roads and dirt roads (#31), both 2 across =====
// Narrow roads are paved with an edge line on each side and no center line (see laneLines), so they come
// from the paved helpers above. Dirt roads are packed ochre earth, picked to sit apart from the Dirt path
// tile and the Dirt terrain, worn into two wheel tracks with a strip between them where nothing is drawn,
// so the ground under the road shows there (grass on a lawn, snow on snow: #52).
export const DIRT = 0xb58139;
export const TRACK = 0xa06f30;
// the worn parts of a dirt road across it, from its y = 0 side: two wheel tracks; and the open middle
const DIRT_BANDS: readonly (readonly [number, number, number])[] = [[0.34, 0.66, TRACK], [1.34, 1.66, TRACK]];
const STRIP: readonly [number, number] = [0.88, 1.12];
const dirtStraight: Mark[] = [rectMark(0, 0, 1, STRIP[0], DIRT), rectMark(0, STRIP[1], 1, SMALL, DIRT), ...DIRT_BANDS.map(([a, b, c]) => rectMark(0, a, 1, b, c))];
// a dirt curve like `curve`, its tracks and strip following round
const dirtCurve = (inner: number) => {
  const size = inner + SMALL;
  const [a0, a1] = [-Math.PI / 2, 0];
  const marks = [sector(0, size, inner, size - STRIP[1], a0, a1, DIRT), sector(0, size, size - STRIP[0], size, a0, a1, DIRT), ...DIRT_BANDS.map(([a, b, c]) => sector(0, size, size - b, size - a, a0, a1, c))];
  const inside = (x: number, y: number) => {
    const r = Math.hypot(x, y - size);
    return x >= 0 && y <= size && r > inner && r < size;
  };
  return { marks, cells: cellsWhere(size, size, inside), size };
};
// the end of a dirt road, rounded like `roadEnd`, its tracks and open strip stopping short of the round
const dirtEnd = (r: number): Mark[] => {
  const a = Math.PI / 2;
  return [
    { pts: [[0, 0], ...arcPoints(1 - r, r, r, -a, 0), ...arcPoints(1 - r, SMALL - r, r, 0, a), [0, SMALL], [0, STRIP[1]], [0.45, STRIP[1]], [0.45, STRIP[0]], [0, STRIP[0]]], color: DIRT },
    ...DIRT_BANDS.map(([y0, y1, c]) => rectMark(0, y0, 0.45, y1, c)),
  ];
};
// dirt meeting a paved narrow road end to end: earth with its tracks from x = 0, a ragged edge, then
// asphalt with its edge lines to x = 1
const ragged: MarkPoint[] = [[0.62, 0], [0.5, 0.18], [0.6, 0.4], [0.46, 0.62], [0.58, 0.86], [0.44, 1.08], [0.6, 1.3], [0.48, 1.52], [0.58, 1.76], [0.5, 2]];
const dirtToPaved: Mark[] = [
  rectMark(0, 0, 1, STRIP[0], DIRT),
  rectMark(0, STRIP[1], 1, SMALL, DIRT),
  rectMark(0.5, STRIP[0], 1, STRIP[1], DIRT),
  ...DIRT_BANDS.map(([a, b, c]) => rectMark(0, a, 0.5, b, c)),
  { pts: [[1, 0], ...ragged, [1, SMALL]], color: ASPHALT },
  rectMark(0.66, EDGE[0], 1, EDGE[1], ROAD_LINE),
  rectMark(0.66, SMALL - EDGE[1], 1, SMALL - EDGE[0], ROAD_LINE),
];
// A dirt junction, a T leaving through +y or a cross. At each open corner the near tracks (radius 0.5)
// and the far ones (radius 1.5) curve from one road into the next, as turning wheels wear them; a T's
// closed side keeps its far track straight through. The open strips end in a round tip just inside: the
// earth is one square with a notch cut in from each open side.
const dirtJunction = (cross: boolean): Mark[] => {
  const [a, b] = [0.34, 0.66];
  const q = Math.PI / 2;
  const corners: readonly (readonly [number, number, number])[] = cross
    ? [[0, 0, 0], [SMALL, 0, q], [SMALL, SMALL, 2 * q], [0, SMALL, 3 * q]]
    : [[SMALL, SMALL, 2 * q], [0, SMALL, 3 * q]];
  const arcs = corners.flatMap(([cx, cy, a0]) => [sector(cx, cy, a, b, a0, a0 + q, TRACK), sector(cx, cy, 1 + a, 1 + b, a0, a0 + q, TRACK)]);
  // a notch in from the middle of a side: along the side's edge, in 0.25, round a half circle, back out
  const notch = (side: 'n' | 'e' | 's' | 'w'): MarkPoint[] => {
    const [lo, hi] = STRIP, d = 0.25, rr = (hi - lo) / 2, m = SMALL / 2;
    const half = (cx: number, cy: number, from: number) => arcPoints(cx, cy, rr, from, from - Math.PI);
    switch (side) {
      case 'n': return [[lo, 0], [lo, d], ...half(m, d, Math.PI), [hi, d], [hi, 0]];
      case 'e': return [[SMALL, lo], [SMALL - d, lo], ...half(SMALL - d, m, -q), [SMALL - d, hi], [SMALL, hi]];
      case 's': return [[hi, SMALL], [hi, SMALL - d], ...half(m, SMALL - d, 0), [lo, SMALL - d], [lo, SMALL]];
      case 'w': return [[0, hi], [d, hi], ...half(d, m, q), [d, lo], [0, lo]];
    }
  };
  const earth: MarkPoint[] = [[0, 0], ...(cross ? notch('n') : []), [SMALL, 0], ...notch('e'), [SMALL, SMALL], ...notch('s'), [0, SMALL], ...notch('w')];
  return [
    { pts: earth, color: DIRT },
    ...(cross ? [] : [rectMark(0, a, SMALL, b, TRACK)]),
    ...arcs,
  ];
};
// a medium road narrowing to a narrow one over 2 tiles: its y = 0 side runs straight, so the narrow road
// stays on whole tiles, and the other draws in from 3 to 2; edge lines follow both, the center line ends
const narrowing: Mark[] = [
  { pts: [[0, 0], [2, 0], [2, 2], [0, 3]], color: ASPHALT },
  rectMark(0, EDGE[0], 2, EDGE[1], ROAD_LINE),
  // the drawn-in side's edge line, cut square at both ends so it meets the straight lines either side
  { pts: [[0, 3 - EDGE[1]], [2, 2 - EDGE[1]], [2, 2 - EDGE[0]], [0, 3 - EDGE[0]]], color: ROAD_LINE },
  rectMark(0.25, 1.5 - LINE / 2, 0.75, 1.5 + LINE / 2, ROAD_LINE),
];
// the tightest turns, on their own 2 by 2 (#31c): inner radius 0, so the inside meets in a point
const smallCorner = curve(SMALL, 0);
const smallBend = curve(SMALL, 1);
const smallCurve = curve(SMALL, 3);
const dirtCorner = dirtCurve(0);
const dirtBend = dirtCurve(1);
const dirtGentle = dirtCurve(3);
// A bus stop box (#31c): a yellow outline inside a bus bay's lane, BUS in block letters reading along it
const busBox: Mark[] = (() => {
  const Y = BAY_YELLOW;
  const [y0, y1] = [0.22, 1.5];
  const t = 0.07;
  const box = [rectMark(0.12, y0, 2.88, y0 + t, Y), rectMark(0.12, y1 - t, 2.88, y1, Y), rectMark(0.12, y0, 0.12 + t, y1, Y), rectMark(2.88 - t, y0, 2.88, y1, Y)];
  const s = 0.11; // letter stroke
  const [ly0, ly1] = [0.42, 1.3];
  const lm = (ly0 + ly1) / 2;
  const w = 0.5;
  const B = (x: number): Mark[] => [
    rectMark(x, ly0, x + s, ly1, Y),
    rectMark(x, ly0, x + w - 0.08, ly0 + s, Y), rectMark(x, lm - s / 2, x + w - 0.04, lm + s / 2, Y), rectMark(x, ly1 - s, x + w, ly1, Y),
    rectMark(x + w - 0.08 - s, ly0, x + w - 0.08, lm, Y), rectMark(x + w - s, lm, x + w, ly1, Y),
  ];
  const U = (x: number): Mark[] => [rectMark(x, ly0, x + s, ly1, Y), rectMark(x + w - s, ly0, x + w, ly1, Y), rectMark(x, ly1 - s, x + w, ly1, Y)];
  const S = (x: number): Mark[] => [
    rectMark(x, ly0, x + w, ly0 + s, Y), rectMark(x, ly0, x + s, lm, Y), rectMark(x, lm - s / 2, x + w, lm + s / 2, Y),
    rectMark(x + w - s, lm, x + w, ly1, Y), rectMark(x, ly1 - s, x + w, ly1, Y),
  ];
  return [...box, ...B(0.6), ...U(1.25), ...S(1.9)];
})();

// ===== Running track kit (#32) =====
// A track is TRACK_LANES lanes of half a tile (two runners side by side per tile) in the Running track
// path's red, a white line at every lane's edge. A straight is one tile long and runs along x; a curve
// is a quarter turn of inner radius TRACK_INNER, so four make the oval's round ends and the infield is
// 2 x TRACK_INNER across (a 12 by 6 court fits between 12 tiles of straights).
const TRACK_RED = 0xcf5f3c;
const TRACK_W = 3; // tiles across
const TRACK_LANES = 6; // half a tile each: a tile holds two runners side by side
const LANE_W = TRACK_W / TRACK_LANES;
const TRACK_INNER = 4;
const TL = 0.05; // track line width
const trackLineAts = Array.from({ length: TRACK_LANES + 1 }, (_, i) => Math.min(TRACK_W - 0.03 - TL / 2, Math.max(0.03 + TL / 2, i * LANE_W)));
const trackStraight: Mark[] = [
  rectMark(0, 0, 1, TRACK_W, TRACK_RED),
  ...trackLineAts.map((at) => rectMark(0, at - TL / 2, 1, at + TL / 2, ROAD_LINE)),
];
const trackCurve = (() => {
  const size = TRACK_INNER + TRACK_W;
  const [a0, a1] = [-Math.PI / 2, 0];
  const marks = [
    sector(0, size, TRACK_INNER, size, a0, a1, TRACK_RED),
    ...trackLineAts.map((at) => sector(0, size, size - at - TL / 2, size - at + TL / 2, a0, a1, ROAD_LINE)),
  ];
  const inside = (x: number, y: number) => { const r = Math.hypot(x, y - size); return x >= 0 && y <= size && r > TRACK_INNER && r < size; };
  return { marks, cells: cellsWhere(size, size, inside), size };
})();
// Lane numbers: 3 by 5 block digits, read by a runner heading along +x (top toward +x, left toward -y)
const DIGITS: Record<number, readonly string[]> = {
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['###', '..#', '###', '#..', '###'],
  3: ['###', '..#', '###', '..#', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'],
  6: ['###', '#..', '###', '#.#', '###'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'],
};
const digitMarks = (d: number, xTop: number, yMid: number, px: number): Mark[] =>
  (DIGITS[d] ?? []).flatMap((row, r) => [...row].flatMap((ch, c) =>
    ch === '#' ? [rectMark(xTop - (r + 1) * px, yMid + (0.5 - c) * px, xTop - r * px, yMid + (1.5 - c) * px, ROAD_LINE)] : []));
const startLine: Mark[] = [
  rectMark(0.82, 0.03, 0.88, TRACK_W - 0.03, ROAD_LINE),
  ...Array.from({ length: TRACK_LANES }, (_, i) => digitMarks(i + 1, 0.7, (i + 0.5) * LANE_W, 0.08)).flat(),
];
const finishLine: Mark[] = (() => {
  const q = 0.16;
  const across = Math.round((TRACK_W - 0.06) / q);
  const qa = (TRACK_W - 0.06) / across;
  return [0, 1].flatMap((row) => Array.from({ length: across }, (_, k) =>
    rectMark(0.3 + row * q, 0.03 + k * qa, 0.3 + (row + 1) * q, 0.03 + (k + 1) * qa, (k + row) % 2 === 0 ? ROAD_LINE : 0x111827)));
})();
const wideSharp = curve(WIDE, 1);
const wideGentle = curve(WIDE, 4);
const narrowSharp = curve(NARROW, 1);
const narrowGentle = curve(NARROW, 4);


// Sports court markings (#33): white lines only, painted over whatever floor is under them (a court
// floor, the gym floor, asphalt, grass). A real court is 28 by 15 m; here it is 12 by 6 tiles, so lengths
// along the court scale by CX and across by CY, and circles by CR (between the two). The court runs along
// x; its baskets sit on the center line (y = 3) at each end.
const CX = 12 / 28, CY = 6 / 15, CR = 0.41, CL = 0.07;
const courtEnd = (bx: number, dir: 1 | -1): Mark[] => {
  const x = (m: number) => bx + dir * m * CX;
  const [k0, k1] = [Math.min(x(0), x(5.8)), Math.max(x(0), x(5.8))];
  const [kTop, kBot] = [(7.5 - 2.45) * CY, (7.5 + 2.45) * CY];
  const ft = x(5.8);
  // the three-point line: straight along each side, 0.9 m in, then an arc about the basket
  const bk = x(1.575), r = 6.75 * CR, side = 0.9 * CY, ang = Math.asin((3 - side) / r);
  const xs = bk + dir * Math.cos(ang) * r;
  const [c0, c1] = [Math.min(x(0), xs), Math.max(x(0), xs)];
  const face = dir > 0 ? 0 : Math.PI; // toward the middle of the court
  return [
    rectMark(k0, kTop, k1, kTop + CL, ROAD_LINE),
    rectMark(k0, kBot - CL, k1, kBot, ROAD_LINE),
    rectMark(ft - CL / 2, kTop, ft + CL / 2, kBot, ROAD_LINE),
    sector(ft, 3, 1.8 * CR - CL / 2, 1.8 * CR + CL / 2, face - Math.PI / 2, face + Math.PI / 2, ROAD_LINE),
    rectMark(c0, side - CL / 2, c1, side + CL / 2, ROAD_LINE),
    rectMark(c0, 6 - side - CL / 2, c1, 6 - side + CL / 2, ROAD_LINE),
    sector(bk, 3, r - CL / 2, r + CL / 2, face - ang, face + ang, ROAD_LINE),
  ];
};
// the outline of a court l long and 6 wide
const courtOutline = (l: number): Mark[] => [
  rectMark(0, 0, l, CL, ROAD_LINE), rectMark(0, 6 - CL, l, 6, ROAD_LINE),
  rectMark(0, 0, CL, 6, ROAD_LINE), rectMark(l - CL, 0, l, 6, ROAD_LINE),
];
// Mini soccer (#34): the same 12 by 6 as the basketball court; its lines are a small pitch's scaled by
// 3/4 (penalty box 2.5 deep, goal box 1, penalty spot 2, center circle 1.4, corner arcs 0.4)
const VOLLEY_TAPE = 0x2f6fd8;
const SK = 0.75;
const NET = 0xd6d9de;
const soccerEnd = (bx: number, dir: 1 | -1): Mark[] => {
  const box = (depth: number, half: number): Mark[] => {
    const x1 = bx + dir * depth;
    const [a, b] = [Math.min(bx, x1), Math.max(bx, x1)];
    return [rectMark(a, 3 - half, b, 3 - half + CL, ROAD_LINE), rectMark(a, 3 + half - CL, b, 3 + half, ROAD_LINE), rectMark(x1 - CL / 2, 3 - half, x1 + CL / 2, 3 + half, ROAD_LINE)];
  };
  const spotX = bx + dir * 2 * SK, r = 1.2 * SK;
  // the arc outside the penalty box, about the penalty spot: it starts on the box's front line
  const ang = Math.acos((2.5 * SK - 2 * SK) / r), face = dir > 0 ? 0 : Math.PI;
  return [
    ...box(2.5 * SK, 2.5 * SK),
    ...box(1 * SK, 1.5 * SK),
    sector(spotX, 3, 0, 0.07, 0, Math.PI * 2, ROAD_LINE),
    sector(spotX, 3, r - CL / 2, r + CL / 2, face - ang, face + ang, ROAD_LINE),
  ];
};
const corner = (x: number, y: number, a: number): Mark => sector(x, y, 0.3 - CL / 2, 0.3 + CL / 2, a, a + Math.PI / 2, ROAD_LINE);

const COURTS: readonly ObjectDef[] = [
  // Running track kit (#32)
  { ...flat('road', 'track', 'track-straight', 'Track straight', 1, TRACK_W, trackStraight), run: true },
  flat('road', 'track', 'track-curve', 'Track curve', trackCurve.size, trackCurve.size, trackCurve.marks, trackCurve.cells),
  flat('marking', 'track', 'start-line', 'Start line', 1, TRACK_W, startLine),
  flat('marking', 'track', 'finish-line', 'Finish line', 1, TRACK_W, finishLine),
  flat('marking', 'courts', 'basketball-court', 'Basketball court', 12, 6, [
    ...courtOutline(12),
    rectMark(6 - CL / 2, 0, 6 + CL / 2, 6, ROAD_LINE),
    sector(6, 3, 1.8 * CR - CL / 2, 1.8 * CR + CL / 2, 0, Math.PI * 2, ROAD_LINE),
    ...courtEnd(0, 1),
    ...courtEnd(12, -1),
  ]),
  // half a court: one end, and half the center circle on its far line
  flat('marking', 'courts', 'half-basketball-court', 'Half court', 6, 6, [
    ...courtOutline(6),
    sector(6, 3, 1.8 * CR - CL / 2, 1.8 * CR + CL / 2, Math.PI / 2, Math.PI * 1.5, ROAD_LINE),
    ...courtEnd(0, 1),
  ]),
  flat('marking', 'courts', 'mini-soccer-court', 'Mini soccer court', 12, 6, [
    ...courtOutline(12),
    rectMark(6 - CL / 2, 0, 6 + CL / 2, 6, ROAD_LINE),
    sector(6, 3, 1.4 * SK - CL / 2, 1.4 * SK + CL / 2, 0, Math.PI * 2, ROAD_LINE),
    sector(6, 3, 0, 0.08, 0, Math.PI * 2, ROAD_LINE),
    ...soccerEnd(0, 1),
    ...soccerEnd(12, -1),
    corner(0, 0, 0), corner(12, 0, Math.PI / 2), corner(12, 6, Math.PI), corner(0, 6, Math.PI * 1.5),
  ]),
  // Tennis (#35), also 12 by 6: doubles sidelines on the edge, singles sidelines 0.75 in, service lines
  // 3.23 either side of the middle (where the net stands; real courts paint no line there), the center
  // service line between them, and a short center mark on each baseline
  flat('marking', 'courts', 'tennis-court', 'Tennis court', 12, 6, [
    ...courtOutline(12),
    rectMark(0, 0.75, 12, 0.75 + CL, ROAD_LINE),
    rectMark(0, 6 - 0.75 - CL, 12, 6 - 0.75, ROAD_LINE),
    rectMark(6 - 3.23 - CL / 2, 0.75, 6 - 3.23 + CL / 2, 6 - 0.75, ROAD_LINE),
    rectMark(6 + 3.23 - CL / 2, 0.75, 6 + 3.23 + CL / 2, 6 - 0.75, ROAD_LINE),
    rectMark(6 - 3.23, 3 - CL / 2, 6 + 3.23, 3 + CL / 2, ROAD_LINE),
    rectMark(0, 3 - CL / 2, 0.18, 3 + CL / 2, ROAD_LINE),
    rectMark(12 - 0.18, 3 - CL / 2, 12, 3 + CL / 2, ROAD_LINE),
  ]),
  // Beach volleyball (#38): 8 by 4 (a real court is 16 by 8 m), its outline and middle line in blue tape so
  // they show on sand; the Volleyball net stands on the middle line
  flat('marking', 'courts', 'volleyball-court', 'Volleyball court', 8, 4, [
    rectMark(0, 0, 8, CL, VOLLEY_TAPE), rectMark(0, 4 - CL, 8, 4, VOLLEY_TAPE),
    rectMark(0, CL, CL, 4 - CL, VOLLEY_TAPE), rectMark(8 - CL, CL, 8, 4 - CL, VOLLEY_TAPE),
    rectMark(4 - CL / 2, CL, 4 + CL / 2, 4 - CL, VOLLEY_TAPE),
  ]),
];



// A duck (#41): one item that swims on water and stands on land. Afloat its body sits just above the
// surface; on land the same duck is lifted onto two orange legs, so both looks are the same size.
const duck = (id: string, name: string, body: number, tail: number, head: number): ObjectDef => {
  const swimming = [
    box(0.36, 0.4, 0.3, 0.2, 1, 6, body),
    box(0.36, 0.42, 0.08, 0.16, 5, 4, tail),
    box(0.58, 0.44, 0.12, 0.12, 7, 6, head),
    box(0.7, 0.47, 0.08, 0.06, 9, 2, 0xf59e0b), // bill
  ];
  return {
    ...obj('animals', id, name, 1, 1, [
      box(0.46, 0.43, 0.04, 0.04, 0, 2, 0xf59e0b), box(0.46, 0.53, 0.04, 0.04, 0, 2, 0xf59e0b), // legs
      ...swimming.map((p) => ({ ...p, z: p.z + 1 })),
    ]),
    afloat: swimming,
  };
};

// Farm animals with color variants (#41), each facing +x.
const hen = (id: string, name: string, body: number, tail: number): ObjectDef =>
  obj('animals', id, name, 1, 1, [
    box(0.44, 0.42, 0.04, 0.04, 0, 3, 0xe0a030), box(0.44, 0.54, 0.04, 0.04, 0, 3, 0xe0a030), // legs
    box(0.32, 0.38, 0.3, 0.24, 3, 8, body),
    box(0.26, 0.42, 0.06, 0.16, 8, 7, tail),
    box(0.62, 0.43, 0.1, 0.14, 9, 7, body), // head
    box(0.72, 0.47, 0.05, 0.06, 12, 1.5, 0xe0a030), // beak
    box(0.72, 0.47, 0.03, 0.06, 9, 2.5, 0xd03a2a), // wattle
    box(0.63, 0.47, 0.08, 0.06, 16, 2.5, 0xd03a2a), // comb
  ]);
type CowLook = Readonly<{ head: number; muzzle: number; ears: number; legs: number; tail: number }>;
const cow = (id: string, name: string, body: readonly Part[], c: CowLook): ObjectDef =>
  obj('animals', id, name, 1, 1, [
    ...[[0.2, 0.33], [0.2, 0.6], [0.63, 0.33], [0.63, 0.6]].map(([x, y]) => box(x!, y!, 0.07, 0.07, 0, 9, c.legs)),
    ...body, // fills x 0.18 to 0.72, y 0.32 to 0.68, z 9 to 20
    box(0.3, 0.42, 0.14, 0.16, 6, 3, 0xf0a8b4), // udder
    box(0.15, 0.48, 0.03, 0.04, 11, 9, c.tail),
    box(0.72, 0.37, 0.16, 0.26, 14, 9, c.head),
    box(0.88, 0.41, 0.06, 0.18, 14, 4, c.muzzle),
    box(0.73, 0.31, 0.05, 0.06, 20, 2, c.ears), box(0.73, 0.63, 0.05, 0.06, 20, 2, c.ears),
    box(0.76, 0.39, 0.04, 0.04, 23, 2, 0xe8dcc0), box(0.76, 0.57, 0.04, 0.04, 23, 2, 0xe8dcc0), // horns
  ]);

// A cow's spotted body (#41): blocks of uneven size, B black and W white, bottom layer then top.
const cowBody = (): Part[] => {
  const xs = [0.18, 0.27, 0.4, 0.5, 0.62, 0.72], ys = [0.32, 0.43, 0.55, 0.68], zs = [9, 15, 20];
  const layers = [
    ['WBWWW', 'WWWWB', 'BWWWB'],
    ['WBBWW', 'WBWWB', 'BWWBB'],
  ];
  return layers.flatMap((rows, k) => rows.flatMap((row, j) => [...row].map((c, i) =>
    box(xs[i]!, ys[j]!, xs[i + 1]! - xs[i]!, ys[j + 1]! - ys[j]!, zs[k]!, zs[k + 1]! - zs[k]!, c === 'B' ? 0x26262a : 0xf4f2ee))));
};

// ===== Fields (#41) =====
// A field is a painted tile like Canal. Its look (rows, the bank round a patch) is drawn from its id in
// render/patterns.ts; here each crop gets its two tiles, one per row direction. The color is the
// swatch and preview color, measured apart from every other ground like the terrains (#43a).
const FIELDS: readonly (readonly [string, string, number])[] = [
  ['field-plowed', 'Plowed field', 0x703020],
  ['field-sprouts', 'Sprouting field', 0x647024],
  ['field-wheat', 'Wheat', 0xd8b84e],
  ['field-corn', 'Corn', 0x3f6a26],
  ['field-vegetables', 'Vegetables', 0x7fb860],
  ['field-rice', 'Rice paddy', 0x6a9aa0],
  ['field-sunflowers', 'Sunflower field', 0xf2c230],
  ['field-lavender', 'Lavender field', 0x8a72b4],
  ['field-tea', 'Tea', 0x2f5a2e],
];
const fieldTiles: readonly TileDef[] = FIELDS.flatMap(([id, name, color]) => [
  { kind: 'tile', group: 'fields', id, name, color, field: { rows: 'x', pair: `${id}-y` } },
  { kind: 'tile', group: 'fields', id: `${id}-y`, name, color, field: { rows: 'y', pair: id } },
]);

const ITEMS: readonly CatalogItem[] = [
  // Scenery: decor
  obj('decor', 'crate', 'Crate', 1, 1, [box(0.15, 0.15, 0.7, 0.7, 0, 22, 0xb7791f)]),
  obj('decor', 'rock', 'Rock', 1, 1, [pyr(0.15, 0.2, 0.7, 0.6, 0, 16, 0x9ca3af), pyr(0.5, 0.45, 0.35, 0.35, 0, 9, 0x6b7280)]),
  obj('outdoor', 'bench', 'Park bench', 2, 1, [
    box(0.25, 0.35, 0.15, 0.3, 0, 8, 0x57534e),
    box(1.6, 0.35, 0.15, 0.3, 0, 8, 0x57534e),
    box(0.15, 0.3, 1.7, 0.4, 8, 5, 0xa16207),
  ]),
  obj('outdoor', 'picnic-table', 'Picnic table', 2, 1, [
    // benches on both long sides of the table, all one piece
    box(0.25, 0.08, 0.08, 0.14, 0, 7, 0x8b5a2b),
    box(1.67, 0.08, 0.08, 0.14, 0, 7, 0x8b5a2b),
    box(0.15, 0.05, 1.7, 0.2, 7, 2, 0xb7794b),
    box(0.3, 0.4, 0.08, 0.2, 0, 14, 0x8b5a2b),
    box(1.62, 0.4, 0.08, 0.2, 0, 14, 0x8b5a2b),
    box(0.05, 0.28, 1.9, 0.44, 14, 2, 0xb7794b),
    box(0.25, 0.78, 0.08, 0.14, 0, 7, 0x8b5a2b),
    box(1.67, 0.78, 0.08, 0.14, 0, 7, 0x8b5a2b),
    box(0.15, 0.75, 1.7, 0.2, 7, 2, 0xb7794b),
  ]),
  obj('outdoor', 'stone-bench', 'Stone bench', 2, 1, [
    box(0.2, 0.35, 0.25, 0.3, 0, 8, 0x78716c),
    box(1.55, 0.35, 0.25, 0.3, 0, 8, 0x78716c),
    box(0.1, 0.3, 1.8, 0.4, 8, 4, 0xa8a29e),
  ]),
  obj('outdoor', 'wooden-bench', 'Wooden bench', 2, 1, [
    // a traditional slatted bench: back posts and slats first, then legs, seat slats, armrests
    box(0.15, 0.24, 0.1, 0.07, 8, 18, 0x6b3e1f),
    box(1.75, 0.24, 0.1, 0.07, 8, 18, 0x6b3e1f),
    box(0.25, 0.26, 1.5, 0.04, 14, 3, 0x9a5b2b),
    box(0.25, 0.26, 1.5, 0.04, 20, 3, 0x9a5b2b),
    box(0.15, 0.31, 0.1, 0.4, 0, 8, 0x6b3e1f),
    box(1.75, 0.31, 0.1, 0.4, 0, 8, 0x6b3e1f),
    ...[0.32, 0.45, 0.58].map((y) => box(0.15, y, 1.7, 0.11, 8, 2, 0x9a5b2b)),
    box(0.12, 0.3, 0.16, 0.44, 15, 2, 0x6b3e1f),
    box(1.72, 0.3, 0.16, 0.44, 15, 2, 0x6b3e1f),
  ]),
  obj('outdoor', 'umbrella-table', 'Umbrella table', 2, 2, [
    cyl(0.2, 0.75, 0.38, 0.38, 0, 7, 0xf5f5f4), // far chairs: round seats with a back
    box(0.18, 0.82, 0.05, 0.24, 7, 9, 0xe7e5e4),
    cyl(0.75, 0.2, 0.38, 0.38, 0, 7, 0xf5f5f4),
    box(0.82, 0.18, 0.24, 0.05, 7, 9, 0xe7e5e4),
    cyl(0.94, 0.94, 0.12, 0.12, 0, 12, 0x374151), // table: pedestal and round top
    cyl(0.55, 0.55, 0.9, 0.9, 12, 2, 0xf5f5f4),
    cyl(0.97, 0.97, 0.06, 0.06, 14, 30, 0xd6d3d1), // pole
    cyl(1.42, 0.81, 0.38, 0.38, 0, 7, 0xf5f5f4), // near chair
    box(1.77, 0.88, 0.05, 0.24, 7, 9, 0xe7e5e4),
    cone(0.12, 0.12, 1.76, 1.76, 42, 10, 0xdc2626), // umbrella
    cyl(0.96, 0.96, 0.08, 0.08, 52, 3, 0xf5f5f4), // finial
  ]),
  obj('outdoor', 'park-bin', 'Park bin', 1, 1, [
    box(0.32, 0.32, 0.36, 0.36, 0, 18, 0x166534),
    box(0.32, 0.68, 0.36, 0.01, 5, 2, 0x14532d),
    box(0.32, 0.68, 0.36, 0.01, 12, 2, 0x14532d),
    box(0.3, 0.3, 0.4, 0.4, 18, 3, 0x14532d), // lid
    box(0.4, 0.4, 0.2, 0.2, 21, 2, 0x14532d),
  ]),
  obj('outdoor', 'bird-bath', 'Bird bath', 1, 1, [
    box(0.42, 0.42, 0.16, 0.16, 0, 12, 0xa8a29e),
    box(0.25, 0.25, 0.5, 0.5, 12, 4, 0xd6d3d1),
    box(0.3, 0.3, 0.4, 0.4, 14, 2.5, 0x7dd3fc),
  ]),
  obj('outdoor', 'small-bench', 'Small bench', 1, 1, [
    box(0.2, 0.35, 0.1, 0.3, 0, 8, 0x57534e),
    box(0.7, 0.35, 0.1, 0.3, 0, 8, 0x57534e),
    box(0.12, 0.3, 0.76, 0.4, 8, 5, 0xa16207),
  ]),
  obj('outdoor', 'small-table', 'Small table', 1, 1, [
    box(0.2, 0.2, 0.08, 0.08, 0, 14, 0x8b5a2b),
    box(0.72, 0.2, 0.08, 0.08, 0, 14, 0x8b5a2b),
    box(0.2, 0.72, 0.08, 0.08, 0, 14, 0x8b5a2b),
    box(0.72, 0.72, 0.08, 0.08, 0, 14, 0x8b5a2b),
    box(0.15, 0.15, 0.7, 0.7, 14, 2, 0xb7794b),
  ]),

  // Scenery: garden (flowers first, parts listed back to front)
  obj('garden', 'flowerbed', 'Flower bed', 1, 1, [
    box(0.1, 0.1, 0.8, 0.8, 0, 6, 0x78350f),
    box(0.2, 0.2, 0.15, 0.15, 6, 7, 0xf472b6),
    box(0.6, 0.25, 0.15, 0.15, 6, 7, 0xfacc15),
    box(0.3, 0.6, 0.15, 0.15, 6, 7, 0xf87171),
    box(0.65, 0.65, 0.15, 0.15, 6, 7, 0xa78bfa),
  ]),
  obj('garden', 'tulips', 'Tulips', 1, 1, [
    ...flower(0.25, 0.3, 10, 0xef4444, 0.12),
    ...flower(0.6, 0.25, 12, 0xfacc15, 0.12),
    ...flower(0.3, 0.65, 11, 0xec4899, 0.12),
    ...flower(0.65, 0.6, 9, 0xf97316, 0.12),
  ]),
  obj('garden', 'flower-pot', 'Flower pot', 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 12, 0xc2410c),
    box(0.33, 0.33, 0.34, 0.34, 12, 2, 0x422006),
    // grow from the soil, not the ground; offset along one grid axis so they stay side by side on screen
    // whichever way the pot is turned
    ...flower(0.39, 0.5, 9, 0xf472b6, 0.1, 14),
    ...flower(0.61, 0.5, 7, 0xfacc15, 0.1, 14),
  ]),
  obj('garden', 'sunflowers', 'Sunflowers', 1, 1, [
    ...flower(0.3, 0.42, 28, 0xfacc15, 0.2),
    ...flower(0.66, 0.52, 22, 0xfacc15, 0.2),
  ]),
  // A rose arch to walk under: white lattice sides wrapped in vines, a white arch with leaves and roses on top
  obj('garden', 'rose-arch', 'Rose arch', 2, 1, (() => {
    const steps = archSteps(0.2, 1.8, 0.36, 0.28, 30, 18, 4, 0xf5f5f4);
    return [
      box(0.02, 0.4, 0.06, 0.2, 2, 26, 0x15803d), // vines on the outer sides
      box(1.92, 0.4, 0.06, 0.2, 2, 26, 0x15803d),
      ...[8, 17, 24].flatMap((z) => [box(0.005, 0.44, 0.015, 0.12, z, 3, 0xec4899), box(1.98, 0.44, 0.015, 0.12, z, 3, 0xec4899)]),
      box(0.08, 0.36, 0.12, 0.28, 0, 34, 0xf5f5f4), // lattice sides
      box(1.8, 0.36, 0.12, 0.28, 0, 34, 0xf5f5f4),
      ...steps.map((st) => st.part),
      ...steps.map((st, i) =>
        i % 2 === 0
          ? box(st.x0, 0.38, st.x1 - st.x0, 0.24, st.top, 3, 0x16a34a)
          : box(st.x0 + 0.03, 0.42, st.x1 - st.x0 - 0.06, 0.16, st.top, 4, 0xec4899),
      ),
    ];
  })()),
  // A wooden pergola arch: four posts, two beams along it and rafters across
  obj('garden', 'wooden-arch', 'Wooden arch', 2, 1, [
    box(0.1, 0.22, 0.1, 0.1, 0, 36, 0x8b5a2b),
    box(1.8, 0.22, 0.1, 0.1, 0, 36, 0x8b5a2b),
    box(0.1, 0.68, 0.1, 0.1, 0, 36, 0x8b5a2b),
    box(1.8, 0.68, 0.1, 0.1, 0, 36, 0x8b5a2b),
    box(0.04, 0.21, 1.92, 0.12, 36, 4, 0xa0693a),
    box(0.04, 0.67, 1.92, 0.12, 36, 4, 0xa0693a),
    ...[0.15, 0.48, 0.81, 1.14, 1.47, 1.8].map((x) => box(x, 0.12, 0.06, 0.76, 40, 3, 0xb7794b)),
  ]),
  obj('garden', 'floral-clock', 'Floral clock', 1, 1, floralClock()),
  // A dolphin leaping from a wave, on a stone plinth: tail low at the back, back arched up with a
  // dorsal fin, head coming down at the front (+x), held up by a rod in the middle of the wave
  obj('garden', 'dolphin-statue', 'Dolphin statue', 1, 1, [
    box(0.18, 0.18, 0.64, 0.64, 0, 4, STONE_DARK),
    box(0.22, 0.22, 0.56, 0.56, 4, 8, STONE),
    box(0.34, 0.3, 0.32, 0.4, 12, 6, 0x93c5fd), // the wave
    box(0.36, 0.34, 0.28, 0.32, 18, 2, 0xdbeafe), // foam
    box(0.47, 0.47, 0.06, 0.06, 20, 7, STONE_DARK), // the rod
    box(0.12, 0.3, 0.08, 0.4, 20, 3, 0x64748b), // tail flukes
    box(0.2, 0.44, 0.12, 0.12, 21, 7, 0x64748b),
    box(0.32, 0.41, 0.12, 0.18, 25, 9, 0x64748b),
    box(0.44, 0.4, 0.14, 0.2, 27, 10, 0x64748b), // the top of the arc
    box(0.48, 0.48, 0.06, 0.04, 37, 5, 0x475569), // dorsal fin
    box(0.58, 0.41, 0.12, 0.18, 25, 9, 0x64748b),
    box(0.7, 0.43, 0.08, 0.14, 22, 7, 0x64748b), // head
    box(0.78, 0.47, 0.06, 0.06, 22, 3, 0x64748b), // beak
  ]),
  // An owl on a plinth: round body and head, ear tufts on both sides, and on the front (+x) a pale
  // face disc with big amber eyes, a beak and a pale belly
  obj('garden', 'owl-statue', 'Owl statue', 1, 1, [
    box(0.2, 0.2, 0.6, 0.6, 0, 4, STONE_DARK),
    box(0.25, 0.25, 0.5, 0.5, 4, 8, STONE),
    cyl(0.3, 0.3, 0.4, 0.4, 12, 15, 0x8b7355),
    cyl(0.29, 0.29, 0.4, 0.4, 27, 12, 0x9c8463),
    box(0.4, 0.31, 0.08, 0.07, 39, 6, 0x8b7355), // ear tufts
    box(0.4, 0.6, 0.08, 0.07, 39, 6, 0x8b7355),
    box(0.7, 0.4, 0.02, 0.2, 14, 11, 0xd6c7a1), // belly
    box(0.69, 0.33, 0.02, 0.32, 28, 10, 0xe7dcc0), // face disc
    box(0.71, 0.36, 0.02, 0.11, 31, 6, 0xfbbf24), // eyes
    box(0.71, 0.51, 0.02, 0.11, 31, 6, 0xfbbf24),
    box(0.73, 0.39, 0.012, 0.05, 32, 4, 0x1c1917),
    box(0.73, 0.54, 0.012, 0.05, 32, 4, 0x1c1917),
    box(0.71, 0.475, 0.035, 0.05, 28, 3, 0xd97706), // beak
  ]),
  obj('waterside', 'pond', 'Pond', 2, 2, [
    box(0.1, 0.1, 1.8, 1.8, 0, 3, 0xa8a29e),
    box(0.25, 0.25, 1.5, 1.5, 0, 4, 0x38bdf8),
  ]),

  // Trees
  // Trees vary in height against a wall (56px, one storey): small ornamentals around 1.2 storeys,
  // everyday trees about 1.5, the tallest about 2. Crowns fill nearly the whole tile so they read full.
  obj('trees', 'pine', 'Pine', 1, 1, [
    cyl(0.44, 0.44, 0.12, 0.12, 0, 14, 0x7c4a1e),
    ...pine(0.5, 0.5, 0.46, 10, 76, 0x15803d, 0x16a34a),
  ]),
  obj('trees', 'tall-pine', 'Tall pine', 1, 1, [
    cyl(0.44, 0.44, 0.12, 0.12, 0, 20, 0x7c4a1e),
    ...pine(0.5, 0.5, 0.44, 16, 102, 0x166534, 0x15803d),
  ]),
  obj('trees', 'oak', 'Round tree', 1, 1, [
    // a ring of four short limbs, each with a small clump, under one big clump on the leader: a full,
    // round everyday tree
    cyl(0.43, 0.43, 0.14, 0.14, 0, 30, 0x7c4a1e),
    ...[0, 90, 180, 270].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const cx = 0.5 + c * 0.32, cy = 0.5 + sn * 0.32, cz = 34 + (i % 2) * 4;
      return [...limbTo(0.5 + c * 0.08, 0.5 + sn * 0.08, 28, cx, cy, cz, 2, 0x7c4a1e, 0.045), ...crown(cx, cy, 0.16, cz, 0x16a34a, 0x22c55e, 0x4ade80)];
    }),
    cyl(0.46, 0.46, 0.08, 0.08, 30, 24, 0x7c4a1e),
    ...crown(0.5, 0.5, 0.3, 54, 0x16a34a, 0x22c55e, 0x4ade80),
  ]),
  obj('trees', 'birch', 'Birch', 1, 1, [
    // two slim white stems from one root, leaning apart, banded with dark marks, each with a small airy
    // clump at its tip
    ...([[0.42, 0.28, 62, 0.08], [0.58, 0.72, 52, 0.07]] as const).flatMap(([x0, x1, top, t], j) => {
      const n = 8, pts = Array.from({ length: n + 1 }, (_, k) => [x0 + (x1 - x0) * (k / n) ** 1.6, (top * k) / n] as const);
      return [
        ...pts.slice(0, -1).flatMap((p, k) => limbTo(p[0], 0.5, p[1], pts[k + 1]![0], 0.5, pts[k + 1]![1], 1, k % 3 === 2 ? 0x1f2937 : 0xf5f5f4, t)),
        ...crown(x1, 0.5, j ? 0.18 : 0.2, top, 0x65a30d, 0x84cc16, 0xa3e635),
      ];
    }),
  ]),
  obj('trees', 'palm', 'Palm', 1, 1, [
    // a straight ringed trunk, four fronds arching from the top and coconuts under them
    ...Array.from({ length: 8 }, (_, k) => cyl(0.46 + k * 0.002, 0.46 + k * 0.002, 0.08 - k * 0.004, 0.08 - k * 0.004, k * 11, 11, k % 2 ? 0xa16207 : 0x92400e)),
    box(0.54, 0.54, 0.07, 0.07, 80, 7, 0x78350f), // coconuts
    box(0.39, 0.54, 0.07, 0.07, 81, 6, 0x6b2f0c),
    box(0.54, 0.39, 0.07, 0.07, 79, 7, 0x78350f),
    ...[0, 90, 180, 270].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.08, 0.5 + Math.sin(a) * 0.08, 88, deg, 0.095, 1, 3, 3, 6, i % 2 ? 0x16a34a : 0x22c55e, 0.16);
    }),
    cyl(0.47, 0.47, 0.06, 0.06, 91, 4, 0x15803d),
  ]),
  obj('trees', 'cherry-blossom', 'Cherry blossom', 1, 1, [
    // a short dark trunk forking low into limbs that spread wide, holding flat clouds of pink blossom
    cyl(0.43, 0.43, 0.14, 0.14, 0, 18, 0x5b3a29),
    ...[1, -1].flatMap((c, i) => {
      const cx = 0.5 + c * 0.27, cz = i ? 30 : 26;
      return [
        ...limbTo(0.5 + c * 0.08, 0.5, 14, cx, 0.5, cz, 2, 0x5b3a29, 0.05),
        cyl(cx - 0.23, 0.27, 0.46, 0.46, cz, 6, 0xf472b6),
        cyl(cx - 0.17, 0.33, 0.34, 0.34, cz + 6, 5, 0xf9a8d4),
      ];
    }),
    cyl(0.465, 0.465, 0.07, 0.07, 18, 24, 0x5b3a29),
    cyl(0.12, 0.12, 0.76, 0.76, 42, 7, 0xf9a8d4), // the top cloud, spreading over both limbs
    cyl(0.22, 0.22, 0.56, 0.56, 49, 6, 0xfbcfe8),
    cyl(0.33, 0.33, 0.34, 0.34, 55, 4, 0xfde4ef),
  ]),
  obj('trees', 'maple', 'Maple', 1, 1, [
    // a trunk that splits into a V, each arm reaching up to its own big clump in autumn red and orange
    cyl(0.43, 0.43, 0.14, 0.14, 0, 24, 0x5b3a29),
    ...limbTo(0.42, 0.5, 20, 0.27, 0.5, 46, 4, 0x5b3a29, 0.06),
    ...crown(0.27, 0.5, 0.23, 46, 0xc2410c, 0xea580c, 0xf59e0b),
    ...limbTo(0.58, 0.5, 20, 0.73, 0.5, 54, 4, 0x5b3a29, 0.06),
    ...crown(0.73, 0.5, 0.23, 54, 0xc2410c, 0xea580c, 0xfbbf24),
  ]),
  obj('trees', 'cypress', 'Cypress', 1, 1, [
    cyl(0.45, 0.45, 0.1, 0.1, 0, 8, 0x5b3a29),
    cyl(0.3, 0.3, 0.4, 0.4, 6, 70, 0x14532d),
    cyl(0.33, 0.33, 0.34, 0.34, 76, 18, 0x166534),
    cone(0.35, 0.35, 0.3, 0.3, 94, 10, 0x166534),
  ]),
  obj('trees', 'shade-tree', 'Shade tree', 2, 2, [
    // a tall brown trunk with four limbs reaching out to the tile's corners, so the crown spreads wide
    // across the view, and one clump high on top; the trunk still shows under it
    cyl(0.86, 0.86, 0.28, 0.28, 0, 44, 0x6b4423),
    cyl(0.92, 0.92, 0.16, 0.16, 44, 44, 0x6b4423),
    ...([[45, 56], [135, 50], [225, 58], [315, 52]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.sign(Math.cos(a)), sn = Math.sign(Math.sin(a));
      const cx = 1 + c * 0.62, cy = 1 + sn * 0.62;
      return [
        ...limbTo(1 + c * 0.14, 1 + sn * 0.14, 40, cx, cy, cz, 4, 0x6b4423, 0.08),
        ...crown(cx, cy, 0.33, cz, 0x166534, i % 2 ? 0x15803d : 0x167a3a, 0x22c55e),
      ];
    }),
    ...crown(1, 1, 0.33, 88, 0x166534, 0x15803d, 0x2fd06a),
  ]),

  // Scenery: shrubs
  obj('shrubs', 'bush', 'Bush', 1, 1, [
    box(0.15, 0.15, 0.7, 0.7, 0, 14, 0x16a34a),
    box(0.27, 0.27, 0.46, 0.46, 14, 6, 0x22c55e),
  ]),
  obj('shrubs', 'round-shrub', 'Round shrub', 1, 1, [
    box(0.25, 0.25, 0.5, 0.5, 0, 10, 0x166534),
    box(0.32, 0.32, 0.36, 0.36, 10, 6, 0x22c55e),
  ]),
  obj('shrubs', 'hedge', 'Hedge', 2, 1, [
    box(0.05, 0.2, 1.9, 0.6, 0, 18, 0x15803d),
    box(0.1, 0.25, 1.8, 0.5, 18, 4, 0x16a34a),
  ]),
  obj('shrubs', 'boxwood', 'Boxwood', 1, 1, [
    box(0.2, 0.2, 0.6, 0.6, 0, 16, 0x166534),
    box(0.22, 0.22, 0.56, 0.56, 16, 1, 0x15803d),
  ]),
  obj('shrubs', 'flowering-bush', 'Flowering bush', 1, 1, [
    box(0.15, 0.15, 0.7, 0.7, 0, 14, 0x15803d),
    box(0.25, 0.25, 0.5, 0.5, 14, 5, 0x16a34a),
    ...[[0.2, 0.6], [0.55, 0.2], [0.65, 0.6], [0.4, 0.4]].map(([x = 0, y = 0]) => box(x, y, 0.12, 0.12, 15, 4, 0xf9a8d4)),
  ]),
  obj('shrubs', 'tall-grass', 'Tall grass', 1, 1, [
    ...[[0.2, 0.25, 16], [0.45, 0.2, 20], [0.7, 0.3, 15], [0.3, 0.5, 18], [0.6, 0.55, 21], [0.4, 0.72, 14], [0.7, 0.72, 17]].map(
      ([x = 0, y = 0, h = 0]) => box(x, y, 0.06, 0.06, 0, h, h > 18 ? 0xa3e635 : 0x84cc16),
    ),
  ]),
  obj('shrubs', 'bamboo', 'Bamboo', 1, 1, [
    ...[[0.25, 0.25, 50], [0.55, 0.2, 56], [0.35, 0.5, 46], [0.65, 0.5, 52], [0.45, 0.72, 44]].flatMap(([x = 0, y = 0, h = 0]) => [
      box(x, y, 0.07, 0.07, 0, h, 0x65a30d),
      box(x - 0.08, y - 0.02, 0.23, 0.11, h - 6, 3, 0x4d7c0f), // leaf tuft
    ]),
  ]),
  obj('shrubs', 'topiary', 'Topiary', 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 8, 0x9a3412),
    box(0.47, 0.47, 0.06, 0.06, 8, 8, 0x7c4a1e),
    box(0.25, 0.25, 0.5, 0.5, 16, 16, 0x15803d),
    box(0.33, 0.33, 0.34, 0.34, 32, 10, 0x22c55e),
  ]),

  // Lamps
  obj('lamps', 'lamp-post', 'Lamp post', 1, 1, [
    box(0.38, 0.38, 0.24, 0.24, 0, 4, 0x334155),
    box(0.45, 0.45, 0.1, 0.1, 4, 50, 0x475569),
    box(0.36, 0.36, 0.28, 0.28, 54, 10, 0xfde047),
  ]),
  obj('lamps', 'lantern', 'Lantern', 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 6, 0x334155),
    box(0.35, 0.35, 0.3, 0.3, 6, 14, 0xfde047),
    pyr(0.3, 0.3, 0.4, 0.4, 20, 8, 0x334155),
  ]),
  obj('lamps', 'street-lamp', 'Street lamp', 1, 1, [
    box(0.38, 0.38, 0.24, 0.24, 0, 4, 0x334155),
    box(0.45, 0.45, 0.1, 0.1, 4, 56, 0x475569),
    box(0.12, 0.45, 0.76, 0.1, 56, 4, 0x475569),
    box(0.1, 0.4, 0.2, 0.2, 46, 10, 0xfde047),
    box(0.7, 0.4, 0.2, 0.2, 46, 10, 0xfde047),
  ]),
  // A bus stop sign: a pole with a blue plate (a white panel on its face, toward +x) and a route plate under it
  obj('lamps', 'bus-sign', 'Bus pole sign', 1, 1, [
    box(0.38, 0.38, 0.24, 0.24, 0, 3, 0x9ca3af),
    box(0.47, 0.47, 0.06, 0.06, 3, 47, 0x64748b),
    box(0.53, 0.25, 0.04, 0.5, 36, 18, 0x2563eb),
    box(0.57, 0.32, 0.012, 0.36, 39, 12, 0xf8fafc),
    box(0.53, 0.35, 0.04, 0.3, 24, 9, 0xf1f5f9),
  ]),
  // A parking gate: a yellow housing and a red and white boom arm reaching across a lane (along +x),
  // resting on a short post at its tip
  obj('lamps', 'parking-gate', 'Parking gate', 3, 1, [
    box(0.1, 0.3, 0.35, 0.4, 0, 22, 0xfacc15),
    box(0.08, 0.28, 0.39, 0.44, 22, 2, 0x334155),
    box(2.75, 0.44, 0.1, 0.12, 0, 15, 0x9ca3af),
    ...Array.from({ length: 10 }, (_, i) => box(0.45 + i * 0.25, 0.46, 0.25, 0.08, 16, 3, i % 2 === 0 ? 0xdc2626 : 0xf8fafc)),
  ]),

  // Waterside (parts listed back to front, bottom to top)
  obj('waterside', 'footbridge', 'Footbridge', 1, 3, [
    // an arch built from five deck steps, each with a rail on both sides
    ...[2, 5, 8, 5, 2].flatMap((top, i) => {
      const y = i * 0.6;
      return [
        box(0.1, y, 0.06, 0.6, top, 9, 0x78350f), // far rail
        box(0.12, y, 0.76, 0.6, top - 3, 3, 0xa16207), // deck
        box(0.84, y, 0.06, 0.6, top, 9, 0x78350f), // near rail
      ];
    }),
  ]),
  obj('waterside', 'lily-pads', 'Lily pads', 1, 1, [
    box(0.15, 0.2, 0.3, 0.28, 0, 1, 0x15803d),
    box(0.55, 0.15, 0.25, 0.25, 0, 1, 0x16a34a),
    box(0.35, 0.55, 0.32, 0.3, 0, 1, 0x15803d),
    box(0.45, 0.63, 0.12, 0.12, 1, 4, 0xf9a8d4), // flower
  ]),
  obj('waterside', 'reeds', 'Reeds', 1, 1, [
    ...[[0.2, 0.25, 26], [0.5, 0.2, 32], [0.35, 0.5, 22], [0.65, 0.45, 28], [0.5, 0.7, 24]].flatMap(([x = 0, y = 0, h = 0]) => [
      box(x, y, 0.06, 0.06, 0, h, 0x65a30d),
      box(x - 0.01, y - 0.01, 0.08, 0.08, h - 8, 6, 0x78350f), // cattail head
    ]),
  ]),
  obj('waterside', 'stepping-stones', 'Stepping stones', 1, 1, [
    box(0.1, 0.12, 0.26, 0.24, 0, 3, 0x9ca3af),
    box(0.4, 0.4, 0.24, 0.22, 0, 3, 0xa8a29e),
    box(0.66, 0.68, 0.24, 0.24, 0, 3, 0x9ca3af),
  ]),
  obj('boats', 'rowboat', 'Rowboat', 1, 2, [
    box(0.28, 0.2, 0.44, 1.6, 0, 7, 0x92400e), // hull
    box(0.34, 0.28, 0.32, 1.44, 4, 3, 0x451a03), // inside
    box(0.28, 0.85, 0.44, 0.12, 7, 2, 0xb45309), // seat
    box(0.1, 0.9, 0.18, 0.04, 6, 1, 0xd6b38a), // oars
    box(0.72, 0.9, 0.18, 0.04, 6, 1, 0xd6b38a),
  ]),
  obj('waterside', 'fountain', 'Fountain', 2, 2, [
    box(0.1, 0.1, 1.8, 1.8, 0, 6, 0xa8a29e), // basin rim
    box(0.22, 0.22, 1.56, 1.56, 0, 7, 0x38bdf8), // water
    box(0.85, 0.85, 0.3, 0.3, 7, 16, 0x9ca3af), // pillar
    box(0.65, 0.65, 0.7, 0.7, 23, 3, 0xa8a29e), // upper bowl
    box(0.72, 0.72, 0.56, 0.56, 24, 3, 0x7dd3fc),
    box(0.94, 0.94, 0.12, 0.12, 26, 10, 0xbae6fd), // spout
  ]),

  // Scenery: sports (#33). A basketball hoop, 1 by 2 so it sits on a court's center line: a post on the
  // baseline at the back (-x), an arm reaching over the court, a white backboard facing +x, and an orange
  // rim with a white net hanging under it. Sized to the small 12 by 6 court rather than to real meters.
  obj('sports', 'basketball-hoop', 'Basketball hoop', 1, 2, [
    box(0.04, 0.84, 0.2, 0.32, 0, 2, 0x4b5563),
    box(0.09, 0.94, 0.1, 0.12, 2, 23, 0x5b6470),
    box(0.19, 0.96, 0.33, 0.08, 20, 2, 0x5b6470),
    box(0.52, 0.62, 0.04, 0.76, 15, 11, 0xf4f4f0),
    box(0.6, 0.94, 0.14, 0.12, 9, 6, 0xe5e7eb),
    box(0.56, 0.9, 0.22, 0.03, 15, 1, 0xe0662a),
    box(0.56, 1.07, 0.22, 0.03, 15, 1, 0xe0662a),
    box(0.75, 0.9, 0.03, 0.2, 15, 1, 0xe0662a),
  ]),

  // A soccer goal (#34), 1 by 2 so it sits on a 6-deep pitch's center line. It stands behind the goal
  // line with its mouth facing +x: white posts and crossbar at the front edge, and a net reaching back into
  // the tile drawn as strands only (solid panels read as a walled pen), lower at the back as a real net
  // slopes, and open on top.
  obj('sports', 'soccer-goal', 'Soccer goal', 1, 2, [
    // the net: strands only, so the grass shows through. Back (11 high), then each side stepping up from
    // 11 at the back to 14 at the front, with a strand along the middle height of each
    ...[0.22, 0.48, 0.74, 1.0, 1.26, 1.52, 1.76].map((y) => box(0.22, y, 0.02, 0.02, 0, 11, NET)),
    box(0.22, 0.22, 0.02, 1.56, 5.5, 0.4, NET),
    box(0.22, 0.22, 0.02, 1.56, 10.6, 0.4, NET),
    ...[0.22, 1.76].flatMap((y) => [
      box(0.42, y, 0.02, 0.02, 0, 11, NET),
      box(0.62, y, 0.02, 0.02, 0, 14, NET),
      box(0.24, y, 0.36, 0.02, 10.6, 0.4, NET),
      box(0.6, y, 0.32, 0.02, 13.6, 0.4, NET),
      box(0.24, y, 0.68, 0.02, 5.5, 0.4, NET),
    ]),
    // white posts and crossbar on the goal line
    box(0.92, 0.18, 0.07, 0.07, 0, 16, 0xf4f4f0),
    box(0.92, 1.75, 0.07, 0.07, 0, 16, 0xf4f4f0),
    box(0.92, 0.18, 0.07, 1.64, 15, 1, 0xf4f4f0),
  ]),

  // A tennis net (#35), 2 by 6 so it stands on a 12-long court's middle line (x = 1 in its footprint) in
  // every facing: a gray post at each end, a thin dark band in two halves either side of a white center
  // strap, and a white tape along the top.
  obj('sports', 'tennis-net', 'Tennis net', 2, 6, [
    box(0.95, 0.05, 0.1, 0.1, 0, 8, 0x5b6470),
    box(0.95, 5.85, 0.1, 0.1, 0, 8, 0x5b6470),
    box(0.98, 0.15, 0.04, 2.82, 0.6, 5.7, 0x2f3439),
    box(0.98, 3.03, 0.04, 2.82, 0.6, 5.7, 0x2f3439),
    box(0.98, 2.97, 0.04, 0.06, 0.6, 5.7, 0xf4f4f0),
    box(0.98, 0.15, 0.04, 5.7, 6.3, 0.7, 0xf4f4f0),
  ]),

  // Biome plants (#51): Woodland, a temperate forest
  // Farm (#41): props for a farmyard. Buildings (a barn, a greenhouse) are built with walls and doors
  obj('farm', 'silo', 'Silo', 2, 2, [
    box(0.15, 0.15, 1.7, 1.7, 0, 3, 0x8a8478), // footing
    // a tall steel drum in bands, under a domed cap, a ladder up the front
    ...[0, 1, 2, 3, 4].map((i) => cyl(0.22, 0.22, 1.56, 1.56, 3 + i * 14, 14, i % 2 ? 0xb9bec4 : 0xc9ced3)),
    ...dome(1, 1, 0.78, 73, 16, 0x9ea4aa, 0xd8dde1),
    box(0.97, 1.78, 0.06, 0.05, 3, 70, 0x6b7076),
  ]),
  obj('farm', 'chicken-coop', 'Chicken coop', 1, 1, [
    // a little house on legs with a ramp down from its door; fence a run round it with Building > Fences
    ...[[0.1, 0.15], [0.62, 0.15], [0.1, 0.77], [0.62, 0.77]].map(([x, y]) => box(x!, y!, 0.08, 0.08, 0, 8, 0x5a4030)),
    box(0.06, 0.1, 0.7, 0.8, 8, 14, 0xb0563a), box(0.7, 0.38, 0.06, 0.24, 9, 8, 0x3a2a20),
    box(0.02, 0.06, 0.78, 0.88, 22, 3, 0x5a4a40), box(0.02, 0.28, 0.78, 0.44, 25, 4, 0x6a5a50),
    box(0.76, 0.4, 0.07, 0.2, 6, 2, 0x8a6a4a), box(0.83, 0.4, 0.07, 0.2, 3, 2, 0x8a6a4a), box(0.9, 0.4, 0.07, 0.2, 0, 2, 0x8a6a4a),
  ]),
  obj('farm', 'tractor', 'Tractor', 2, 1, [
    // big rear wheels and small front ones (rounded with a cross of boxes), a red body and hood
    ...[0.02, 0.84].flatMap((y) => [box(0.24, y, 0.56, 0.14, 4, 12, 0x2a2a2a), box(0.3, y, 0.44, 0.14, 0, 4, 0x2a2a2a), box(0.3, y, 0.44, 0.14, 16, 4, 0x2a2a2a), box(0.44, y + (y < 0.5 ? 0.14 : -0.02), 0.16, 0.02, 7, 6, 0xd9b84a)]),
    ...[0.08, 0.8].flatMap((y) => [box(1.5, y, 0.3, 0.12, 2, 6, 0x2a2a2a), box(1.54, y, 0.22, 0.12, 0, 2, 0x2a2a2a), box(1.54, y, 0.22, 0.12, 8, 2, 0x2a2a2a)]),
    box(0.3, 0.2, 1.6, 0.6, 5, 6, 0x3a3a3a), // chassis
    box(0.96, 0.26, 0.92, 0.48, 11, 10, 0xc8322a), box(1.84, 0.3, 0.06, 0.4, 12, 7, 0x8a8a8a), // hood and grille
    box(0.22, 0.16, 0.6, 0.68, 11, 3, 0xc8322a), // the rear fenders and floor
    box(0.36, 0.36, 0.22, 0.28, 14, 3, 0x2a2a2a), box(0.3, 0.36, 0.06, 0.28, 14, 9, 0x2a2a2a), // seat
    box(0.84, 0.47, 0.04, 0.06, 14, 9, 0x2a2a2a), box(0.76, 0.4, 0.08, 0.2, 23, 1, 0x2a2a2a), // steering
    cyl(1.6, 0.3, 0.06, 0.06, 21, 10, 0x4a4a4a), // exhaust
  ]),
  obj('farm', 'water-trough', 'Water trough', 2, 1, [
    box(0.12, 0.25, 1.76, 0.5, 0, 2, 0x8f979e), // floor
    box(0.12, 0.25, 1.76, 0.05, 2, 7, 0xa7afb6), box(0.12, 0.7, 1.76, 0.05, 2, 7, 0xa7afb6),
    box(0.12, 0.3, 0.05, 0.4, 2, 7, 0xa7afb6), box(1.83, 0.3, 0.05, 0.4, 2, 7, 0xa7afb6),
    box(0.17, 0.3, 1.66, 0.4, 2, 5, 0x5f9fb8), // water
  ]),
  obj('farm', 'hay-bales', 'Hay bales', 1, 1, [
    // three square bales, two side by side and one across them, with twine
    box(0.1, 0.12, 0.38, 0.76, 0, 9, 0xd8b85a), box(0.52, 0.12, 0.38, 0.76, 0, 9, 0xccaa4e),
    box(0.12, 0.3, 0.76, 0.38, 9, 9, 0xe0c46a),
    box(0.1, 0.36, 0.38, 0.02, 9, 0.5, 0x8a6a3a), box(0.52, 0.6, 0.38, 0.02, 9, 0.5, 0x8a6a3a), box(0.36, 0.3, 0.02, 0.38, 18, 0.5, 0x8a6a3a),
  ]),
  obj('farm', 'scarecrow', 'Scarecrow', 1, 1, [
    box(0.475, 0.475, 0.05, 0.05, 0, 20, 0x6a4e34), // the post
    box(0.4, 0.42, 0.2, 0.16, 20, 14, 0x4a6a9a), // a patched shirt
    box(0.2, 0.47, 0.2, 0.06, 30, 4, 0x4a6a9a), box(0.6, 0.47, 0.2, 0.06, 30, 4, 0x4a6a9a), // arms along the crossbar
    box(0.14, 0.47, 0.06, 0.06, 29, 5, 0xe0c46a), box(0.8, 0.47, 0.06, 0.06, 29, 5, 0xe0c46a), // straw hands
    box(0.43, 0.44, 0.14, 0.12, 34, 9, 0xd9c49a), // a sack head
    box(0.36, 0.37, 0.28, 0.26, 43, 1, 0x7a5a2a), box(0.42, 0.43, 0.16, 0.14, 44, 5, 0x7a5a2a), // straw hat
  ]),

  // Orchard (#41): fruit trees and a vine trellis
  ...([
    ['apple-tree', 'Apple tree', 0x3f7a2e, 0x4f8f36, 0x64a644, 0xd23a2a],
    ['orange-tree', 'Orange tree', 0x2f6a2e, 0x3b7d36, 0x4f9444, 0xf28c1e],
  ] as const).map(([id, name, dark, mid, light, fruit]) => {
    const parts = sideTree(0x6b4f3a, [dark, mid, light], 40, { z: 18, lean: [26, 32], r: 0.2, rt: 0.25 });
    const tops = [[0.77, 26 + 0.2 * 90], [0.23, 32 + 0.2 * 90]] as const;
    return obj('orchard', id, name, 1, 1, [
      ...parts,
      // fruit on top of each clump and on the sides of the crown facing out
      ...tops.map(([x, z]) => box(x - 0.05, 0.45, 0.1, 0.1, z, 4, fruit)),
      box(0.44, 0.44, 0.12, 0.12, 40 + 0.25 * 90, 4, fruit),
      box(0.75, 0.47, 0.05, 0.06, 40 + 18, 4, fruit), box(0.47, 0.75, 0.06, 0.05, 40 + 10, 4, fruit),
    ]);
  }),
  obj('orchard', 'vine-trellis', 'Vine trellis', 3, 1, [
    // three posts with leafy vines trained between them in clumps, and bunches of grapes hanging below
    ...[0.1, 1.46, 2.82].map((x) => box(x, 0.46, 0.08, 0.08, 0, 30, 0x6a5038)),
    ...[[0.18, 1.46], [1.54, 2.82]].flatMap(([a, b]) => [
      box(a!, 0.49, b! - a!, 0.02, 26, 1, 0x8a8a8a), // the top wire
      ...[0, 1, 2, 3].flatMap((k) => {
        const x = a! + 0.02 + k * 0.32, z = 12 + (k % 2) * 2;
        return [
          box(x, 0.36, 0.26, 0.28, z, 14 - (k % 2) * 2, k % 2 ? 0x5f9a3c : 0x4f8a34),
          box(x + 0.03, 0.38, 0.2, 0.24, 26, 3, 0x6aa844),
          box(x + 0.08, k % 2 ? 0.64 : 0.26, 0.1, 0.1, z - 8, 8, 0x5a2a5a), // a bunch of grapes
        ];
      }),
    ]),
  ]),


  // Crops (#41b): crop plants placed one tile at a time, on a field or anywhere. Parts only touch.
  obj('crops', 'corn-stalks', 'Corn stalks', 1, 1, [
    ...[[0.25, 0.25], [0.65, 0.25], [0.25, 0.65], [0.65, 0.65]].flatMap(([x, y], i) => [
      box(x!, y!, 0.05, 0.05, 0, 30 - (i % 2) * 3, 0x5a8a36), // the stalk
      box(x! + 0.05, y!, 0.1, 0.05, 12 + i, 1.5, 0x6a9a3c), box(x! - 0.1, y!, 0.1, 0.05, 20 - i, 1.5, 0x6a9a3c), // leaves
      box(x!, y! + 0.05, 0.05, 0.04, 13, 6, 0xe8c84a), // a cob
      box(x!, y!, 0.05, 0.05, 30 - (i % 2) * 3, 4, 0xc8a86a), // the tassel
    ]),
  ]),
  obj('crops', 'wheat-sheaves', 'Wheat sheaves', 1, 1, [
    // three tied bundles standing up: stalks, a twine tie, then the ears fanning out and a tuft on top
    ...[[0.14, 0.2], [0.56, 0.16], [0.34, 0.58]].flatMap(([x, y], i) => [
      cyl(x!, y!, 0.2, 0.2, 0, 9 + i, 0xc9a43e), cyl(x!, y!, 0.2, 0.2, 9 + i, 2, 0x8a6a3a),
      cyl(x! - 0.04, y! - 0.04, 0.28, 0.28, 11 + i, 7, 0xdcbc58), cone(x! - 0.02, y! - 0.02, 0.24, 0.24, 18 + i, 5, 0xe8cc6a),
    ]),
  ]),
  obj('crops', 'cabbages', 'Cabbages', 1, 1, [
    ...[[0.12, 0.14], [0.56, 0.12], [0.14, 0.58], [0.58, 0.6]].flatMap(([x, y]) => [
      box(x!, y!, 0.28, 0.28, 0, 5, 0x5f9a46), box(x! + 0.07, y! + 0.07, 0.14, 0.14, 5, 4, 0xb5d98a),
    ]),
  ]),
  obj('crops', 'pumpkin-patch', 'Pumpkin patch', 1, 1, [
    box(0.1, 0.1, 0.34, 0.3, 0, 9, 0xe07a24), box(0.25, 0.22, 0.04, 0.05, 9, 3, 0x5a6a2a),
    box(0.58, 0.18, 0.26, 0.24, 0, 7, 0xe88a2c), box(0.69, 0.27, 0.04, 0.05, 7, 3, 0x5a6a2a),
    box(0.3, 0.6, 0.22, 0.2, 0, 6, 0xd06a1c), box(0.39, 0.68, 0.04, 0.04, 6, 2, 0x5a6a2a),
    box(0.62, 0.56, 0.26, 0.26, 0, 1.5, 0x4a7d3a), box(0.1, 0.5, 0.18, 0.3, 0, 1.5, 0x5a8f44), // leaves
    box(0.46, 0.2, 0.12, 0.04, 0, 1, 0x4a7d3a), box(0.56, 0.42, 0.04, 0.14, 0, 1, 0x4a7d3a), // the vine
  ]),
  obj('crops', 'tomato-plants', 'Tomato plants', 1, 1, [
    ...[[0.3, 0.5], [0.7, 0.48]].flatMap(([cx, cy]) => [
      box(cx! - 0.02, cy! - 0.02, 0.04, 0.04, 0, 26, 0x8a6a4a), // the stake
      box(cx! - 0.14, cy! - 0.1, 0.12, 0.2, 4, 14, 0x4a7d3a), box(cx! + 0.02, cy! - 0.1, 0.12, 0.2, 6, 14, 0x5a8f44),
      box(cx! - 0.17, cy! - 0.03, 0.03, 0.05, 8, 3, 0xd8322a), box(cx! + 0.14, cy!, 0.03, 0.05, 12, 3, 0xd8322a),
      box(cx! - 0.17, cy! + 0.04, 0.03, 0.04, 13, 3, 0xe85a2a), // one still ripening
    ]),
  ]),
  obj('crops', 'strawberry-bed', 'Strawberry bed', 1, 1, [
    box(0.1, 0.15, 0.8, 0.05, 0, 4, 0x8a6a4a), box(0.1, 0.8, 0.8, 0.05, 0, 4, 0x8a6a4a),
    box(0.1, 0.2, 0.05, 0.6, 0, 4, 0x7a5a3c), box(0.85, 0.2, 0.05, 0.6, 0, 4, 0x7a5a3c), // the wooden frame
    box(0.15, 0.2, 0.7, 0.6, 0, 3, 0x4e3a28), // soil
    ...[0.2, 0.43, 0.66].flatMap((x, i) => [0.24, 0.52].flatMap((y, j) => [
      box(x, y, 0.14, 0.2, 3, 3, (i + j) % 2 ? 0x4a8a3a : 0x5a9a44),
      box(x + 0.02 + 0.06 * ((i + j) % 2), y + 0.05, 0.04, 0.04, 6, 1.5, 0xe02a3a), // a berry
    ])),
  ]),
  obj('crops', 'berry-bush', 'Berry bush', 1, 1, [
    cyl(0.2, 0.2, 0.6, 0.6, 0, 14, 0x3e6e34), cyl(0.3, 0.3, 0.4, 0.4, 14, 5, 0x4a7d3a),
    box(0.16, 0.45, 0.04, 0.05, 6, 2, 0x3a4a9a), box(0.5, 0.16, 0.05, 0.04, 9, 2, 0x4a5aaa), // blueberries
    box(0.8, 0.4, 0.04, 0.05, 4, 2, 0x3a4a9a), box(0.42, 0.8, 0.05, 0.04, 10, 2, 0x4a5aaa),
    box(0.44, 0.44, 0.04, 0.04, 19, 1.5, 0x3a4a9a),
  ]),
  obj('crops', 'rice-seedlings', 'Rice seedlings', 1, 1, [
    ...[0.15, 0.45, 0.75].flatMap((x, i) => [0.15, 0.45, 0.75].flatMap((y, j) => [
      box(x, y, 0.08, 0.08, 0, 7 + ((i + j) % 2) * 2, 0x6aa63e), box(x + 0.02, y + 0.02, 0.04, 0.04, 7 + ((i + j) % 2) * 2, 2, 0x9ccc6a),
    ])),
  ]),


  // Beach (#38): things for a day by the sea; sand, wet sand and the shore's plants are in the Coastal tabs
  obj('beach', 'beach-umbrella', 'Beach umbrella', 1, 1, [
    box(0.48, 0.48, 0.04, 0.04, 0, 30, 0xe8e4dc), // pole
    cyl(0.1, 0.1, 0.8, 0.8, 30, 2, 0xf4f1ea), cone(0.1, 0.1, 0.8, 0.8, 32, 8, 0xe0523a), // canopy
  ]),
  obj('beach', 'sun-lounger', 'Sun lounger', 1, 2, [
    ...[[0.27, 0.2], [0.68, 0.2], [0.27, 1.55], [0.68, 1.55]].map(([x, y]) => box(x!, y!, 0.05, 0.05, 0, 5, 0xe8e4dc)),
    box(0.25, 0.15, 0.5, 1.5, 5, 2, 0x2e8bc0), // the bed
    // the backrest, raised: slats stepping up toward its head, so it reads as one tilted board
    ...[0, 1, 2, 3, 4].map((i) => box(0.25, 0.15 + i * 0.07, 0.5, 0.07, 7 + (4 - i) * 2, 2, 0x2e8bc0)),
  ]),
  obj('beach', 'beach-towel', 'Beach towel', 1, 2, [
    ...[0, 1, 2, 3, 4].map((i) => box(0.2, 0.15 + i * 0.34, 0.6, 0.34, 0, 0.6, i % 2 ? 0xf4f1ea : 0xe8733a)),
  ]),
  obj('beach', 'sandcastle', 'Sandcastle', 1, 1, [
    box(0.2, 0.2, 0.6, 0.6, 0, 6, 0xd8c08a),
    ...[[0.2, 0.2], [0.62, 0.2], [0.2, 0.62], [0.62, 0.62]].map(([x, y]) => cyl(x!, y!, 0.18, 0.18, 6, 8, 0xe0ca94)), // towers
    box(0.38, 0.38, 0.24, 0.24, 6, 12, 0xd4bc84), // the keep
    box(0.49, 0.49, 0.02, 0.02, 18, 7, 0x8a6a4a), box(0.51, 0.49, 0.1, 0.02, 21, 4, 0xd8322a), // a flag
  ]),
  obj('beach', 'lifeguard-tower', 'Lifeguard tower', 1, 1, [
    ...[[0.2, 0.2], [0.74, 0.2], [0.2, 0.74], [0.74, 0.74]].map(([x, y]) => box(x!, y!, 0.06, 0.06, 0, 28, 0xf4f1ea)),
    box(0.15, 0.15, 0.7, 0.7, 28, 2, 0xd8322a), // the platform
    box(0.3, 0.35, 0.4, 0.35, 30, 3, 0xf4f1ea), box(0.3, 0.25, 0.4, 0.1, 30, 12, 0xf4f1ea), // the chair
    box(0.48, 0.72, 0.04, 0.04, 30, 16, 0xe8e4dc), box(0.2, 0.45, 0.6, 0.5, 46, 2, 0xd8322a), // a shade over it
    box(0.86, 0.38, 0.04, 0.04, 0, 28, 0xf4f1ea), box(0.86, 0.58, 0.04, 0.04, 0, 28, 0xf4f1ea), // the ladder
    ...[6, 12, 18, 24].map((z) => box(0.86, 0.42, 0.04, 0.16, z, 1, 0xf4f1ea)),
  ]),
  obj('beach', 'volleyball-net', 'Volleyball net', 2, 4, [
    box(0.95, 0.05, 0.1, 0.1, 0, 22, 0xe8e4dc), box(0.95, 3.85, 0.1, 0.1, 0, 22, 0xe8e4dc), // posts
    box(0.98, 0.15, 0.04, 3.7, 13, 7, 0x4a5058), box(0.98, 0.15, 0.04, 3.7, 20, 1.2, 0xf4f4f0), // the net and its tape
  ]),
  obj('beach', 'surfboard', 'Surfboard', 1, 1, [
    box(0.42, 0.46, 0.16, 0.08, 0, 10, 0x38a8d8), box(0.42, 0.46, 0.16, 0.08, 10, 2, 0xf4f1ea),
    box(0.42, 0.46, 0.16, 0.08, 12, 14, 0x38a8d8), box(0.45, 0.46, 0.1, 0.08, 26, 3, 0x38a8d8), // stuck upright in the sand
  ]),
  obj('beach', 'beach-ball', 'Beach ball', 1, 1, [
    cyl(0.43, 0.43, 0.14, 0.14, 0, 2, 0xf4f1ea), cyl(0.4, 0.4, 0.2, 0.2, 2, 3, 0xe0523a),
    cyl(0.4, 0.4, 0.2, 0.2, 5, 3, 0xf2c230), cyl(0.43, 0.43, 0.14, 0.14, 8, 2, 0x2f6fd8),
  ]),
  obj('beach', 'buoy', 'Buoy', 1, 1, [
    cyl(0.36, 0.36, 0.28, 0.28, 0, 8, 0xe0523a), cyl(0.38, 0.38, 0.24, 0.24, 8, 3, 0xf4f1ea), // floats on the sea
    cone(0.41, 0.41, 0.18, 0.18, 11, 9, 0xe0523a), box(0.48, 0.48, 0.04, 0.04, 20, 3, 0xf2c230),
  ]),

  // Boats (#38): they float on canals, streams and the sea, and sit on the ground on land
  obj('boats', 'swan-boat', 'Swan boat', 1, 2, [
    box(0.4, 0.15, 0.2, 0.1, 5, 5, 0xf4f1ea), // tail
    box(0.22, 0.25, 0.56, 1.4, 0, 7, 0xf4f1ea), // hull
    box(0.16, 0.6, 0.06, 0.7, 4, 6, 0xe8e4dc), box(0.78, 0.6, 0.06, 0.7, 4, 6, 0xe8e4dc), // wings
    box(0.3, 0.5, 0.4, 0.6, 7, 2, 0x2f6fd8), // the seat
    box(0.44, 1.62, 0.12, 0.12, 7, 14, 0xf4f1ea), box(0.44, 1.74, 0.12, 0.16, 21, 6, 0xf4f1ea), // neck, head
    box(0.46, 1.9, 0.08, 0.06, 22, 2, 0xf08a24), // beak
  ]),
  obj('boats', 'pedal-boat', 'Pedal boat', 1, 2, [
    box(0.2, 0.2, 0.18, 1.6, 0, 4, 0xf2c230), box(0.62, 0.2, 0.18, 1.6, 0, 4, 0xf2c230), // pontoons
    box(0.2, 0.3, 0.6, 1.3, 4, 2, 0xf4f1ea), // deck
    box(0.28, 0.8, 0.44, 0.25, 6, 3, 0x2f6fd8), box(0.28, 0.7, 0.44, 0.1, 6, 8, 0x2f6fd8), // seat
  ]),
  obj('boats', 'banana-boat', 'Banana boat', 1, 3, [
    box(0.36, 0.2, 0.28, 2.5, 0, 6, 0xf2c230), box(0.4, 2.7, 0.2, 0.15, 1, 5, 0xf2c230), box(0.42, 2.85, 0.1, 0.1, 3, 6, 0xf2c230), // the tube and its nose
    box(0.2, 0.6, 0.16, 1.6, 0, 4, 0xe8b820), box(0.64, 0.6, 0.16, 1.6, 0, 4, 0xe8b820), // side tubes
    ...[0.5, 1.0, 1.5, 2.0].map((y) => box(0.38, y, 0.24, 0.12, 6, 1.5, 0x2f6fd8)), // seats
  ]),
  obj('boats', 'kayak', 'Kayak', 1, 2, [
    box(0.44, 0.05, 0.12, 0.1, 0, 3, 0xd8322a), box(0.4, 0.15, 0.2, 0.25, 0, 3.5, 0xd8322a),
    box(0.36, 0.4, 0.28, 1.2, 0, 4, 0xd8322a), box(0.4, 1.6, 0.2, 0.25, 0, 3.5, 0xd8322a), box(0.44, 1.85, 0.12, 0.1, 0, 3, 0xd8322a),
    box(0.41, 0.85, 0.18, 0.3, 4, 1, 0x2a2a30), // cockpit
    box(0.12, 1.0, 0.76, 0.03, 5, 0.8, 0x4a4a50), box(0.04, 0.96, 0.08, 0.11, 5, 0.8, 0xf2c230), box(0.88, 0.96, 0.08, 0.11, 5, 0.8, 0xf2c230), // paddle
  ]),
  obj('boats', 'canoe', 'Canoe', 1, 3, [
    box(0.36, 0.15, 0.28, 0.25, 0, 6, 0x3e7a4a), box(0.36, 2.6, 0.28, 0.25, 0, 6, 0x3e7a4a), // ends
    box(0.32, 0.4, 0.05, 2.2, 0, 6, 0x3e7a4a), box(0.63, 0.4, 0.05, 2.2, 0, 6, 0x3e7a4a), box(0.37, 0.4, 0.26, 2.2, 0, 2, 0x8a6a4a), // sides, floor
    box(0.37, 1.0, 0.26, 0.08, 3, 1, 0xb89060), box(0.37, 2.0, 0.26, 0.08, 3, 1, 0xb89060), // seats
  ]),
  obj('boats', 'sailboat', 'Sailboat', 1, 2, [
    box(0.25, 0.2, 0.5, 1.6, 0, 6, 0xf4f1ea), // hull
    box(0.48, 0.9, 0.04, 0.04, 6, 50, 0x8a8478), // mast
    box(0.49, 0.94, 0.02, 0.62, 6, 2, 0x8a8478), // boom
    ...Array.from({ length: 12 }, (_, i) => box(0.49, 0.94, 0.02, 0.62 - i * 0.05, 8 + i * 3.5, 3.5, 0xf8f6f0)), // the sail
  ]),
  obj('boats', 'jet-ski', 'Jet ski', 1, 2, [
    box(0.32, 0.25, 0.36, 1.3, 0, 6, 0x2f6fd8), box(0.36, 1.55, 0.28, 0.2, 0, 4, 0xf4f1ea), // hull, nose
    box(0.38, 0.4, 0.24, 0.55, 6, 3, 0x2a2a30), // seat
    box(0.42, 0.95, 0.16, 0.15, 6, 7, 0xf4f1ea), box(0.3, 1.0, 0.4, 0.04, 13, 1.5, 0x2a2a30), // handlebars
  ]),
  obj('boats', 'paddle-board', 'Paddle board', 1, 2, [
    box(0.36, 0.1, 0.28, 0.85, 0, 1.5, 0x38c0b8), box(0.36, 0.95, 0.28, 0.1, 0, 1.5, 0xf4f1ea), box(0.36, 1.05, 0.28, 0.85, 0, 1.5, 0x38c0b8),
    box(0.48, 0.4, 0.04, 1.0, 1.5, 0.6, 0x2a2a30), box(0.45, 1.4, 0.1, 0.18, 1.5, 0.6, 0x2a2a30), // paddle lying on it
  ]),

  // Breakwater (#38): stone and concrete to break the waves; in the sea they stand up to their middles
  obj('breakwater', 'tetrapods', 'Tetrapods', 1, 1, [
    // three concrete tetrapods: a squat body with four stubby legs, one of them pointing up
    ...([[0.28, 0.3], [0.7, 0.34], [0.5, 0.72]] as const).flatMap(([cx, cy]) => [
      box(cx - 0.07, cy - 0.07, 0.14, 0.14, 0, 9, 0xb8b4aa), box(cx - 0.045, cy - 0.045, 0.09, 0.09, 9, 7, 0xc8c4ba),
      box(cx - 0.17, cy - 0.04, 0.1, 0.08, 0, 5, 0xa8a49a), box(cx + 0.07, cy - 0.04, 0.1, 0.08, 0, 5, 0xa8a49a),
      box(cx - 0.04, cy + 0.07, 0.08, 0.1, 0, 5, 0xa8a49a),
    ]),
  ]),
  obj('breakwater', 'armour-rocks', 'Armour rocks', 1, 1, [
    ...dome(0.28, 0.3, 0.2, 0, 22, 0x6e6a64, 0x8a867e), ...dome(0.7, 0.66, 0.22, 0, 26, 0x66625c, 0x847f78), ...dome(0.72, 0.22, 0.14, 0, 16, 0x76726a, 0x908b82),
  ]),
  obj('breakwater', 'groyne', 'Wooden groyne', 1, 1, [
    // a row of timber posts and planks across the tile, so groynes side by side join into one long line
    box(0, 0.46, 0.2, 0.08, 0, 22, 0x7a6248), box(0.2, 0.44, 0.1, 0.12, 0, 30, 0x5e4a36), box(0.3, 0.46, 0.4, 0.08, 0, 22, 0x7a6248),
    box(0.7, 0.44, 0.1, 0.12, 0, 30, 0x5e4a36), box(0.8, 0.46, 0.2, 0.08, 0, 22, 0x7a6248),
  ]),
  obj('breakwater', 'seawall', 'Seawall', 1, 1, [
    box(0, 0.25, 1, 0.5, 0, 26, 0xa8a49a), box(0, 0.2, 1, 0.6, 26, 3, 0xc0bcb2), // joins along its length like the groyne
  ]),

  // Animals (#41): farm animals to place one by one, each facing +x. A body is cut into pieces where
  // its colors change (a cow's patches), so no two parts overlap and every facing sorts cleanly.
  hen('chicken', 'Chicken', 0xa8643a, 0x6a3a22),
  hen('white-chicken', 'White chicken', 0xf4f1ea, 0xe2ddd0),
  hen('black-chicken', 'Black chicken', 0x2a2a30, 0x18181c),
  duck('duck', 'Duck', 0xf8fafc, 0xe5e7eb, 0x166534),
  duck('white-duck', 'White duck', 0xf8f6f0, 0xece8de, 0xf8f6f0),
  duck('yellow-duck', 'Yellow duck', 0xf4d03f, 0xe2b92e, 0xf4d03f),
  obj('animals', 'pig', 'Pig', 1, 1, [
    ...[[0.24, 0.32], [0.24, 0.6], [0.64, 0.32], [0.64, 0.6]].map(([x, y]) => box(x!, y!, 0.08, 0.08, 0, 4, 0xd88a96)),
    box(0.2, 0.3, 0.56, 0.4, 4, 11, 0xf2a7b0), // body
    box(0.16, 0.48, 0.04, 0.04, 11, 3, 0xe0889a), // curly tail
    box(0.76, 0.35, 0.14, 0.3, 5, 9, 0xf2a7b0), // head
    box(0.9, 0.42, 0.05, 0.16, 6, 4, 0xe0889a), // snout
    box(0.78, 0.37, 0.07, 0.08, 14, 2.5, 0xe0889a), box(0.78, 0.55, 0.07, 0.08, 14, 2.5, 0xe0889a), // ears
  ]),
  obj('animals', 'sheep', 'Sheep', 1, 1, [
    ...[[0.27, 0.33], [0.27, 0.6], [0.64, 0.33], [0.64, 0.6]].map(([x, y]) => box(x!, y!, 0.07, 0.07, 0, 6, 0x2f2a28)),
    box(0.2, 0.28, 0.58, 0.44, 6, 13, 0xf1ede2), // fleece
    box(0.78, 0.39, 0.13, 0.22, 10, 9, 0x2f2a28), // head
    box(0.78, 0.4, 0.09, 0.2, 19, 2, 0xf1ede2), // a tuft of wool on top
    box(0.8, 0.33, 0.06, 0.06, 16, 2, 0x2f2a28), box(0.8, 0.61, 0.06, 0.06, 16, 2, 0x2f2a28), // ears
  ]),
  obj('animals', 'goat', 'Goat', 1, 1, [
    ...[[0.25, 0.36], [0.25, 0.58], [0.66, 0.36], [0.66, 0.58]].map(([x, y]) => box(x!, y!, 0.06, 0.06, 0, 9, 0x4a3a2c)),
    box(0.22, 0.34, 0.2, 0.32, 9, 9, 0xe8e2d6), box(0.42, 0.34, 0.32, 0.32, 9, 9, 0x9a6e48), // body, pale at the back
    box(0.18, 0.47, 0.04, 0.06, 15, 4, 0xe8e2d6), // tail
    box(0.74, 0.42, 0.08, 0.16, 14, 7, 0x9a6e48), // neck
    box(0.8, 0.4, 0.15, 0.2, 21, 6, 0x9a6e48), // head
    box(0.9, 0.46, 0.05, 0.08, 17, 4, 0xe8e2d6), // beard
    box(0.82, 0.42, 0.04, 0.04, 27, 4, 0x8a8478), box(0.82, 0.54, 0.04, 0.04, 27, 4, 0x8a8478), // horns
    box(0.83, 0.34, 0.05, 0.06, 24, 2, 0x7a5638), box(0.83, 0.6, 0.05, 0.06, 24, 2, 0x7a5638), // ears
  ]),
  cow('cow', 'Cow', cowBody(), { head: 0xf4f2ee, muzzle: 0xf0a8b4, ears: 0x26262a, legs: 0x3a3a3a, tail: 0x26262a }),
  cow('brown-cow', 'Brown cow', [box(0.18, 0.32, 0.54, 0.36, 9, 11, 0xb07a4a)], { head: 0xa06c40, muzzle: 0xe8dcc8, ears: 0x8a5a34, legs: 0x6a4a30, tail: 0x4a3222 }),
  cow('white-faced-cow', 'White-faced cow', [box(0.18, 0.32, 0.54, 0.36, 9, 11, 0x8a3a22)], { head: 0xf4f2ee, muzzle: 0xf0c8c0, ears: 0x8a3a22, legs: 0x6a2a18, tail: 0xf4f2ee }),
  obj('woodland', 'woodland-oak', 'Oak', 2, 2, [
    cyl(0.84, 0.84, 0.32, 0.32, 0, 30, 0x5a4632), // a thick, short trunk
    cyl(0.92, 0.92, 0.16, 0.16, 30, 36, 0x5a4632), // its leader, up to the top clump
    // four gnarled limbs spreading wide and low, each bending once on its way to its own clump
    ...([[0, 50], [90, 44], [180, 54], [270, 47]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const side = i % 2 ? 0.07 : -0.07;
      const bx = 1 + c * 0.36 - sn * side, by = 1 + sn * 0.36 + c * side, bz = 30 + (cz - 30) * 0.4; // the bend
      const cx = 1 + c * 0.66, cy = 1 + sn * 0.66;
      return [
        ...limbTo(1 + c * 0.18, 1 + sn * 0.18, 26, bx, by, bz, 3, 0x5a4632, 0.1),
        ...limbTo(bx, by, bz, cx, cy, cz, 3, 0x5a4632, 0.07),
        ...crown(cx, cy, 0.33, cz, 0x2f5a24, i % 2 ? 0x3d6b2a : 0x386628, 0x4f7d34),
      ];
    }),
    ...crown(1, 1, 0.33, 66, 0x2f5a24, 0x3d6b2a, 0x5a8a3a),
  ]),
  obj('woodland', 'beech', 'Beech', 2, 2, [
    // a tall, smooth grey trunk with limbs reaching up to a high dome of fresh green clumps
    ...Array.from({ length: 6 }, (_, k) => cyl(0.9, 0.9, 0.2, 0.2, k * 10, 10, k % 2 ? 0x9a9a90 : 0x8a8a82)),
    cyl(0.93, 0.93, 0.14, 0.14, 60, 26, 0x9a9a90),
    ...([[0, 68], [90, 62], [180, 72], [270, 65]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const cx = 1 + c * 0.66, cy = 1 + sn * 0.66;
      return [
        ...limbTo(1 + c * 0.14, 1 + sn * 0.14, 54, cx, cy, cz, 4, 0x8a8a82, 0.07),
        ...crown(cx, cy, 0.33, cz, 0x4f7d2a, i % 2 ? 0x5f8f34 : 0x5a8a30, 0x76a843),
      ];
    }),
    ...crown(1, 1, 0.33, 86, 0x4f7d2a, 0x5f8f34, 0x7fb24a),
  ]),
  obj('woodland', 'chestnut-tree', 'Chestnut tree', 1, 1, [
    cyl(0.43, 0.43, 0.14, 0.14, 0, 32, 0x4a3426), // a dark furrowed trunk
    // two limbs to side clumps and a leader to the top, with spiky green chestnut cases on the clumps
    ...[0, 180].flatMap((deg, i) => {
      const c = deg ? -1 : 1, cx = 0.5 + c * 0.27, cz = i ? 40 : 34;
      return [
        ...limbTo(0.5 + c * 0.08, 0.5, 26, cx, 0.5, cz, 2, 0x4a3426, 0.05),
        ...crown(cx, 0.5, 0.22, cz, 0x2a5a24, 0x386a2a, 0x4a7a32),
        box(cx - 0.05, 0.46, 0.09, 0.08, cz + 0.22 * 90, 4, 0x9ab04a),
      ];
    }),
    cyl(0.46, 0.46, 0.08, 0.08, 32, 44, 0x4a3426),
    ...crown(0.5, 0.5, 0.25, 76, 0x2a5a24, 0x386a2a, 0x527f36),
    box(0.45, 0.44, 0.1, 0.1, 76 + 0.25 * 90, 4, 0x9ab04a),
  ]),
  obj('woodland', 'hazel', 'Hazel', 1, 1, [
    // many thin stems fanning out from one clump at the base, each ending in a small tuft of leaves
    ...[18, 90, 162, 234, 306].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180, cx = 0.5 + Math.cos(a) * 0.29, cy = 0.5 + Math.sin(a) * 0.29, cz = 24 + (i * 7) % 12;
      return [
        ...limbTo(0.5 + Math.cos(a) * 0.05, 0.5 + Math.sin(a) * 0.05, 0, cx, cy, cz, 4, 0x7a6248, 0.035),
        ...crown(cx, cy, 0.14, cz, 0x3f6a2a, 0x4f7d34, 0x62903c),
      ];
    }),
  ]),
  obj('woodland', 'holly', 'Holly', 1, 1, [
    // a dense dark cone of glossy leaves in tiers, red berries sitting on each tier's edge
    cyl(0.45, 0.45, 0.1, 0.1, 0, 6, 0x5a4632),
    cyl(0.12, 0.12, 0.76, 0.76, 6, 14, 0x1f4a2a),
    cyl(0.2, 0.2, 0.6, 0.6, 20, 14, 0x24563a),
    cyl(0.28, 0.28, 0.44, 0.44, 34, 12, 0x1f4a2a),
    cone(0.34, 0.34, 0.32, 0.32, 46, 12, 0x24563a),
    ...([[0.13, 0.46, 20], [0.74, 0.3, 20], [0.48, 0.81, 20], [0.21, 0.3, 34], [0.73, 0.62, 34], [0.29, 0.6, 46]] as const).map(([x, y, z]) =>
      box(x, y, 0.06, 0.06, z, 3, 0xd62828)),
  ]),
  obj('woodland', 'toadstools', 'Toadstools', 1, 1, [
    // a little group of red toadstools with white spots, each its own height
    ...([[0.28, 0.3, 0.22, 14], [0.66, 0.4, 0.17, 10], [0.4, 0.7, 0.13, 7], [0.74, 0.76, 0.1, 5]] as const).flatMap(([x, y, r, h]) => [
      cyl(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.5, 0, h, 0xf2ece0), // stem
      cyl(x - r, y - r, r * 2, r * 2, h, 3, 0xd6302a), // cap
      cyl(x - r * 0.6, y - r * 0.6, r * 1.2, r * 1.2, h + 3, 2, 0xc8261f),
      box(x - r * 0.5, y - r * 0.1, r * 0.25, r * 0.25, h + 5, 1, 0xffffff), // white spots
      box(x + r * 0.15, y - r * 0.45, r * 0.22, r * 0.22, h + 5, 1, 0xffffff),
      box(x, y + r * 0.25, r * 0.2, r * 0.2, h + 5, 1, 0xffffff),
    ]),
  ]),
  obj('woodland', 'mossy-stump', 'Mossy stump', 1, 1, [
    // an old cut stump with rings on top, moss creeping over one side, roots spreading into the ground
    ...([[0, 0.44], [90, 0.4], [180, 0.46]] as const).flatMap(([deg, r]) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      return limbTo(0.5 + c * r, 0.5 + sn * r, 0, 0.5 + c * 0.25, 0.5 + sn * 0.25, 6, 3, 0x6b4e38, 0.08);
    }),
    cyl(0.26, 0.26, 0.48, 0.48, 0, 14, 0x6b4e38),
    cyl(0.29, 0.29, 0.42, 0.42, 14, 1, 0xc89a64), // the cut top and its rings
    cyl(0.37, 0.37, 0.26, 0.26, 15, 0.5, 0x9a7244),
    cyl(0.45, 0.45, 0.1, 0.1, 15.5, 0.5, 0x8a6236),
    box(0.26, 0.5, 0.2, 0.24, 14, 2, 0x4f7a32), // moss over the edge
  ]),
  obj('woodland', 'bramble', 'Bramble', 1, 1, [
    // a thick leafy mound with short thorny canes arching out over its edge, blackberries along them
    cyl(0.12, 0.12, 0.76, 0.76, 0, 9, 0x2f5a26),
    cyl(0.22, 0.22, 0.56, 0.56, 9, 5, 0x3f6a2e),
    ...[0, 90, 180, 270].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const x = 0.5 + c * 0.3, y = 0.5 + sn * 0.3, z = 9 + (i % 2) * 2;
      return [
        ...frond(x, y, z, deg, 0.05, 1, 3, 2, 4, 0x7a4a3a, 0.035),
        box(x + c * 0.02 - 0.02, y + sn * 0.02 - 0.02, 0.04, 0.04, z + 3, 3, 0x2a1a3a), // a blackberry
      ];
    }),
    ...([[0.36, 0.42], [0.58, 0.6], [0.6, 0.36]] as const).map(([x, y]) => box(x, y, 0.05, 0.05, 14, 3, 0x2a1a3a)),
  ]),
  obj('woodland', 'woodland-fern', 'Woodland fern', 1, 1, [
    // tall upright fronds in a shuttlecock, opening out only at their tips
    ...[0, 60, 120, 180, 240, 300].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.1, 0.5 + Math.sin(a) * 0.1, 2 * (i % 2), deg, 0.06, 3, 7, 1, 4, i % 2 ? 0x5a9a3a : 0x6aaa44, 0.09);
    }),
    cyl(0.45, 0.45, 0.1, 0.1, 0, 6, 0x6a5a3a),
  ]),

  // Biome plants (#43): Desert
  obj('desert', 'saguaro', 'Saguaro cactus', 1, 1, [
    cyl(0.4, 0.4, 0.2, 0.2, 0, 66, 0x4d7c3a), // main column
    cyl(0.43, 0.43, 0.14, 0.14, 66, 5, 0x5b8c45), // rounded top
    box(0.47, 0.4, 0.04, 0.2, 2, 60, 0x6a9a52), // a rib catching the light
    box(0.18, 0.45, 0.24, 0.1, 22, 9, 0x4d7c3a), // left arm: out, then up
    cyl(0.15, 0.44, 0.12, 0.12, 22, 26, 0x4d7c3a),
    cyl(0.165, 0.455, 0.09, 0.09, 48, 3, 0x5b8c45),
    box(0.58, 0.45, 0.22, 0.1, 34, 8, 0x4d7c3a), // right arm, higher and shorter
    cyl(0.74, 0.44, 0.11, 0.11, 34, 20, 0x4d7c3a),
    cyl(0.755, 0.455, 0.08, 0.08, 54, 3, 0x5b8c45),
  ]),
  obj('desert', 'barrel-cactus', 'Barrel cactus', 1, 1, [
    ...crown(0.5, 0.5, 0.22, 0, 0x3f7a35, 0x4f8c40, 0x66a34e),
    ...[[0.42, 0.44], [0.52, 0.4], [0.47, 0.52]].map(([x = 0, y = 0]) => box(x, y, 0.07, 0.07, 19, 4, 0xfacc15)), // flowers on top
  ]),
  obj('desert', 'prickly-pear', 'Prickly pear', 1, 1, [
    // flat pads standing on edge, each sitting on the one below
    cyl(0.3, 0.45, 0.3, 0.1, 0, 18, 0x5e8c3f),
    cyl(0.26, 0.46, 0.24, 0.08, 18, 14, 0x6a9a48),
    cyl(0.5, 0.46, 0.18, 0.08, 18, 12, 0x5e8c3f),
    cyl(0.62, 0.2, 0.08, 0.24, 0, 16, 0x6a9a48), // a second clump turned the other way
    cyl(0.63, 0.22, 0.06, 0.2, 16, 12, 0x5e8c3f),
    ...([[0.32, 0.47, 32], [0.42, 0.47, 32], [0.56, 0.47, 30], [0.63, 0.29, 28]] as const).map(([x, y, z]) => cyl(x, y, 0.05, 0.05, z, 4, 0xc0266d)), // fruit
  ]),
  obj('desert', 'agave', 'Agave', 1, 1, [
    // spiky leaves in a ring around the heart, none touching another
    ...([[0.18, 0.42], [0.64, 0.42], [0.42, 0.18], [0.42, 0.64], [0.2, 0.2], [0.64, 0.2], [0.2, 0.64], [0.64, 0.64]] as const).map(([x, y], i) =>
      pyr(x, y, 0.16, 0.16, 0, 16 + (i % 3) * 4, i % 2 ? 0x7aa39a : 0x6b958c)),
    cone(0.38, 0.38, 0.24, 0.24, 0, 22, 0x86b0a6), // the heart
  ]),
  obj('desert', 'joshua-tree', 'Joshua tree', 1, 1, [
    cyl(0.44, 0.44, 0.12, 0.12, 0, 38, 0x7a6a4f), // shaggy trunk
    // branches reach out from the trunk, then turn up
    box(0.3, 0.46, 0.14, 0.07, 30, 6, 0x7a6a4f),
    cyl(0.22, 0.44, 0.08, 0.08, 30, 18, 0x7a6a4f),
    box(0.56, 0.46, 0.15, 0.07, 36, 6, 0x7a6a4f),
    cyl(0.71, 0.44, 0.08, 0.08, 36, 14, 0x7a6a4f),
    box(0.46, 0.32, 0.07, 0.12, 32, 6, 0x7a6a4f),
    cyl(0.44, 0.24, 0.08, 0.08, 32, 22, 0x7a6a4f),
    // spiky leaf clusters at the tips and on the trunk top
    cone(0.15, 0.37, 0.22, 0.22, 48, 16, 0x5f7d3a),
    cone(0.64, 0.37, 0.22, 0.22, 50, 15, 0x6b8a42),
    cone(0.37, 0.17, 0.22, 0.22, 54, 16, 0x5f7d3a),
    cone(0.4, 0.4, 0.2, 0.2, 38, 16, 0x6b8a42),
  ]),
  obj('desert', 'dry-bush', 'Dry bush', 1, 1, [
    box(0.44, 0.44, 0.12, 0.12, 0, 4, 0x6f5b3a), // the woody base
    // a tangle of dry twigs fanning out and up from the base, the soil showing through
    ...[0, 33, 66, 98, 131, 164, 196, 229, 262, 295, 327].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return limb(0.5 + Math.cos(a) * 0.08, 0.5 + Math.sin(a) * 0.08, 2 + (i % 3) * 2, Math.cos(a) * 0.08, Math.sin(a) * 0.08, 4 + (i % 2), 4, i % 2 ? 0x9c8558 : 0x7f6942);
    }),
  ]),
  obj('desert', 'dead-tree', 'Dead tree', 1, 1, [
    cyl(0.45, 0.45, 0.1, 0.1, 0, 44, 0x8b8378), // bleached trunk, as tall as a living tree's
    ...bareCrown([[-60, 0.04, 44], [195, 0.095, 28], [15, 0.095, 34], [105, 0.09, 24], [255, 0.09, 38], [-25, 0.09, 40], [150, 0.095, 32], [65, 0.085, 30]], 0x8b8378), // limbs all round, each forking into twigs
  ]),
  obj('desert', 'boulder', 'Boulder', 1, 1, [
    pyr(0.05, 0.12, 0.9, 0.8, 0, 26, 0xb07a5a),
    pyr(0.3, 0.06, 0.6, 0.55, 0, 34, 0xc08a68),
    pyr(0.55, 0.5, 0.4, 0.4, 0, 14, 0x9a6a4e),
  ]),

  // Biome plants (#43): Savanna
  obj('savanna', 'acacia', 'Acacia', 2, 2, [
    cyl(0.92, 0.92, 0.16, 0.16, 0, 40, 0x5b4632), // a short trunk that forks low
    cyl(0.95, 0.95, 0.1, 0.1, 40, 46, 0x5b4632), // its leader, up to the top pad
    // four limbs spreading wide in a V, each holding a flat pad of leaves at its own height; each limb
    // bends once on the way, so the branching reads under the crown
    ...([[45, 66], [135, 74], [225, 62], [315, 78]] as const).flatMap(([deg, pz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
      const bx = 1 + c * 0.34 + sn * 0.08 * (i % 2 ? 1 : -1), by = 1 + sn * 0.34 - c * 0.08 * (i % 2 ? 1 : -1); // the bend
      const px = 1 + c * 0.62, py = 1 + sn * 0.62;
      return [
        ...limbTo(1 + c * 0.1, 1 + sn * 0.1, 40, bx, by, 40 + (pz - 40) * 0.55, 3, 0x5b4632, 0.07),
        ...limbTo(bx, by, 40 + (pz - 40) * 0.55, px, py, pz, 3, 0x5b4632, 0.05),
        cyl(px - 0.4, py - 0.4, 0.8, 0.8, pz, 5, 0x3f5a22), // the pad: a dark underside and a lighter top
        cyl(px - 0.32, py - 0.32, 0.64, 0.64, pz + 5, 4, 0x5f7d34),
      ];
    }),
    cyl(0.68, 0.68, 0.64, 0.64, 86, 5, 0x4d6b2a), // the top pad on the leader
    cyl(0.75, 0.75, 0.5, 0.5, 91, 4, 0x6b8a3c),
  ]),
  obj('savanna', 'baobab', 'Baobab', 2, 2, [
    cyl(0.52, 0.52, 0.96, 0.96, 0, 40, 0x9a8476), // a fat bottle trunk, narrowing toward the top
    cyl(0.6, 0.6, 0.8, 0.8, 40, 16, 0xa48e80),
    cyl(0.7, 0.7, 0.6, 0.6, 56, 10, 0x9a8476),
    // stubby branches like roots in the air, each forking into two twigs with a small tuft of leaves
    ...[0, 60, 120, 180, 240, 300].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180, z0 = 66 + (i % 2) * 3;
      const x0 = 1 + Math.cos(a) * 0.18, y0 = 1 + Math.sin(a) * 0.18;
      const x1 = 1 + Math.cos(a) * 0.5, y1 = 1 + Math.sin(a) * 0.5, z1 = z0 + 15;
      const twig = (turn: number, lift: number): Part[] => {
        const b = a + (turn * Math.PI) / 180, tx = x1 + Math.cos(b) * 0.24, ty = y1 + Math.sin(b) * 0.24;
        return [
          ...limbTo(x1, y1, z1 + lift, tx, ty, z1 + lift + 8, 2, 0x8a7466, 0.05),
          cyl(tx - 0.09, ty - 0.09, 0.18, 0.18, z1 + lift + 8, 6, i % 2 ? 0x5f7d34 : 0x4d6b2a),
        ];
      };
      return [...limbTo(x0, y0, z0, x1, y1, z1, 3, 0x8a7466, 0.1), ...twig(32, 0), ...twig(-32, 4)];
    }),
  ]),
  obj('savanna', 'thorn-bush', 'Thorn bush', 1, 1, [
    // a low flat-topped thorny shrub on a tangle of grey twigs
    ...[20, 110, 200, 290].flatMap((deg) => {
      const a = (deg * Math.PI) / 180;
      return limb(0.5 + Math.cos(a) * 0.06, 0.5 + Math.sin(a) * 0.06, 0, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 4, 3, 0x6b5e4e, undefined, 0.05);
    }),
    cyl(0.06, 0.06, 0.88, 0.88, 12, 5, 0x55602e),
    cyl(0.16, 0.16, 0.68, 0.68, 17, 3, 0x6e7a3c),
  ]),
  obj('savanna', 'golden-grass', 'Golden grass', 1, 1, [
    // tall golden blades in a loose clump, seed heads a shade lighter on top
    ...([[0.18, 0.22, 18], [0.4, 0.15, 24], [0.62, 0.2, 20], [0.8, 0.34, 16], [0.25, 0.44, 22], [0.5, 0.4, 27], [0.72, 0.52, 21],
      [0.15, 0.68, 17], [0.38, 0.62, 23], [0.6, 0.72, 19], [0.82, 0.76, 15], [0.42, 0.84, 18]] as const).flatMap(([x, y, h], i) => [
      box(x, y, 0.05, 0.05, 0, h, i % 2 ? 0xc9a03a : 0xb88f2e),
      box(x - 0.005, y - 0.005, 0.06, 0.06, h, 4, 0xe6c766),
    ]),
  ]),
  obj('savanna', 'termite-mound', 'Termite mound', 1, 1, [
    // a tall clay spire, narrowing as it climbs and leaning a little
    cyl(0.18, 0.2, 0.64, 0.6, 0, 12, 0xb0683e),
    cyl(0.26, 0.27, 0.48, 0.46, 12, 14, 0xbd7448),
    cyl(0.32, 0.32, 0.36, 0.34, 26, 14, 0xb0683e),
    cyl(0.36, 0.35, 0.26, 0.25, 40, 10, 0xbd7448),
    cone(0.38, 0.37, 0.2, 0.2, 50, 12, 0xb0683e),
  ]),
  obj('savanna', 'kopje-rock', 'Kopje rock', 2, 2, [
    // smooth granite domes worn round by the weather, with a boulder balanced on the biggest
    ...dome(0.6, 0.6, 0.5, 0, 34, 0x8f8478, 0xb3a798),
    ...dome(1.5, 1.5, 0.4, 0, 22, 0x857a6f, 0xa89c8e),
    ...dome(1.47, 0.53, 0.34, 0, 18, 0x8f8478, 0xb3a798),
    ...dome(0.6, 0.6, 0.24, 34, 18, 0x998d80, 0xc2b7a9),
  ]),

  // Biome plants (#43): Tropical
  obj('tropical', 'banana-plant', 'Banana plant', 1, 1, [
    cyl(0.43, 0.43, 0.14, 0.14, 0, 46, 0x7a8a3a), // the green pseudo-stem
    box(0.58, 0.44, 0.09, 0.12, 28, 12, 0xc9cf4a), // a bunch of bananas under a leaf
    box(0.59, 0.47, 0.06, 0.06, 19, 9, 0x7a2a4a), // the purple bud hanging below it
    // four broad leaves rising and arching over
    ...[0, 90, 180, 270].flatMap((deg) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.09, 0.5 + Math.sin(a) * 0.09, 46, deg, 0.095, 2, 6, 2, 6, deg % 180 ? 0x3f9a3a : 0x4fae44, 0.18);
    }),
    cyl(0.47, 0.47, 0.06, 0.06, 58, 7, 0x5fbf4f), // a new leaf rolled up in the middle
  ]),
  obj('tropical', 'fern', 'Fern', 1, 1, [
    // arching fronds all round a curled fiddlehead
    ...[0, 60, 120, 180, 240, 300].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.11, 0.5 + Math.sin(a) * 0.11, 2 * (i % 2), deg, 0.07, 3, 3, 2, 3, i % 2 ? 0x3f8f3a : 0x4fa046, 0.1);
    }),
    cyl(0.46, 0.46, 0.08, 0.08, 0, 8, 0x5a9a3a),
  ]),
  obj('tropical', 'monstera', 'Monstera', 1, 1, [
    // big split leaves held up on stalks, one in each quarter of the tile at its own height
    ...([[0.29, 0.29, 12], [0.71, 0.29, 18], [0.29, 0.71, 15], [0.71, 0.71, 21]] as const).flatMap(([x, y, h], i) => {
      const n = 4, dx = (x - 0.5) / n, dy = (y - 0.5) / n, out = x < 0.5 ? -1 : 1;
      return [
        ...limb(0.5 + dx * 0.5, 0.5 + dy * 0.5, 0, dx * 0.875, dy * 0.875, h / n, n, 0x4f8a34, undefined, 0.04), // a stalk leaning out from the base
        // the leaf, split down the middle, its outer half drooping lower than the half by the stalk
        box(out < 0 ? x - 0.2 : x + 0.015, y - 0.19, 0.185, 0.38, h - 5, 3, i % 2 ? 0x1f6b3a : 0x267a44),
        box(out < 0 ? x - 0.015 : x - 0.17, y - 0.19, 0.155, 0.38, h, 3, i % 2 ? 0x2a8048 : 0x1f6b3a),
      ];
    }),
  ]),
  obj('tropical', 'bird-of-paradise', 'Bird of paradise', 1, 1, [
    // upright paddle leaves, and flowers like birds' heads in orange and blue
    ...([[0.2, 0.28, 36], [0.5, 0.16, 42], [0.8, 0.3, 34], [0.24, 0.72, 38], [0.76, 0.74, 40], [0.5, 0.84, 32]] as const).flatMap(([x, y, h], i) => [
      box(x - 0.02, y - 0.02, 0.04, 0.04, 0, h - 18, 0x4a7a5a),
      box(x - 0.1, y - 0.025, 0.2, 0.05, h - 18, 18, i % 2 ? 0x3f7a6a : 0x4a8a76), // a paddle leaf
    ]),
    // two flowers like birds' heads: a beak, an orange crest and a blue tongue
    ...([[0.38, 0.46, 34], [0.56, 0.54, 28]] as const).flatMap(([x, y, h]) => [
      box(x, y, 0.05, 0.05, 0, h, 0x4a7a5a),
      box(x - 0.04, y, 0.2, 0.05, h, 3, 0x6a4a5a),
      box(x, y, 0.12, 0.05, h + 3, 9, 0xff7a1a),
      box(x + 0.12, y, 0.04, 0.05, h + 3, 5, 0x2563eb),
    ]),
  ]),
  obj('tropical', 'jungle-tree', 'Jungle tree', 2, 2, [
    cyl(0.86, 0.86, 0.28, 0.28, 0, 80, 0x8a7a5a),
    cyl(0.92, 0.92, 0.16, 0.16, 80, 32, 0x8a7a5a), // its leader, up to the top clump // tall pale trunk, rising above the rest of the forest
    // buttress roots fanning from the base
    box(0.5, 0.96, 0.36, 0.08, 0, 16, 0x7a6a4c),
    box(1.14, 0.96, 0.36, 0.08, 0, 13, 0x7a6a4c),
    box(0.96, 0.5, 0.08, 0.36, 0, 14, 0x7a6a4c),
    box(0.96, 1.14, 0.08, 0.36, 0, 18, 0x7a6a4c),
    // vines hanging from the crown
    box(0.3, 1.18, 0.03, 0.03, 40, 50, 0x2f6b2a),
    box(1.62, 0.7, 0.03, 0.03, 48, 44, 0x2f6b2a),
    box(1.2, 1.66, 0.03, 0.03, 34, 56, 0x2f6b2a),
    // four big limbs leaving the trunk near the top, spreading out and up, each ending in its own clump
    // of leaves, so the crown is lumpy with the branches showing between the clumps
    ...([[0, 102], [90, 94], [180, 106], [270, 98]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const cx = 1 + c * 0.66, cy = 1 + sn * 0.66;
      return [
        ...limbTo(1 + c * 0.16, 1 + sn * 0.16, 80, cx, cy, cz, 4, 0x7a6a4c, 0.08),
        ...crown(cx, cy, 0.33, cz, 0x14532d, i % 2 ? 0x166534 : 0x1a6a38, 0x1f7a3a),
      ];
    }),
    ...crown(1, 1, 0.33, 112, 0x14532d, 0x166534, 0x22843f), // the top clump on the trunk
  ]),
  obj('tropical', 'tree-fern', 'Tree fern', 1, 1, [
    cyl(0.44, 0.44, 0.12, 0.12, 0, 66, 0x5a4030), // slender furry trunk
    // a ring of long fronds arching out from the top
    ...[0, 45, 90, 135, 180, 225, 270, 315].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.11, 0.5 + Math.sin(a) * 0.11, 66 + 2 * (i % 2), deg, 0.07, 2, 4, 3, 5, i % 2 ? 0x2f7a34 : 0x3a8a3e, 0.1);
    }),
    cyl(0.46, 0.46, 0.08, 0.08, 76, 3, 0x6a9a3a), // curled new fronds in the middle
  ]),

  obj('tropical', 'banyan', 'Banyan', 2, 2, [
    cyl(0.84, 0.84, 0.32, 0.32, 0, 54, 0x6f6252), // the main trunk
    // long level branches reaching out from the trunk; each drops roots into the ground that grow into
    // extra trunks, and carries a flat clump of leaves above
    ...([[0, 58], [72, 62], [144, 56], [216, 60], [288, 64]] as const).flatMap(([deg, bz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
      const n = 4, st = 0.13, x0 = 1 + c * 0.18, y0 = 1 + sn * 0.18;
      const at = (k: number) => [x0 + c * st * k, y0 + sn * st * k] as const;
      const [mx, my] = at(2.5), [ex, ey] = at(n - 0.5); // under the middle and the end of the branch
      const t = (k: number) => Math.max(0.05 * 0.55, 0.05 - k * 0.05 * 0.15); // the branch's width at step k
      return [
        ...limb(x0, y0, bz, c * st, sn * st, 2, n, 0x6f6252, undefined, 0.05),
        cyl(mx - t(2) / 2 + 0.005, my - t(2) / 2 + 0.005, t(2) - 0.01, t(2) - 0.01, 0, bz + 4, 0x7a6c5a), // roots, reaching up to the branch
        cyl(ex - t(3) / 2 + 0.003, ey - t(3) / 2 + 0.003, t(3) - 0.006, t(3) - 0.006, 0, bz + 6, 0x7a6c5a),
        cyl(1 + c * 0.6 - 0.3, 1 + sn * 0.6 - 0.3, 0.6, 0.6, bz + 8, 8, i % 2 ? 0x3f6b24 : 0x4a7a2a), // its clump of leaves
        cyl(1 + c * 0.6 - 0.22, 1 + sn * 0.6 - 0.22, 0.44, 0.44, bz + 16, 5, 0x5f9034),
      ];
    }),
    cyl(0.62, 0.62, 0.76, 0.76, 80, 10, 0x4a7a2a), // the crown's top, over the trunk
    cyl(0.74, 0.74, 0.52, 0.52, 90, 6, 0x5f9034),
  ]),
  obj('tropical', 'jackfruit-tree', 'Jackfruit tree', 1, 1, [
    cyl(0.43, 0.43, 0.14, 0.14, 0, 38, 0x6b4a2e),
    // the big knobbly fruits grow straight off the trunk
    box(0.57, 0.44, 0.12, 0.12, 12, 14, 0x9aa83a),
    box(0.31, 0.46, 0.12, 0.1, 20, 12, 0x8a9a32),
    box(0.45, 0.57, 0.1, 0.12, 26, 12, 0x9aa83a),
    box(0.44, 0.31, 0.1, 0.12, 6, 12, 0x8a9a32),
    // two limbs forking out of the trunk, each holding a round clump of leaves, and a leader up the middle
    // to a third clump on top
    ...[0, 180].flatMap((deg) => {
      const c = deg ? -1 : 1, cx = 0.5 + c * 0.27;
      return [
        ...limbTo(0.5 + c * 0.08, 0.5, 26, cx, 0.5, 34, 2, 0x6b4a2e, 0.05),
        ...crown(cx, 0.5, 0.22, 34, 0x14532d, 0x166534, 0x1f7a3a),
      ];
    }),
    cyl(0.46, 0.46, 0.08, 0.08, 38, 36, 0x6b4a2e),
    ...crown(0.5, 0.5, 0.24, 74, 0x14532d, 0x166534, 0x22843f),
  ]),
  obj('tropical', 'areca-palm', 'Areca palm', 1, 1, [
    // three slim palms of different heights from one clump, each with a small tuft of fronds
    ...([[0.34, 0.34, 88], [0.67, 0.42, 64], [0.42, 0.67, 44]] as const).flatMap(([x, y, h], i) => [
      cyl(x - 0.035, y - 0.035, 0.07, 0.07, 0, h, i % 2 ? 0x9aa070 : 0x8a9468),
      ...[0, 90, 180, 270].flatMap((deg) => {
        const a = (deg * Math.PI) / 180;
        return frond(x + Math.cos(a) * 0.045, y + Math.sin(a) * 0.045, h, deg, 0.06, 1, 5, 3, 5, i % 2 ? 0x3f9a3a : 0x4fae44, 0.09);
      }),
    ]),
  ]),

  // Biome plants (#43): Wetland
  obj('wetland', 'cattails', 'Cattails', 1, 1, [
    // tall blades, and stalks topped with brown seed heads
    ...([[0.2, 0.26, 26], [0.36, 0.16, 32], [0.62, 0.2, 28], [0.8, 0.36, 24], [0.24, 0.56, 30], [0.72, 0.62, 27], [0.4, 0.78, 25], [0.66, 0.82, 22]] as const).map(([x, y, h], i) =>
      box(x, y, 0.04, 0.06, 0, h, i % 2 ? 0x6b8f3a : 0x5a7d32)),
    ...([[0.42, 0.4, 30], [0.56, 0.48, 36], [0.48, 0.62, 26]] as const).flatMap(([x, y, h]) => [
      box(x, y, 0.03, 0.03, 0, h, 0x7a8f4a),
      box(x - 0.015, y - 0.015, 0.06, 0.06, h, 9, 0x6b4226), // the brown head
      box(x, y, 0.03, 0.03, h + 9, 5, 0x9a8f6a), // and its spike
    ]),
  ]),
  obj('wetland', 'weeping-willow', 'Weeping willow', 2, 2, [
    cyl(0.88, 0.88, 0.24, 0.24, 0, 46, 0x6b5a44), // a stout trunk
    cyl(0.93, 0.93, 0.14, 0.14, 46, 34, 0x6b5a44), // its leader, up to the top clump
    // four limbs reaching out to rounded clumps, with long thin strands hanging from each to near the ground
    ...([[0, 52], [90, 46], [180, 56], [270, 50]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const cx = 1 + c * 0.66, cy = 1 + sn * 0.66;
      return [
        ...limbTo(1 + c * 0.14, 1 + sn * 0.14, 40, cx, cy, cz, 4, 0x6b5a44, 0.07),
        ...crown(cx, cy, 0.33, cz, 0x4f7a2a, i % 2 ? 0x638f34 : 0x5a8530, 0x7aa63e),
        // strands along the clump's outer rim and its two sides, clear of the limb
        ...([[0.27, 0], [0.2, 0.2], [0.2, -0.2], [0, 0.27], [0, -0.27], [0.27, 0.12], [0.27, -0.12]] as const).map(([o, sd], k) => {
          const x = cx + c * o - sn * sd, y = cy + sn * o + c * sd, top = cz; // up to the clump's underside
          return box(x - 0.015, y - 0.015, 0.03, 0.03, 8 + (k % 3) * 5, top - 8 - (k % 3) * 5, k % 2 ? 0x8ab84e : 0x7aa63e);
        }),
      ];
    }),
    ...crown(1, 1, 0.33, 80, 0x4f7a2a, 0x638f34, 0x86b24a),
  ]),
  obj('wetland', 'swamp-cypress', 'Swamp cypress', 1, 1, [
    // a flared base, a tall straight trunk, and short level branches holding feathery pads in tiers
    cyl(0.36, 0.36, 0.28, 0.28, 0, 8, 0x7a5a40),
    cyl(0.42, 0.42, 0.16, 0.16, 8, 10, 0x7a5a40),
    // the trunk in one piece per tier, so each piece sorts with the branches beside it
    cyl(0.45, 0.45, 0.1, 0.1, 18, 6, 0x7a5a40),
    ...Array.from({ length: 9 }, (_, i) => cyl(0.45, 0.45, 0.1, 0.1, 24 + i * 8, i < 8 ? 8 : 4, 0x7a5a40)),
    ...[0, 90, 180, 270, 0, 90, 180, 270].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180, z = 24 + i * 8, r = 0.4 - i * 0.025, px = 0.5 + Math.cos(a) * 0.28, py = 0.5 + Math.sin(a) * 0.28;
      const bx = Math.min(Math.max(px, r * 0.7), 1 - r * 0.7), by = Math.min(Math.max(py, r * 0.7), 1 - r * 0.7);
      return [
        ...limbTo(0.5 + Math.cos(a) * 0.06, 0.5 + Math.sin(a) * 0.06, z - 4, bx, by, z, 2, 0x6b4e38, 0.035),
        cyl(bx - r * 0.7, by - r * 0.7, r * 1.4, r * 1.4, z, 5, i % 2 ? 0x5a8a44 : 0x4f7a3a),
      ];
    }),
    cone(0.38, 0.38, 0.24, 0.24, 92, 14, 0x5a8a44), // the tip
    // knees: woody points poking up from the roots around it
    ...([[0.08, 0.1], [0.78, 0.14], [0.1, 0.78], [0.8, 0.76]] as const).map(([x, y]) => cone(x, y, 0.1, 0.1, 0, 7, 0x7a5a40)),
  ]),
  obj('wetland', 'mangrove', 'Mangrove', 2, 2, [
    // arching stilt roots from the ground up to the trunk, which starts above the water line
    ...[20, 65, 110, 155, 200, 245, 290, 335].flatMap((deg) => {
      const a = (deg * Math.PI) / 180;
      return limbTo(1 + Math.cos(a) * 0.6, 1 + Math.sin(a) * 0.6, 0, 1 + Math.cos(a) * 0.16, 1 + Math.sin(a) * 0.16, 18, 6, 0x6a5440, 0.06);
    }),
    cyl(0.88, 0.88, 0.24, 0.24, 16, 22, 0x5e4a38),
    cyl(0.93, 0.93, 0.14, 0.14, 38, 26, 0x5e4a38),
    // limbs out to dense glossy clumps, and one on top
    ...([[0, 46], [90, 50], [180, 44], [270, 48]] as const).flatMap(([deg, cz], i) => {
      const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
      const cx = 1 + c * 0.62, cy = 1 + sn * 0.62;
      return [
        ...limbTo(1 + c * 0.12, 1 + sn * 0.12, 36, cx, cy, cz, 3, 0x5e4a38, 0.06),
        ...crown(cx, cy, 0.31, cz, 0x14432a, i % 2 ? 0x1c5a34 : 0x1a5230, 0x26703e),
      ];
    }),
    ...crown(1, 1, 0.31, 64, 0x14432a, 0x1c5a34, 0x2a7a44),
  ]),
  obj('wetland', 'young-mangrove', 'Young mangrove', 1, 1, [
    // a young mangrove on one tile: stilt roots arching up from the corners and sides to a short trunk
    ...[45, 135, 225, 315, 0, 180].flatMap((deg) => {
      const a = (deg * Math.PI) / 180, r = deg % 90 ? 0.42 : 0.36;
      return limbTo(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0, 0.5 + Math.cos(a) * 0.09, 0.5 + Math.sin(a) * 0.09, 12, 5, 0x6a5440, 0.04);
    }),
    cyl(0.44, 0.44, 0.12, 0.12, 12, 18, 0x5e4a38),
    // two limbs to side clumps, and a leader to a clump on top
    ...limbTo(0.43, 0.5, 26, 0.26, 0.5, 30, 2, 0x5e4a38, 0.04),
    ...crown(0.26, 0.5, 0.2, 30, 0x14432a, 0x1c5a34, 0x26703e),
    ...limbTo(0.57, 0.5, 26, 0.74, 0.5, 34, 2, 0x5e4a38, 0.04),
    ...crown(0.74, 0.5, 0.2, 34, 0x14432a, 0x1a5230, 0x26703e),
    cyl(0.465, 0.465, 0.07, 0.07, 30, 22, 0x5e4a38),
    ...crown(0.5, 0.5, 0.22, 52, 0x14432a, 0x1c5a34, 0x2a7a44),
  ]),
  obj('wetland', 'alder', 'Alder', 1, 1, [
    cyl(0.44, 0.44, 0.12, 0.12, 0, 30, 0x5a5048), // a dark, slim trunk
    // two limbs to side clumps at different heights, and a leader to the top clump: an upright oval tree
    ...limbTo(0.42, 0.5, 26, 0.24, 0.5, 34, 2, 0x5a5048, 0.05),
    ...crown(0.24, 0.5, 0.22, 34, 0x1f4a26, 0x2a5a2e, 0x386a36),
    ...limbTo(0.58, 0.5, 30, 0.76, 0.5, 44, 2, 0x5a5048, 0.05),
    ...crown(0.76, 0.5, 0.22, 44, 0x1f4a26, 0x2a5a2e, 0x386a36),
    cyl(0.46, 0.46, 0.08, 0.08, 30, 54, 0x5a5048),
    ...crown(0.5, 0.5, 0.25, 84, 0x1f4a26, 0x2a5a2e, 0x427a3e),
  ]),
  obj('wetland', 'sedge-clump', 'Sedge clump', 1, 1, [
    // a tussock of narrow blades arching out all round
    cyl(0.36, 0.36, 0.28, 0.28, 0, 6, 0x6f7a3a),
    ...[0, 40, 80, 120, 160, 200, 240, 280, 320].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.5 + Math.cos(a) * 0.15, 0.5 + Math.sin(a) * 0.15, 6 + (i % 3) * 2, deg, 0.07, 2, 5, 2, 4, i % 2 ? 0x8a9a4a : 0x7a8a40, 0.05);
    }),
  ]),
  obj('wetland', 'fallen-log', 'Fallen log', 2, 1, [
    box(0.1, 0.3, 1.7, 0.4, 0, 12, 0x6b4a30), // the log lying on the ground
    box(1.8, 0.32, 0.03, 0.36, 1, 10, 0xc89a64), // its cut end, with a ring
    box(1.83, 0.42, 0.01, 0.16, 4, 4, 0x8a6a44),
    box(0.3, 0.33, 0.9, 0.34, 12, 2, 0x4f7a32), // moss along the top
    box(1.3, 0.36, 0.3, 0.26, 12, 1, 0x5f8a3a),
    ...limbTo(0.7, 0.32, 8, 0.6, 0.12, 14, 2, 0x6b4a30, 0.06), // a broken branch stub
    box(0.95, 0.7, 0.12, 0.05, 6, 2, 0xd9b77a), // bracket fungus on its side
    box(1.15, 0.7, 0.1, 0.05, 4, 2, 0xd9b77a),
  ]),

  // Biome plants and shore things (#43): Coastal, mostly natural objects since few plants grow there
  obj('coastal', 'marram-grass', 'Marram grass', 1, 1, [
    // stiff pale blades in a tussock, all bent the same way by the sea wind
    ...([[0.16, 0.18], [0.36, 0.14], [0.56, 0.2], [0.24, 0.32], [0.46, 0.36], [0.66, 0.4], [0.18, 0.5], [0.38, 0.56], [0.58, 0.6], [0.28, 0.72], [0.5, 0.78], [0.7, 0.74]] as const).flatMap(([x, y], i) =>
      limb(x, y, 0, 0.035, 0.01, 5 + (i % 3), 4, i % 2 ? 0xb8b47a : 0x9aa66a, undefined, 0.035)),
  ]),
  obj('coastal', 'wind-bent-pine', 'Wind-bent pine', 2, 1, [
    // a trunk leaning hard away from the sea, its crown swept flat and trailing downwind
    ...limbTo(0.3, 0.5, 0, 0.6, 0.5, 24, 6, 0x6b4e38, 0.16), // steep near the ground
    ...limbTo(0.6, 0.5, 24, 1.2, 0.5, 54, 10, 0x6b4e38, 0.12), // then leaning further over
    ...limbTo(1.24, 0.5, 46, 1.62, 0.5, 50, 3, 0x6b4e38, 0.07), // a branch reaching downwind
    cyl(0.86, 0.16, 0.68, 0.68, 56, 6, 0x24563a), // the main pad at the top of the trunk
    cyl(0.94, 0.24, 0.52, 0.52, 62, 4, 0x2f6a44),
    cyl(1.4, 0.24, 0.52, 0.52, 50, 5, 0x1f4a33), // a lower pad trailing downwind
    cyl(1.46, 0.3, 0.4, 0.4, 55, 1, 0x2a5e40),
    cyl(0.98, 0.32, 0.36, 0.36, 66, 4, 0x24563a), // a small tuft on top
  ]),
  obj('coastal', 'coconut-palm', 'Coconut palm', 1, 1, [
    // a ringed trunk that curves up and leans out, drooping fronds at the top and a bunch of coconuts
    ...(() => {
      const pts: [number, number, number][] = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        pts.push([0.26 + 0.32 * t * t, 0.5, 66 * t]); // leaning more the higher it gets
      }
      return pts.slice(0, -1).flatMap((a, k) => {
        const b = pts[k + 1]!;
        return limbTo(a[0], a[1], a[2], b[0], b[1], b[2], 1, k % 2 ? 0x9a7a54 : 0x86683f, 0.12 - k * 0.004);
      });
    })(),
    box(0.62, 0.54, 0.07, 0.07, 56, 7, 0x6b4a22), // coconuts under the crown
    box(0.62, 0.39, 0.07, 0.07, 57, 6, 0x5a3c1a),
    box(0.65, 0.465, 0.07, 0.07, 54, 7, 0x6b4a22),
    ...[0, 90, 180, 270].flatMap((deg, i) => {
      const a = (deg * Math.PI) / 180;
      return frond(0.58 + Math.cos(a) * 0.08, 0.5 + Math.sin(a) * 0.08, 66, deg, 0.07, 1, 3, 3, 5, i % 2 ? 0x3f9a3a : 0x4fae44, 0.12);
    }),
    cyl(0.55, 0.47, 0.06, 0.06, 69, 4, 0x5fbf4f), // new fronds in the middle
  ]),
  obj('coastal', 'sea-grape', 'Sea grape', 1, 1, [
    // a low sprawling shrub with big round leaves and hanging bunches of purple grapes
    ...([[45, 16], [165, 20], [285, 14]] as const).flatMap(([deg, cz]) => {
      const a = (deg * Math.PI) / 180, cx = 0.5 + Math.cos(a) * 0.26, cy = 0.5 + Math.sin(a) * 0.26;
      return [
        ...limbTo(0.5 + Math.cos(a) * 0.06, 0.5 + Math.sin(a) * 0.06, 0, cx, cy, cz - 6, 3, 0x7a5a40, 0.04),
        box(cx - 0.03, cy - 0.03, 0.06, 0.06, cz - 6, 6, 0x6a2a5a), // a bunch of grapes under the leaves
        cyl(cx - 0.2, cy - 0.2, 0.4, 0.4, cz, 4, 0x3f7a3a), // round leaves, red veins showing on top
        cyl(cx - 0.14, cy - 0.14, 0.28, 0.28, cz + 4, 2, 0x5a8a44),
      ];
    }),
  ]),
  obj('coastal', 'driftwood', 'Driftwood', 2, 1, [
    // a crooked log bleached silver by sun and salt, kinked where it grew, thinning toward its broken end,
    // with a forked branch, a snapped stub and a tangle of roots at the thick end
    box(0.1, 0.5, 0.6, 0.2, 0, 9, 0xc9c0b2),
    box(0.16, 0.53, 0.5, 0.13, 9, 2, 0xdcd4c8),
    box(0.7, 0.42, 0.6, 0.18, 0, 8, 0xcfc6b8),
    box(0.76, 0.45, 0.48, 0.11, 8, 2, 0xe0d8cc),
    box(1.3, 0.36, 0.48, 0.14, 0, 6, 0xc4bbad),
    ...limbTo(1.0, 0.42, 3, 1.28, 0.1, 10, 3, 0xbdb3a4, 0.06), // the forked branch
    ...limbTo(1.18, 0.6, 2, 1.5, 0.84, 5, 3, 0xb4aa9b, 0.04),
    ...limbTo(0.46, 0.7, 3, 0.54, 0.88, 7, 2, 0xb4aa9b, 0.05), // a snapped stub
    // roots splayed at uneven angles and lengths
    ...limbTo(0.1, 0.56, 1, 0.02, 0.3, 9, 3, 0xa89e90, 0.05),
    ...limbTo(0.1, 0.64, 4, 0.03, 0.62, 12, 2, 0xa89e90, 0.05),
    ...limbTo(0.1, 0.68, 0, 0.04, 0.94, 5, 3, 0x9a9083, 0.04),
  ]),
  obj('coastal', 'shore-rocks', 'Shore rocks', 1, 1, [
    // dark rocks rounded by the waves, with pale barnacles on top and a green weed line at the foot
    box(0.1, 0.12, 0.4, 0.42, 0, 2, 0x3f6a3a),
    ...dome(0.3, 0.33, 0.2, 2, 16, 0x464b50, 0x5f656b),
    ...dome(0.7, 0.4, 0.2, 0, 12, 0x3f4448, 0x575d63),
    ...dome(0.5, 0.8, 0.19, 0, 10, 0x4a4f54, 0x636970),
    box(0.27, 0.3, 0.04, 0.04, 18, 1, 0xe8e2d4),
    box(0.33, 0.36, 0.03, 0.03, 18, 1, 0xe8e2d4),
    box(0.68, 0.38, 0.03, 0.03, 12, 1, 0xe8e2d4),
  ]),
  obj('coastal', 'tide-pool', 'Tide pool', 2, 2, [
    // a pool of clear water left by the tide in an uneven hollow, a big rock to one side, smaller rocks,
    // a flat slab and pebbles scattered round, a starfish and an anemone in the water
    box(0.5, 0.7, 0.9, 0.6, 0, 2, 0x4aa0b8),
    box(0.7, 0.45, 0.55, 0.25, 0, 2, 0x4aa0b8),
    box(0.62, 1.3, 0.48, 0.25, 0, 2, 0x4aa0b8),
    box(1.4, 0.85, 0.2, 0.35, 0, 2, 0x4aa0b8),
    box(0.56, 0.76, 0.78, 0.48, 2, 0.5, 0x7cc4d4),
    ...dome(0.3, 0.4, 0.3, 0, 22, 0x5f5a55, 0x837c74),
    ...dome(1.55, 0.4, 0.25, 0, 15, 0x6a6560, 0x8a847c),
    ...dome(1.75, 1.55, 0.22, 0, 12, 0x67625c, 0x878079),
    ...dome(0.3, 1.35, 0.2, 0, 9, 0x6a6560, 0x8a847c),
    ...dome(1.3, 1.75, 0.15, 0, 6, 0x5f5a55, 0x837c74),
    ...dome(1.75, 1.0, 0.14, 0, 7, 0x6a6560, 0x8a847c),
    box(0.8, 0.08, 0.35, 0.32, 0, 5, 0x77716a), // a flat slab
    box(0.66, 1.66, 0.08, 0.07, 0, 3, 0x8a847c), // pebbles
    box(1.62, 1.26, 0.07, 0.06, 0, 2, 0x8a847c),
    box(0.12, 0.84, 0.1, 0.08, 0, 3, 0x77716a),
    box(0.78, 0.9, 0.3, 0.06, 2.5, 1, 0xf07a3a), // the starfish, two crossed bars
    box(0.9, 0.78, 0.06, 0.3, 3.5, 1, 0xf07a3a),
    cyl(1.16, 1.06, 0.12, 0.12, 2.5, 3, 0xe85a8a), // a pink anemone
  ]),
  obj('coastal', 'seashells', 'Seashells', 1, 1, [
    // shells washed up on the sand: a spiral conch, scallops and cockles
    cone(0.14, 0.18, 0.26, 0.26, 0, 6, 0xe8c8b0), // the conch, in two turns
    cone(0.19, 0.23, 0.16, 0.16, 6, 6, 0xf2d8c2),
    box(0.5, 0.14, 0.26, 0.2, 0, 3, 0xf6e6d6), // a scallop, ribbed
    box(0.54, 0.16, 0.04, 0.16, 3, 1, 0xd8b8a0),
    box(0.62, 0.16, 0.04, 0.16, 3, 1, 0xd8b8a0),
    box(0.58, 0.5, 0.22, 0.18, 0, 3, 0xf0b8a0), // a pink scallop
    box(0.62, 0.52, 0.04, 0.14, 3, 1, 0xd89080),
    box(0.7, 0.52, 0.04, 0.14, 3, 1, 0xd89080),
    box(0.2, 0.6, 0.16, 0.12, 0, 3, 0xffffff), // cockles
    box(0.42, 0.76, 0.14, 0.12, 0, 3, 0xe8d8c4),
    box(0.74, 0.8, 0.12, 0.1, 0, 3, 0xe0c0a8),
  ]),
  obj('coastal', 'seaweed', 'Seaweed', 1, 1, [
    // a heap of kelp washed up by the tide: dark ribbons lying over each other, with round air bladders
    box(0.06, 0.24, 0.84, 0.14, 0, 2, 0x4a4a22),
    box(0.24, 0.06, 0.14, 0.86, 2, 2, 0x5a5a2a),
    box(0.1, 0.56, 0.8, 0.13, 4, 2, 0x3f4a24),
    box(0.6, 0.1, 0.13, 0.82, 6, 2, 0x6a5a2a),
    box(0.16, 0.4, 0.7, 0.1, 8, 2, 0x52521f),
    cyl(0.64, 0.28, 0.1, 0.1, 8, 4, 0x8a7a3a),
    cyl(0.28, 0.6, 0.09, 0.09, 6, 4, 0x8a7a3a),
    cyl(0.44, 0.38, 0.08, 0.08, 10, 3, 0x9a8a44),
  ]),
  obj('coastal', 'rock-arch', 'Rock arch', 3, 1, [
    // a sandstone arch worn by the sea: a broad stepped leg and a narrower one, a span thick at one end and
    // thinner at the other, an uneven curve underneath and lumps on top, in bands of different sand colors
    box(0.05, 0.12, 0.8, 0.76, 0, 12, 0xb88a5c),
    box(0.1, 0.16, 0.72, 0.66, 12, 10, 0xc89a6a),
    box(0.16, 0.2, 0.62, 0.6, 22, 8, 0xa87a50),
    box(2.28, 0.2, 0.6, 0.62, 0, 14, 0xc89a6a),
    box(2.32, 0.24, 0.52, 0.54, 14, 12, 0xb88a5c),
    box(2.36, 0.26, 0.46, 0.5, 26, 8, 0xa87a50),
    box(0.78, 0.2, 0.24, 0.6, 22, 8, 0xa87a50), // the curve underneath, uneven on each side
    box(1.02, 0.22, 0.2, 0.56, 27, 3, 0xa87a50),
    box(2.12, 0.26, 0.24, 0.5, 28, 6, 0xa87a50),
    box(1.94, 0.28, 0.18, 0.46, 31, 3, 0xa87a50),
    box(0.05, 0.12, 1.45, 0.74, 30, 16, 0xb88a5c), // the span: thick over the broad leg
    box(1.5, 0.18, 1.38, 0.62, 34, 11, 0xc89a6a), // and thinner toward the narrow one
    box(0.2, 0.2, 0.9, 0.6, 46, 5, 0xd4a878), // weathered lumps on top
    box(0.4, 0.3, 0.4, 0.38, 51, 3, 0xc89a6a),
    box(1.6, 0.24, 0.9, 0.5, 45, 4, 0xd4a878),
  ]),

  // Biome plants (#43): Cold
  ...([
    ['snowy-pine', 'Snowy pine', 0.46, 10, 76, 14],
    ['snowy-tall-pine', 'Snowy tall pine', 0.44, 16, 102, 20],
  ] as const).map(([id, name, r, z, height, trunk]) =>
    obj('cold', id, name, 1, 1, [
      cyl(0.44, 0.44, 0.12, 0.12, 0, trunk, 0x6b4423),
      // each tier a dark cone with a white cap sharing its tip, so snow sits on every tier
      ...[1, 0.78, 0.55].flatMap((k, i) => {
        const rr = r * k, z0 = z + height * 0.27 * i, h = height * 0.46;
        return [cone(0.5 - rr, 0.5 - rr, rr * 2, rr * 2, z0, h, 0x1e4d36), cone(0.5 - rr * 0.6, 0.5 - rr * 0.6, rr * 1.2, rr * 1.2, z0 + h * 0.4, h * 0.6, 0xf1f5f9)];
      }),
    ])),
  obj('cold', 'bare-tree', 'Bare tree', 1, 1, [
    cyl(0.45, 0.45, 0.1, 0.1, 0, 44, 0x4a3426),
    ...bareCrown([[-60, 0.04, 44], [195, 0.095, 28], [15, 0.095, 34], [105, 0.09, 24], [255, 0.09, 38], [-25, 0.09, 40], [150, 0.095, 32], [65, 0.085, 30]], 0x4a3426, 0xf1f5f9), // the same branching crown, with snow along every limb
  ]),
  obj('cold', 'snowy-bush', 'Snowy bush', 1, 1, [
    // three low round clumps, each with snow lying on its top, so the outline stays lumpy like a shrub
    ...([[0.36, 0.38, 0.24], [0.62, 0.42, 0.22], [0.48, 0.64, 0.23]] as const).flatMap(([cx, cy, r]) =>
      crown(cx, cy, r, 0, 0x1f5a3a, 0x256b45, 0x2f7a50).map((p, i) => (i === 4 ? { ...p, color: 0xf8fafc } : p))),
  ]),
  obj('cold', 'snowy-rock', 'Snowy rock', 1, 1, [
    pyr(0.12, 0.18, 0.76, 0.66, 0, 20, 0x6b7280),
    pyr(0.27, 0.3, 0.46, 0.4, 8, 12, 0xf1f5f9), // a snow cap on the top
    pyr(0.52, 0.48, 0.36, 0.36, 0, 10, 0x4b5563),
  ]),
  obj('cold', 'log-pile', 'Log pile', 2, 1, [
    ...[[0.1, 0.18, 0], [0.1, 0.48, 0], [0.1, 0.33, 7]].flatMap(([x = 0, y = 0, z = 0]) => [
      box(x, y, 1.8, 0.28, z, 7, 0x7c4a2a), // a log lying along the pile
      box(x + 1.8, y + 0.03, 0.02, 0.22, z + 1, 5, 0xd6a56a), // its cut end
    ]),
    box(0.1, 0.33, 1.8, 0.28, 14, 2, 0xf1f5f9), // snow on top
  ]),
  obj('cold', 'snowman', 'Snowman', 1, 1, [
    // about as tall as a person: three balls, a short hat, a carrot nose and stick arms
    ...crown(0.5, 0.5, 0.2, 0, 0xdbe3ec, 0xf1f5f9, 0xffffff),
    ...crown(0.5, 0.5, 0.15, 16, 0xdbe3ec, 0xf1f5f9, 0xffffff),
    ...crown(0.5, 0.5, 0.11, 28, 0xdbe3ec, 0xf1f5f9, 0xffffff),
    box(0.42, 0.42, 0.16, 0.16, 37, 2, 0x111827), // hat brim
    box(0.45, 0.45, 0.1, 0.1, 39, 6, 0x111827),
    box(0.58, 0.48, 0.1, 0.04, 32, 3, 0xf97316), // carrot nose
    box(0.22, 0.49, 0.14, 0.02, 23, 2, 0x5b3a29), // stick arms
    box(0.64, 0.49, 0.14, 0.02, 23, 2, 0x5b3a29),
  ]),

  // Biome plants (#43): Alpine
  // A mountain conifer: tiers of branches like drooping skirts, narrower toward the top, with the trunk
  // showing in the gap between tiers; the Larch is sparser and golden
  ...([
    ['fir', 'Fir', 9, 8, 10, 0.92, 0x1f4a33, 0x2a5e40],
    ['larch', 'Larch', 7, 6, 12, 0.8, 0xc9973a, 0xdcb052],
  ] as const).map(([id, name, tiers, tier, gap, w0, dark, light]) =>
    obj('alpine', id, name, 1, 1, [
      cyl(0.46, 0.46, 0.08, 0.08, 0, 16, 0x5a3f2a),
      ...Array.from({ length: tiers }, (_, t) => {
        const z = 16 + t * gap, w = w0 * (1 - t / (tiers + 1));
        return [
          cone(0.5 - w / 2, 0.5 - w / 2, w, w, z, tier, t % 2 ? light : dark),
          cyl(0.46, 0.46, 0.08, 0.08, z + tier, gap - tier, 0x5a3f2a), // the trunk between this tier and the next
        ];
      }).flat(),
      cone(0.44, 0.44, 0.12, 0.12, 16 + tiers * gap, 10, light), // the leader at the top
    ])),
  obj('alpine', 'dwarf-pine', 'Dwarf pine', 1, 1, [
    // crooked limbs sprawling low from a short trunk, each ending in a flat dark pad of needles
    cyl(0.44, 0.44, 0.12, 0.12, 0, 6, 0x5a3f2a),
    ...([[45, 12, 0.19], [135, 16, 0.19], [225, 10, 0.19], [315, 14, 0.19]] as const).flatMap(([deg, pz, r], i) => {
      const a = (deg * Math.PI) / 180, px = 0.5 + Math.cos(a) * 0.28, py = 0.5 + Math.sin(a) * 0.28;
      return [
        ...limbTo(0.5 + Math.cos(a) * 0.07, 0.5 + Math.sin(a) * 0.07, 4, px, py, pz, 3, 0x5a3f2a, 0.05),
        cyl(px - r, py - r, r * 2, r * 2, pz, 6, i % 2 ? 0x24563a : 0x1f4a33),
        cyl(px - r * 0.7, py - r * 0.7, r * 1.4, r * 1.4, pz + 6, 3, 0x2f6a44),
      ];
    }),
  ]),
  obj('alpine', 'rowan', 'Rowan', 1, 1, [
    cyl(0.45, 0.45, 0.1, 0.1, 0, 30, 0x7a6a5a), // a slim grey trunk
    // limbs to light clumps of leaves, each with a cluster of red berries on top
    ...([[0, 30, 0.5], [180, 40, 0.5]] as const).flatMap(([deg, cz]) => {
      const c = deg ? -1 : 1, cx = 0.5 + c * 0.26;
      return [
        ...limbTo(0.5 + c * 0.07, 0.5, 24, cx, 0.5, cz, 2, 0x7a6a5a, 0.045),
        ...crown(cx, 0.5, 0.21, cz, 0x4a7a2a, 0x5a8f34, 0x6fa63e),
        box(cx - 0.06, 0.44, 0.12, 0.1, cz + 0.21 * 90, 4, 0xd62828),
      ];
    }),
    cyl(0.465, 0.465, 0.07, 0.07, 30, 42, 0x7a6a5a),
    ...crown(0.5, 0.5, 0.23, 72, 0x4a7a2a, 0x5a8f34, 0x76ad44),
    box(0.44, 0.44, 0.12, 0.12, 72 + 0.23 * 90, 4, 0xd62828),
  ]),
  obj('alpine', 'alpine-flowers', 'Alpine flowers', 1, 1, [
    // low cushions of leaves dotted with small flowers: purple, yellow and white
    ...([[0.12, 0.14, 0.32, 0.3, 0x9a5ad8], [0.56, 0.18, 0.3, 0.28, 0xf2c230], [0.18, 0.56, 0.3, 0.3, 0xf8f8f2], [0.58, 0.58, 0.28, 0.3, 0x9a5ad8]] as const).flatMap(([x, y, w, h, color]) => [
      box(x, y, w, h, 0, 4, 0x4f7a32),
      ...([[0.05, 0.05], [0.17, 0.08], [0.09, 0.18], [0.2, 0.2]] as const).map(([dx, dy]) => box(x + dx, y + dy, 0.06, 0.06, 4, 2, color)),
    ]),
  ]),
  obj('alpine', 'granite-boulder', 'Granite boulder', 1, 1, [
    // a blocky granite boulder, cracked into stepped courses, with a smaller block split off beside it
    box(0.08, 0.1, 0.66, 0.62, 0, 12, 0xa89f94),
    box(0.14, 0.14, 0.54, 0.5, 12, 9, 0xbab1a5),
    box(0.22, 0.2, 0.38, 0.36, 21, 6, 0xcdc5b9),
    box(0.74, 0.5, 0.2, 0.36, 0, 9, 0x948b80),
  ]),
  obj('alpine', 'stone-cairn', 'Stone cairn', 1, 1, [
    // flat stones piled up by walkers, each a little smaller and a little off the one below
    ...([[0.24, 0.26, 0.52, 0.48, 6, 0xb0a596], [0.3, 0.28, 0.42, 0.4, 5, 0xc6bcae], [0.33, 0.33, 0.34, 0.32, 5, 0xa39888], [0.36, 0.34, 0.28, 0.27, 4, 0xbdb3a4], [0.39, 0.38, 0.22, 0.2, 4, 0xa99e8f], [0.42, 0.4, 0.15, 0.15, 4, 0xd2c9bc]] as const).map(([x, y, w, h, t], i, all) =>
      cyl(x, y, w, h, all.slice(0, i).reduce((z, p) => z + p[4], 0), t, all[i]![5])),
  ]),

  // Furniture: office (parts listed back to front, bottom to top)
  obj('office', 'office-desk', 'Office desk', 2, 1, [
    box(0.08, 0.2, 0.1, 0.6, 0, 16, 0x57534e),
    box(1.82, 0.2, 0.1, 0.6, 0, 16, 0x57534e),
    box(0.05, 0.15, 1.9, 0.7, 16, 3, 0xa8a29e),
    box(0.95, 0.3, 0.1, 0.1, 19, 4, 0x374151), // monitor stand
    box(0.75, 0.26, 0.5, 0.06, 23, 14, 0x1f2937), // monitor
  ]),
  obj('office', 'office-chair', 'Office chair', 1, 1, [
    box(0.32, 0.32, 0.36, 0.36, 0, 3, 0x1f2937),
    box(0.46, 0.46, 0.08, 0.08, 3, 9, 0x374151),
    box(0.25, 0.25, 0.5, 0.5, 12, 4, 0x1e40af),
    box(0.25, 0.2, 0.5, 0.08, 16, 16, 0x1e3a8a),
  ]),
  obj('office', 'filing-cabinet', 'Filing cabinet', 1, 1, [
    box(0.2, 0.2, 0.6, 0.5, 0, 36, 0x9ca3af),
    box(0.3, 0.7, 0.4, 0.02, 6, 3, 0x4b5563),
    box(0.3, 0.7, 0.4, 0.02, 18, 3, 0x4b5563),
    box(0.3, 0.7, 0.4, 0.02, 30, 3, 0x4b5563),
  ]),
  obj('office', 'printer', 'Printer', 1, 1, [
    box(0.2, 0.25, 0.6, 0.5, 0, 14, 0xe5e7eb),
    box(0.25, 0.3, 0.5, 0.35, 14, 3, 0x374151),
    box(0.3, 0.72, 0.4, 0.06, 6, 2, 0xf8fafc), // paper tray
  ]),
  obj('office', 'water-cooler', 'Water cooler', 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 24, 0xe5e7eb),
    box(0.33, 0.33, 0.34, 0.34, 24, 16, 0x7dd3fc),
  ]),

  // Furniture: canteen
  obj('canteen', 'dining-table', 'Dining table', 2, 1, [
    box(0.15, 0.25, 0.1, 0.5, 0, 14, 0x78716c),
    box(1.75, 0.25, 0.1, 0.5, 0, 14, 0x78716c),
    box(0.1, 0.2, 1.8, 0.6, 14, 3, 0xd6d3d1),
  ]),
  obj('canteen', 'canteen-bench', 'Canteen bench', 2, 1, [
    box(0.2, 0.4, 0.1, 0.2, 0, 8, 0x57534e),
    box(1.7, 0.4, 0.1, 0.2, 0, 8, 0x57534e),
    box(0.1, 0.35, 1.8, 0.3, 8, 3, 0x0e7490),
  ]),
  obj('canteen', 'stool', 'Stool', 1, 1, [
    box(0.43, 0.43, 0.14, 0.14, 0, 11, 0x6b7280),
    box(0.3, 0.3, 0.4, 0.4, 11, 3, 0xdc2626),
  ]),
  obj('canteen', 'counter', 'Counter', 2, 1, [
    box(0.05, 0.15, 1.9, 0.75, 0, 22, 0xa8a29e),
    box(0, 0.1, 2, 0.85, 22, 3, 0xf5f5f4),
  ]),
  obj('canteen', 'vending-machine', 'Vending machine', 1, 1, [
    box(0.15, 0.25, 0.7, 0.6, 0, 46, 0xdc2626),
    box(0.22, 0.85, 0.42, 0.02, 18, 22, 0x7dd3fc), // window
    box(0.7, 0.85, 0.1, 0.02, 24, 10, 0x1f2937), // buttons
  ]),
  obj('canteen', 'buffet-table', 'Buffet table', 3, 1, [
    box(0.05, 0.2, 2.9, 0.6, 0, 16, 0x9ca3af),
    box(0, 0.15, 3, 0.7, 16, 2, 0xd1d5db),
    ...[0.15, 0.85, 1.55, 2.25].map((x, i) => box(x, 0.3, 0.6, 0.4, 18, 3, [0xf59e0b, 0x16a34a, 0xdc2626, 0xfde68a][i] ?? 0)), // food trays
    box(0.05, 0.75, 0.04, 0.04, 18, 14, 0x6b7280), // sneeze guard: posts at both ends, glass on top
    box(2.91, 0.75, 0.04, 0.04, 18, 14, 0x6b7280),
    box(0.05, 0.75, 2.9, 0.04, 30, 2, 0xbae6fd),
  ]),
  obj('canteen', 'trash-bins', 'Trash bins', 1, 1, [
    box(0.1, 0.3, 0.38, 0.4, 0, 22, 0x4b5563), // general waste
    box(0.52, 0.3, 0.38, 0.4, 0, 22, 0x15803d), // recycling
    box(0.08, 0.28, 0.42, 0.44, 22, 3, 0x374151),
    box(0.5, 0.28, 0.42, 0.44, 22, 3, 0x166534),
  ]),

  // Furniture: lab
  obj('lab', 'lab-bench', 'Lab bench', 2, 1, [
    box(0.05, 0.15, 1.9, 0.7, 0, 18, 0xe5e7eb),
    box(0, 0.1, 2, 0.8, 18, 3, 0x1f2937),
  ]),
  obj('lab', 'fume-hood', 'Fume hood', 2, 1, [
    box(0.05, 0.2, 1.9, 0.7, 0, 18, 0xd1d5db),
    box(0.05, 0.2, 1.9, 0.35, 18, 28, 0x9ca3af), // solid back half
    box(0.05, 0.55, 1.9, 0.3, 18, 28, 0xbae6fd), // glass sash at the front
    box(0.05, 0.2, 1.9, 0.65, 46, 6, 0x9ca3af),
  ]),
  obj('lab', 'chemical-shelf', 'Chemical shelf', 1, 1, [
    box(0.15, 0.15, 0.7, 0.35, 0, 40, 0xf3f4f6),
    box(0.22, 0.25, 0.12, 0.12, 40, 9, 0x22c55e),
    box(0.44, 0.25, 0.12, 0.12, 40, 7, 0xa855f7),
    box(0.66, 0.25, 0.12, 0.12, 40, 10, 0xf97316),
  ]),
  obj('lab', 'lab-sink', 'Lab sink', 1, 1, [
    box(0.15, 0.2, 0.7, 0.6, 0, 18, 0xe5e7eb),
    box(0.25, 0.3, 0.5, 0.4, 18, 2, 0x94a3b8),
    box(0.47, 0.22, 0.06, 0.06, 20, 10, 0x6b7280),
  ]),
  obj('lab', 'lab-stool', 'Lab stool', 1, 1, [
    box(0.43, 0.43, 0.14, 0.14, 0, 13, 0x9ca3af),
    box(0.3, 0.3, 0.4, 0.4, 13, 3, 0x1d4ed8),
  ]),

  // Furniture: class
  obj('class', 'student-desk', 'Student desk', 1, 1, [
    box(0.18, 0.25, 0.06, 0.4, 0, 14, 0x6b7280),
    box(0.76, 0.25, 0.06, 0.4, 0, 14, 0x6b7280),
    box(0.15, 0.2, 0.7, 0.5, 14, 3, 0xd6b38a),
  ]),
  obj('class', 'student-chair', 'Student chair', 1, 1, [
    box(0.33, 0.38, 0.34, 0.34, 0, 9, 0x9ca3af),
    box(0.3, 0.35, 0.4, 0.4, 9, 3, 0x2563eb),
    box(0.3, 0.3, 0.4, 0.06, 12, 12, 0x2563eb),
  ]),
  obj('class', 'teacher-desk', "Teacher's desk", 2, 1, [
    box(0.05, 0.2, 1.9, 0.6, 0, 16, 0x92400e),
    box(0, 0.15, 2, 0.7, 16, 3, 0xb45309),
  ]),
  obj('class', 'teacher-chair', "Teacher's chair", 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 3, 0x1f2937), // base
    box(0.46, 0.46, 0.08, 0.08, 3, 9, 0x374151),
    box(0.22, 0.25, 0.56, 0.52, 12, 5, 0x7f1d1d), // padded seat
    box(0.22, 0.17, 0.56, 0.1, 17, 20, 0x991b1b), // tall back
    box(0.2, 0.3, 0.06, 0.42, 17, 6, 0x374151), // armrests
    box(0.74, 0.3, 0.06, 0.42, 17, 6, 0x374151),
  ]),
  obj('class', 'blackboard', 'Blackboard', 2, 1, [
    box(0.1, 0.3, 0.08, 0.3, 0, 14, 0x6b7280),
    box(1.82, 0.3, 0.08, 0.3, 0, 14, 0x6b7280),
    box(0.05, 0.4, 1.9, 0.08, 14, 30, 0x14532d),
    box(0.05, 0.4, 1.9, 0.08, 44, 2, 0x92400e),
  ]),
  obj('class', 'whiteboard', 'Whiteboard', 2, 1, [
    // wall-mounted: no legs, hung against the back edge so it sits flush on a wall behind it
    box(0.05, 0.02, 1.9, 0.05, 16, 32, 0xf8fafc),
    box(0.05, 0.02, 1.9, 0.07, 48, 2, 0x9ca3af),
    box(0.4, 0.09, 1.2, 0.04, 14, 2, 0x9ca3af), // marker tray
    box(0.5, 0.09, 0.1, 0.02, 16, 1, 0xdc2626),
    box(0.65, 0.09, 0.1, 0.02, 16, 1, 0x2563eb),
  ]),
  obj('class', 'lectern', 'Lectern', 1, 1, [
    box(0.25, 0.3, 0.5, 0.4, 0, 24, 0x92400e),
    box(0.2, 0.25, 0.6, 0.18, 24, 7, 0xb45309), // reading top, stepped down toward the speaker
    box(0.2, 0.43, 0.6, 0.16, 24, 5, 0xb45309),
    box(0.2, 0.59, 0.6, 0.16, 24, 3, 0xb45309),
    box(0.2, 0.72, 0.6, 0.03, 27, 2, 0x92400e), // lip that holds the notes
  ]),
  obj('class', 'bookshelf', 'Bookshelf', 1, 1, [
    box(0.1, 0.1, 0.8, 0.35, 0, 42, 0x92400e),
    ...[5, 18, 31].flatMap((z) => [
      box(0.18, 0.45, 0.18, 0.01, z, 9, 0x2563eb), // book spines
      box(0.4, 0.45, 0.14, 0.01, z, 8, 0xdc2626),
      box(0.58, 0.45, 0.22, 0.01, z, 9, 0x16a34a),
    ]),
  ]),

  // Furniture: hallway (parts listed back to front, bottom to top)
  obj('hallway', 'lockers', 'Lockers', 1, 1, [
    box(0.1, 0.15, 0.8, 0.45, 0, 50, 0x2563eb),
    box(0.1, 0.6, 0.8, 0.01, 24, 1, 0x1e40af), // split between the two lockers
    box(0.7, 0.6, 0.06, 0.02, 8, 8, 0xcbd5e1), // handles
    box(0.7, 0.6, 0.06, 0.02, 32, 8, 0xcbd5e1),
  ]),
  obj('hallway', 'hallway-bench', 'Hallway bench', 1, 1, [
    box(0.15, 0.4, 0.1, 0.2, 0, 8, 0x6b7280),
    box(0.75, 0.4, 0.1, 0.2, 0, 8, 0x6b7280),
    box(0.08, 0.35, 0.84, 0.3, 8, 3, 0xa16207),
    box(0.08, 0.3, 0.84, 0.06, 11, 10, 0xa16207), // backrest
  ]),
  obj('hallway', 'notice-board', 'Notice board', 2, 1, [
    box(0.1, 0.3, 0.08, 0.3, 0, 14, 0x6b7280),
    box(1.82, 0.3, 0.08, 0.3, 0, 14, 0x6b7280),
    box(0.05, 0.4, 1.9, 0.08, 14, 28, 0xb7794b), // cork
    box(0.05, 0.4, 1.9, 0.08, 42, 2, 0x78350f),
    box(0.3, 0.48, 0.3, 0.01, 24, 12, 0xf8fafc), // pinned notes
    box(0.8, 0.48, 0.25, 0.01, 28, 10, 0xfde68a),
    box(1.3, 0.48, 0.35, 0.01, 22, 14, 0xbfdbfe),
  ]),
  obj('hallway', 'trash-can', 'Trash can', 1, 1, [
    box(0.32, 0.32, 0.36, 0.36, 0, 20, 0x4b5563),
    box(0.32, 0.68, 0.36, 0.01, 8, 4, 0x22c55e), // recycling stripe
    box(0.3, 0.3, 0.4, 0.4, 20, 3, 0x374151), // lid
  ]),
  obj('hallway', 'drinking-fountain', 'Drinking fountain', 1, 1, [
    box(0.3, 0.25, 0.4, 0.35, 0, 22, 0xd1d5db),
    box(0.27, 0.22, 0.46, 0.45, 22, 4, 0x9ca3af),
    box(0.47, 0.3, 0.06, 0.06, 26, 4, 0x6b7280),
  ]),

  // Furniture: toilet
  obj('toilet', 'toilet', 'Toilet', 1, 1, [
    box(0.3, 0.15, 0.4, 0.15, 0, 26, 0xf8fafc), // tank
    box(0.36, 0.32, 0.28, 0.4, 0, 10, 0xe5e7eb),
    box(0.32, 0.3, 0.36, 0.46, 10, 3, 0xf8fafc), // seat
  ]),
  obj('toilet', 'urinal', 'Urinal', 1, 1, [
    box(0.35, 0.12, 0.3, 0.18, 10, 22, 0xf8fafc),
    box(0.4, 0.3, 0.2, 0.04, 10, 3, 0xe5e7eb),
  ]),
  obj('toilet', 'washbasin', 'Washbasin', 1, 1, [
    box(0.3, 0.08, 0.4, 0.03, 30, 18, 0xbae6fd), // mirror
    box(0.44, 0.3, 0.12, 0.12, 0, 16, 0xe5e7eb), // pedestal
    box(0.25, 0.2, 0.5, 0.35, 16, 6, 0xf8fafc),
    box(0.47, 0.2, 0.06, 0.06, 22, 6, 0x9ca3af), // tap
  ]),
  obj('toilet', 'toilet-stall', 'Toilet stall', 1, 2, [
    box(0.04, 0.02, 0.92, 0.04, 4, 32, 0x94a3b8), // back panel
    box(0.04, 0.06, 0.04, 1.86, 4, 32, 0x94a3b8), // far side panel
    box(0.3, 0.1, 0.4, 0.15, 0, 26, 0xf8fafc), // toilet tank
    box(0.36, 0.27, 0.28, 0.4, 0, 10, 0xe5e7eb),
    box(0.32, 0.25, 0.36, 0.46, 10, 3, 0xf8fafc), // seat
    box(0.92, 0.06, 0.04, 1.86, 4, 32, 0x94a3b8), // near side panel
    box(0.08, 1.88, 0.84, 0.04, 4, 31, 0x64748b), // door, with a gap underneath
    box(0.08, 1.88, 0.84, 0.04, 35, 1, 0x475569), // door top edge
    box(0.74, 1.92, 0.08, 0.01, 16, 3, 0xe5e7eb), // handle
    box(0.56, 1.92, 0.08, 0.01, 26, 2, 0x22c55e), // vacant indicator
  ]),
  obj('toilet', 'pedal-bin', 'Pedal bin', 1, 1, [
    box(0.38, 0.38, 0.24, 0.24, 0, 14, 0xe5e7eb),
    box(0.45, 0.62, 0.1, 0.05, 0, 2, 0x6b7280), // pedal
    box(0.36, 0.36, 0.28, 0.28, 14, 2, 0x9ca3af), // lid
  ]),

  // Furniture: teachers' lounge
  obj('lounge', 'armchair', 'Armchair', 1, 1, [
    box(0.15, 0.25, 0.7, 0.6, 0, 10, 0x7c2d12),
    box(0.15, 0.15, 0.7, 0.12, 10, 16, 0x9a3412), // back
    box(0.15, 0.25, 0.12, 0.6, 10, 7, 0x9a3412), // far arm
    box(0.27, 0.27, 0.46, 0.56, 10, 3, 0xc2410c), // cushion
    box(0.73, 0.25, 0.12, 0.6, 10, 7, 0x9a3412), // near arm
  ]),
  obj('lounge', 'coffee-table', 'Coffee table', 2, 1, [
    box(0.15, 0.3, 0.08, 0.4, 0, 8, 0x57534e),
    box(1.77, 0.3, 0.08, 0.4, 0, 8, 0x57534e),
    box(0.1, 0.25, 1.8, 0.5, 8, 3, 0x78350f),
    box(0.5, 0.4, 0.1, 0.1, 11, 4, 0xf8fafc), // mugs
    box(1.3, 0.45, 0.1, 0.1, 11, 4, 0xdc2626),
  ]),
  obj('lounge', 'coffee-station', 'Coffee station', 1, 1, [
    box(0.15, 0.2, 0.7, 0.6, 0, 18, 0x78350f),
    box(0.12, 0.17, 0.76, 0.66, 18, 2, 0xd6d3d1),
    box(0.3, 0.25, 0.3, 0.3, 20, 14, 0x1f2937), // machine
    box(0.62, 0.45, 0.1, 0.1, 20, 4, 0xf8fafc), // cup
  ]),
  obj('lounge', 'mailboxes', 'Mailboxes', 1, 1, [
    box(0.1, 0.15, 0.8, 0.35, 0, 44, 0xa16207),
    ...[10, 22, 34].flatMap((z) => [0.2, 0.45, 0.7].map((x) => box(x, 0.5, 0.15, 0.01, z, 6, 0x451a03))),
  ]),
  obj('lounge', 'meeting-table', 'Meeting table', 2, 2, [
    box(0.9, 0.9, 0.2, 0.2, 0, 14, 0x57534e),
    box(0.15, 0.15, 1.7, 1.7, 14, 3, 0xd6b38a),
  ]),
  obj('lounge', 'chair', 'Chair', 1, 1, [
    box(0.3, 0.3, 0.4, 0.4, 0, 8, 0x57534e),
    box(0.27, 0.27, 0.46, 0.46, 8, 2, 0xd6b38a),
    box(0.27, 0.22, 0.46, 0.08, 10, 12, 0xb7926a), // backrest
  ]),
  obj('lounge', 'sofa', 'Sofa', 2, 1, [
    box(0.15, 0.25, 1.7, 0.6, 0, 10, 0x7c2d12),
    box(0.15, 0.15, 1.7, 0.12, 10, 16, 0x9a3412), // back
    box(0.15, 0.25, 0.12, 0.6, 10, 7, 0x9a3412), // far arm
    box(0.27, 0.27, 0.71, 0.56, 10, 3, 0xc2410c), // cushions, same as the armchair
    box(1.02, 0.27, 0.71, 0.56, 10, 3, 0xc2410c),
    box(1.73, 0.25, 0.12, 0.6, 10, 7, 0x9a3412), // near arm
  ]),
  obj('lounge', 'tv', 'TV', 2, 1, [
    box(0.1, 0.25, 1.8, 0.5, 0, 12, 0x44403c), // low cabinet
    box(0.9, 0.4, 0.2, 0.15, 12, 3, 0x1f2937), // stand
    box(0.3, 0.45, 1.4, 0.05, 15, 26, 0x111827), // screen
    box(0.34, 0.5, 1.32, 0.01, 18, 20, 0x1e3a5f),
  ]),

  // Furniture: kitchen
  obj('kitchen', 'fridge', 'Fridge', 1, 1, [
    box(0.15, 0.2, 0.7, 0.6, 0, 52, 0xe5e7eb),
    box(0.15, 0.8, 0.7, 0.01, 32, 1, 0x9ca3af), // door split
    box(0.72, 0.8, 0.04, 0.02, 12, 14, 0x6b7280), // handles
    box(0.72, 0.8, 0.04, 0.02, 36, 10, 0x6b7280),
  ]),
  obj('kitchen', 'stove', 'Stove', 1, 1, [
    box(0.1, 0.15, 0.8, 0.7, 0, 20, 0xf3f4f6),
    box(0.25, 0.85, 0.5, 0.01, 6, 9, 0x374151), // oven window
    box(0.1, 0.15, 0.8, 0.7, 20, 1, 0x1f2937),
    ...[[0.2, 0.25], [0.55, 0.25], [0.2, 0.55], [0.55, 0.55]].map(([x = 0, y = 0]) => box(x, y, 0.22, 0.2, 21, 1, 0x6b7280)),
  ]),
  obj('kitchen', 'kitchen-counter', 'Kitchen counter', 1, 1, [
    box(0.05, 0.1, 0.9, 0.8, 0, 20, 0xb45309),
    box(0.4, 0.9, 0.2, 0.01, 14, 3, 0xd6d3d1), // drawer handle
    box(0.02, 0.07, 0.96, 0.86, 20, 2, 0xe7e5e4),
  ]),
  obj('kitchen', 'sink-counter', 'Sink counter', 1, 1, [
    box(0.05, 0.1, 0.9, 0.8, 0, 20, 0xb45309),
    box(0.02, 0.07, 0.96, 0.86, 20, 2, 0xe7e5e4),
    box(0.25, 0.25, 0.5, 0.45, 22, 1, 0x94a3b8), // basin
    box(0.47, 0.12, 0.06, 0.06, 22, 8, 0x9ca3af), // tap
  ]),
  obj('kitchen', 'pantry', 'Pantry', 1, 1, [
    box(0.05, 0.1, 0.9, 0.8, 0, 50, 0xb45309), // same wood and depth as the counters
    box(0.02, 0.07, 0.96, 0.86, 50, 2, 0xe7e5e4), // stone cap like the countertops
    box(0.495, 0.9, 0.01, 0.01, 2, 44, 0x451a03), // door split
    box(0.43, 0.9, 0.03, 0.01, 18, 10, 0xd6d3d1), // handles, same metal as the drawer handle
    box(0.54, 0.9, 0.03, 0.01, 18, 10, 0xd6d3d1),
  ]),

  // Furniture: gym (#36). Wall-mounted things hang on the back edge (y = 0), like the whiteboard
  obj('gym', 'gym-bench', 'Gym bench', 2, 1, [
    box(0.2, 0.36, 0.12, 0.28, 0, 9, 0x8b5a2b), // legs
    box(1.68, 0.36, 0.12, 0.28, 0, 9, 0x8b5a2b),
    box(0.32, 0.46, 1.36, 0.08, 3, 3, 0x8b5a2b), // stretcher between the legs
    box(0.05, 0.34, 1.9, 0.32, 9, 3, 0xd9a066), // plank
  ]),
  obj('gym', 'wall-hoop', 'Wall hoop', 1, 1, [
    box(0.4, 0.02, 0.2, 0.04, 30, 16, 0x6b7280), // wall plate
    box(0.46, 0.06, 0.08, 0.16, 38, 3, 0x6b7280), // arm
    box(0.1, 0.22, 0.8, 0.04, 30, 20, 0xf8fafc), // backboard
    box(0.36, 0.26, 0.28, 0.01, 33, 9, 0xdc2626), // target square
    box(0.42, 0.31, 0.16, 0.16, 24, 8, 0xe5e7eb), // net
    box(0.38, 0.27, 0.24, 0.24, 32, 2, 0xea580c), // rim
  ]),
  obj('gym', 'gym-mat', 'Gym mat', 2, 1, [
    box(0.05, 0.1, 1.9, 0.8, 0, 4, 0xdc2626), // red, to stand out on the blue Gym floor
    box(0.66, 0.1, 0.02, 0.8, 4, 1, 0x991b1b), // folds
    box(1.32, 0.1, 0.02, 0.8, 4, 1, 0x991b1b),
  ]),
  obj('gym', 'vaulting-box', 'Vaulting box', 2, 1, [
    box(0.15, 0.2, 1.7, 0.6, 0, 7, 0xb7794b),
    box(0.2, 0.22, 1.6, 0.56, 7, 7, 0xc98b5a),
    box(0.25, 0.24, 1.5, 0.52, 14, 7, 0xb7794b),
    box(0.3, 0.26, 1.4, 0.48, 21, 4, 0xe7d3b0), // leather top
  ]),
  obj('gym', 'wall-bars', 'Wall bars', 2, 1, [
    box(0.08, 0.04, 0.08, 0.08, 0, 50, 0xb7794b), // posts against the wall
    box(0.96, 0.04, 0.08, 0.08, 0, 50, 0xb7794b),
    box(1.84, 0.04, 0.08, 0.08, 0, 50, 0xb7794b),
    ...[5, 11, 17, 23, 29, 35, 41, 47].map((z) => box(0.08, 0.12, 1.84, 0.04, z, 1.5, 0xd9a066)), // rungs
  ]),
  obj('gym', 'balance-beam', 'Balance beam', 3, 1, [
    box(0.38, 0.3, 0.14, 0.4, 0, 14, 0x6b7280), // legs
    box(2.48, 0.3, 0.14, 0.4, 0, 14, 0x6b7280),
    box(0.1, 0.44, 2.8, 0.12, 14, 5, 0xd9a066),
  ]),
  obj('gym', 'scoreboard', 'Scoreboard', 2, 1, [
    box(0.1, 0.02, 1.8, 0.08, 30, 20, 0x111827),
    box(0.22, 0.1, 0.16, 0.01, 37, 10, 0xef4444), // home score
    box(0.44, 0.1, 0.16, 0.01, 37, 10, 0xef4444),
    box(0.82, 0.1, 0.36, 0.01, 42, 6, 0x22c55e), // clock
    box(1.4, 0.1, 0.16, 0.01, 37, 10, 0xfbbf24), // away score
    box(1.62, 0.1, 0.16, 0.01, 37, 10, 0xfbbf24),
    box(0.2, 0.1, 0.42, 0.01, 33, 2, 0xf8fafc), // name strips
    box(1.38, 0.1, 0.42, 0.01, 33, 2, 0xf8fafc),
  ]),
  obj('gym', 'ball-cart', 'Ball cart', 1, 1, [
    box(0.2, 0.2, 0.6, 0.6, 2, 2, 0x9ca3af), // base
    box(0.2, 0.2, 0.04, 0.04, 4, 18, 0x9ca3af), // back posts
    box(0.76, 0.2, 0.04, 0.04, 4, 18, 0x9ca3af),
    // balls, round like tree crowns: a basketball, a volleyball, a blue ball, another basketball, one on top
    ...crown(0.37, 0.37, 0.13, 4, 0xc2410c, 0xea580c, 0xfb923c),
    ...crown(0.63, 0.37, 0.13, 4, 0xd1d5db, 0xf1f5f9, 0xffffff),
    ...crown(0.37, 0.63, 0.13, 4, 0x1d4ed8, 0x2563eb, 0x60a5fa),
    ...crown(0.63, 0.63, 0.13, 4, 0xc2410c, 0xea580c, 0xfb923c),
    ...crown(0.5, 0.5, 0.13, 15.7, 0xb91c1c, 0xdc2626, 0xf87171),
    box(0.2, 0.76, 0.04, 0.04, 4, 18, 0x9ca3af), // front posts
    box(0.76, 0.76, 0.04, 0.04, 4, 18, 0x9ca3af),
  ]),

  // Furniture: dorm (#42)
  obj('dorm', 'bunk-bed', 'Bunk bed', 2, 1, [
    box(0.05, 0.1, 0.08, 0.08, 0, 52, 0x475569), // back posts
    box(1.87, 0.1, 0.08, 0.08, 0, 52, 0x475569),
    box(0.13, 0.1, 1.74, 0.8, 6, 4, 0x64748b), // lower frame and bed
    box(0.13, 0.12, 1.74, 0.72, 10, 4, 0x93c5fd),
    box(0.18, 0.2, 0.3, 0.56, 14, 2, 0xf8fafc),
    box(0.13, 0.1, 1.74, 0.8, 30, 4, 0x64748b), // upper frame and bed
    box(0.13, 0.12, 1.74, 0.72, 34, 4, 0xfca5a5),
    box(0.18, 0.2, 0.3, 0.56, 38, 2, 0xf8fafc),
    box(0.13, 0.84, 1.5, 0.04, 38, 6, 0x475569), // guard rail
    box(0.05, 0.82, 0.08, 0.08, 0, 52, 0x475569), // front posts
    box(1.87, 0.82, 0.08, 0.08, 0, 52, 0x475569),
    box(1.68, 0.9, 0.03, 0.04, 0, 34, 0x475569), // ladder
    box(1.84, 0.9, 0.03, 0.04, 0, 34, 0x475569),
    ...[8, 16, 24].map((z) => box(1.71, 0.9, 0.13, 0.04, z, 1.5, 0x475569)),
  ]),
  obj('dorm', 'single-bed', 'Single bed', 2, 1, [
    box(0.05, 0.1, 0.1, 0.8, 0, 20, 0x92400e), // headboard
    box(0.15, 0.1, 1.8, 0.8, 0, 8, 0x92400e), // frame
    box(0.15, 0.12, 1.78, 0.76, 8, 5, 0xf8fafc), // mattress
    box(0.2, 0.22, 0.35, 0.56, 13, 3, 0xf1f5f9), // pillow
    box(0.7, 0.12, 1.23, 0.76, 13, 2, 0x3b82f6), // blanket
  ]),
  obj('dorm', 'wardrobe', 'Wardrobe', 1, 1, [
    box(0.08, 0.08, 0.84, 0.6, 0, 52, 0x92400e),
    box(0.05, 0.05, 0.9, 0.66, 52, 2, 0x78350f), // top
    box(0.495, 0.68, 0.01, 0.01, 2, 48, 0x451a03), // door split
    box(0.42, 0.68, 0.03, 0.01, 24, 8, 0xd6d3d1), // handles
    box(0.55, 0.68, 0.03, 0.01, 24, 8, 0xd6d3d1),
  ]),
  obj('dorm', 'study-desk', 'Study desk', 2, 1, [
    box(0.08, 0.15, 0.06, 0.7, 0, 16, 0x92400e), // side panel
    box(1.45, 0.15, 0.45, 0.7, 0, 16, 0x78350f), // drawers
    box(1.65, 0.85, 0.06, 0.02, 11, 2, 0xd6d3d1), // drawer knobs
    box(1.65, 0.85, 0.06, 0.02, 4, 2, 0xd6d3d1),
    box(0.05, 0.12, 1.9, 0.76, 16, 2, 0xd6b38a), // top
    box(0.2, 0.2, 0.3, 0.22, 18, 3, 0xdc2626), // books
    box(0.22, 0.22, 0.26, 0.18, 21, 3, 0x2563eb),
    box(0.7, 0.42, 0.4, 0.28, 18, 1, 0xf8fafc), // notebook
    box(1.6, 0.2, 0.14, 0.14, 18, 1, 0x374151), // lamp
    box(1.65, 0.25, 0.04, 0.04, 19, 10, 0x374151),
    box(1.56, 0.2, 0.22, 0.2, 29, 4, 0xfbbf24),
  ]),
  obj('dorm', 'desk-chair', 'Desk chair', 1, 1, [
    box(0.26, 0.26, 0.08, 0.08, 0, 2, 0x111827), // wheels
    box(0.66, 0.26, 0.08, 0.08, 0, 2, 0x111827),
    box(0.26, 0.66, 0.08, 0.08, 0, 2, 0x111827),
    box(0.66, 0.66, 0.08, 0.08, 0, 2, 0x111827),
    box(0.3, 0.46, 0.4, 0.08, 2, 2, 0x4b5563), // base
    box(0.46, 0.3, 0.08, 0.4, 2, 2, 0x4b5563),
    box(0.46, 0.46, 0.08, 0.08, 4, 7, 0x9ca3af), // column
    box(0.26, 0.3, 0.48, 0.44, 11, 4, 0x14b8a6), // seat
    box(0.28, 0.22, 0.05, 0.06, 15, 17, 0x6b7280), // back frame
    box(0.67, 0.22, 0.05, 0.06, 15, 17, 0x6b7280),
    box(0.33, 0.23, 0.34, 0.04, 18, 12, 0x0f766e), // mesh
    box(0.28, 0.22, 0.44, 0.06, 32, 2, 0x6b7280),
  ]),
  obj('dorm', 'nightstand', 'Nightstand', 1, 1, [
    box(0.2, 0.2, 0.6, 0.6, 0, 16, 0x92400e),
    box(0.47, 0.8, 0.06, 0.02, 9, 2, 0xd6d3d1), // knob
    cyl(0.4, 0.35, 0.2, 0.2, 16, 2, 0x374151), // lamp
    box(0.48, 0.43, 0.04, 0.04, 18, 8, 0x374151),
    cyl(0.35, 0.3, 0.3, 0.3, 26, 7, 0xfde68a),
  ]),
  obj('dorm', 'wall-shelf', 'Wall shelf', 2, 1, [
    box(0.1, 0.02, 1.8, 0.22, 26, 1.5, 0xb7794b), // boards on the wall
    box(0.25, 0.04, 0.08, 0.18, 27.5, 8, 0xdc2626), // books
    box(0.35, 0.04, 0.07, 0.18, 27.5, 7, 0x16a34a),
    box(0.44, 0.04, 0.09, 0.18, 27.5, 9, 0x2563eb),
    box(1.2, 0.06, 0.3, 0.14, 27.5, 3, 0xf8fafc), // folded clothes
    box(0.1, 0.02, 1.8, 0.22, 38, 1.5, 0xb7794b),
    cyl(0.4, 0.06, 0.16, 0.16, 39.5, 5, 0xb45309), // plant
    cyl(0.38, 0.04, 0.2, 0.2, 44.5, 5, 0x16a34a),
    box(1.3, 0.06, 0.35, 0.14, 39.5, 6, 0x9ca3af), // box
  ]),
  obj('dorm', 'locker-row', 'Locker row', 2, 1, [
    box(0.05, 0.15, 1.9, 0.5, 0, 52, 0x0f766e),
    box(0.68, 0.65, 0.01, 0.01, 2, 48, 0x134e4a), // door splits
    box(1.32, 0.65, 0.01, 0.01, 2, 48, 0x134e4a),
    ...[0.52, 1.16, 1.8].map((x) => box(x, 0.65, 0.04, 0.01, 22, 8, 0xcbd5e1)), // handles
    ...[0.2, 0.84, 1.48].map((x) => box(x, 0.65, 0.3, 0.01, 44, 3, 0x134e4a)), // vents
  ]),
  obj('dorm', 'waste-basket', 'Waste basket', 1, 1, [
    cyl(0.35, 0.35, 0.3, 0.3, 0, 14, 0x9ca3af),
    box(0.44, 0.44, 0.12, 0.12, 14, 3, 0xf8fafc), // paper
    cyl(0.33, 0.33, 0.34, 0.34, 14, 1.5, 0x6b7280), // rim
  ]),

  obj('laundry', 'washer', 'Washer', 1, 1, [
    box(0.1, 0.15, 0.8, 0.7, 0, 24, 0xf1f5f9), // body
    box(0.1, 0.15, 0.8, 0.7, 24, 1, 0xe2e8f0), // top
    box(0.12, 0.85, 0.76, 0.012, 18.5, 4.5, 0xcbd5e1), // control panel
    box(0.68, 0.862, 0.1, 0.012, 19.5, 2.5, 0x475569), // dial
    box(0.18, 0.862, 0.2, 0.012, 20, 1.5, 0x22c55e), // display
    box(0.296, 0.85, 0.247, 0.012, 3.50, 1.86, 0x94a3b8),
    box(0.223, 0.85, 0.394, 0.012, 5.36, 1.86, 0x94a3b8),
    box(0.190, 0.85, 0.460, 0.012, 7.21, 1.86, 0x94a3b8),
    box(0.180, 0.85, 0.480, 0.012, 9.07, 1.86, 0x94a3b8),
    box(0.190, 0.85, 0.460, 0.012, 10.93, 1.86, 0x94a3b8),
    box(0.223, 0.85, 0.394, 0.012, 12.79, 1.86, 0x94a3b8),
    box(0.296, 0.85, 0.247, 0.012, 14.64, 1.86, 0x94a3b8),
    box(0.322, 0.862, 0.196, 0.012, 5.58, 1.77, 0x3b82f6),
    box(0.270, 0.862, 0.299, 0.012, 7.35, 1.77, 0x3b82f6),
    box(0.257, 0.862, 0.326, 0.012, 9.12, 1.77, 0x3b82f6),
    box(0.270, 0.862, 0.299, 0.012, 10.88, 1.77, 0x3b82f6),
    box(0.322, 0.862, 0.196, 0.012, 12.65, 1.77, 0x3b82f6),
  ]),
  obj('laundry', 'dryer', 'Dryer', 1, 1, [
    box(0.1, 0.15, 0.8, 0.7, 0, 22, 0xf1f5f9), // body
    box(0.1, 0.85, 0.8, 0.012, 0, 2.5, 0xcbd5e1), // kick plate
    box(0.1, 0.15, 0.8, 0.14, 22, 7, 0xe2e8f0), // control console at the back
    box(0.18, 0.29, 0.06, 0.012, 25, 1.5, 0xf97316), // lights
    box(0.28, 0.29, 0.06, 0.012, 25, 1.5, 0xf97316),
    box(0.62, 0.29, 0.14, 0.012, 23.5, 3.5, 0x475569), // knob
    box(0.15, 0.33, 0.7, 0.48, 22, 0.8, 0xe5e7eb), // lid
    box(0.3, 0.37, 0.4, 0.06, 22.8, 0.4, 0x94a3b8), // lint filter slot
    box(0.4, 0.76, 0.2, 0.04, 22.8, 0.6, 0x94a3b8), // lid handle
  ]),
  obj('laundry', 'laundry-desk', 'Laundry desk', 2, 1, [
    ...([[0.05, 0.12], [1.9, 0.12], [0.05, 0.83], [1.9, 0.83]] as const).map(([x, y]) => box(x, y, 0.05, 0.05, 0, 18, 0x9ca3af)), // legs
    box(0.1, 0.17, 1.8, 0.66, 4, 1.5, 0xd6d3d1), // lower shelf
    box(0.22, 0.25, 0.6, 0.5, 5.5, 8, 0x60a5fa), // baskets
    box(1.15, 0.25, 0.6, 0.5, 5.5, 8, 0xf9a8d4),
    box(0.05, 0.12, 1.9, 0.76, 18, 2, 0xf5f5f4), // top
    box(0.3, 0.3, 0.42, 0.36, 20, 2, 0xfacc15), // folded clothes
    box(0.3, 0.3, 0.42, 0.36, 22, 2, 0x86efac),
    box(0.3, 0.3, 0.42, 0.36, 24, 2, 0xf8fafc),
    box(1.2, 0.34, 0.46, 0.36, 20, 2, 0x93c5fd),
    box(1.2, 0.34, 0.46, 0.36, 22, 2, 0xfca5a5),
  ]),
  obj('laundry', 'ironing-stand', 'Ironing stand', 2, 1, [
    box(0.5, 0.28, 0.08, 0.44, 0, 1.5, 0x94a3b8), // feet
    box(1.3, 0.28, 0.08, 0.44, 0, 1.5, 0x94a3b8),
    box(0.52, 0.47, 0.04, 0.06, 1.5, 18.5, 0x94a3b8), // legs
    box(1.32, 0.47, 0.04, 0.06, 1.5, 18.5, 0x94a3b8),
    box(0.12, 0.32, 1.66, 0.36, 20, 1.5, 0x93c5fd), // board
    box(1.78, 0.37, 0.1, 0.26, 20, 1.5, 0x93c5fd), // pointed end
    box(0.04, 0.38, 0.08, 0.24, 18, 3.5, 0x94a3b8), // iron rest
    box(1.15, 0.41, 0.3, 0.18, 21.5, 2.5, 0xf8fafc), // iron
    box(1.2, 0.47, 0.16, 0.06, 24, 3, 0x0ea5e9),
  ]),
  obj('laundry', 'laundry-rack', 'Laundry rack', 2, 1, [
    box(0.12, 0.2, 0.05, 0.04, 0, 22, 0xcbd5e1), // legs at each end
    box(1.83, 0.2, 0.05, 0.04, 0, 22, 0xcbd5e1),
    box(0.12, 0.76, 0.05, 0.04, 0, 22, 0xcbd5e1),
    box(1.83, 0.76, 0.05, 0.04, 0, 22, 0xcbd5e1),
    box(0.17, 0.2, 1.66, 0.03, 22, 1.5, 0xcbd5e1), // rails
    box(0.17, 0.485, 1.66, 0.03, 22, 1.5, 0xcbd5e1),
    box(0.3, 0.48, 0.4, 0.04, 9, 13, 0x60a5fa), // towel
    box(0.85, 0.48, 0.3, 0.04, 14, 8, 0xf472b6), // shirt
    box(1.3, 0.48, 0.38, 0.04, 11, 11, 0xfacc15), // towel
    box(0.17, 0.77, 1.66, 0.03, 22, 1.5, 0xcbd5e1),
  ]),

  // Paths
  { kind: 'tile', group: 'paths', id: 'stone', name: 'Stone', color: 0xa39a90 },
  { kind: 'tile', group: 'paths', id: 'dirt', name: 'Dirt', color: 0x9a7b4f },
  { kind: 'tile', group: 'paths', id: 'deck', name: 'Wood deck', color: 0xb45309 },
  { kind: 'tile', group: 'paths', id: 'asphalt', name: 'Asphalt', color: 0x44444c },
  { kind: 'tile', group: 'paths', id: 'concrete', name: 'Concrete', color: 0xc6c6c0 },
  { kind: 'tile', group: 'paths', id: 'red-brick', name: 'Red brick', color: 0x9a3f28 },
  { kind: 'tile', group: 'paths', id: 'cobblestone', name: 'Cobblestone', color: 0x77716a },
  { kind: 'tile', group: 'paths', id: 'running-track', name: 'Running track', color: 0xcf5f3c },
  { kind: 'tile', group: 'paths', id: 'overgrown-path', name: 'Overgrown', color: 0x9a9a86 },
  { kind: 'tile', group: 'paths', id: 'crazy-paving', name: 'Crazy paving', color: 0xb9a58c },
  { kind: 'tile', group: 'paths', id: 'leafy-dirt', name: 'Leafy dirt', color: 0x9a7a52 },
  { kind: 'tile', group: 'paths', id: 'diamond-plate', name: 'Diamond plate', color: 0xa3adb8 },
  { kind: 'tile', group: 'paths', id: 'steel-grating', name: 'Steel grating', color: 0x5d646b },
  { kind: 'tile', group: 'paths', id: 'perforated-metal', name: 'Perforated metal', color: 0x858d96 },
  { kind: 'tile', group: 'paths', id: 'rusty-steel', name: 'Rusty steel', color: 0xa5521c },
  { kind: 'tile', group: 'water', id: 'canal', name: 'Canal', color: 0x2f7fb8, bank: 0xa8a29e },
  { kind: 'tile', group: 'water', id: 'stream', name: 'Stream', color: 0x3b93a8, bank: 0xc8b07a },
  // the sea (#38), painted shallow or deep: its shore slopes away under clear water into the shallows,
  // and deep water starts only where it is painted
  { kind: 'tile', group: 'water', id: 'shallow-sea', name: 'Shallow sea', color: 0x4fb8c4, bank: 0xd8c89a },
  { kind: 'tile', group: 'water', id: 'deep-sea', name: 'Deep sea', color: 0x225c94, bank: 0xd8c89a },
  // Fields (#41): each crop as two tiles, rows along x (in the tray) and along y
  ...fieldTiles,
  { kind: 'culvert', group: 'waterside', id: 'culvert', name: 'Culvert' },
  { kind: 'culvert', group: 'waterside', id: 'canal-outlet', name: 'Canal outlet', piece: 'outlet' },
  { kind: 'culvert', group: 'waterside', id: 'canal-inlet', name: 'Canal inlet', piece: 'inlet' },
  { kind: 'culvert', group: 'waterside', id: 'stream-mouth', name: 'Stream mouth', piece: 'mouth' },

  // Building: walls
  { kind: 'wall', group: 'walls', id: 'plaster', name: 'Plaster wall', color: 0xe7e5e4, floor: 'wood-floor' },
  { kind: 'wall', group: 'walls', id: 'brick', name: 'Brick wall', color: 0xb4532a, floor: 'stone-floor' },
  { kind: 'wall', group: 'walls', id: 'timber', name: 'Timber wall', color: 0xd4a373, floor: 'wood-floor' },
  {
    kind: 'wall', group: 'walls', id: 'glass', name: 'Glass wall', color: 0xbae6fd, floor: 'stone-floor',
    glass: { alpha: 0.35, frame: 0x475569 }, // paint tints the pane
  },
  { kind: 'wall', group: 'walls', id: 'pole', name: 'Pole wall', color: 0x475569, pole: { post: 0x475569, beam: 0x334155, canopy: 0x7aa2c7 } },

  // Paints: one side of a wall at a time
  ...(
    [
      ['plain', 'Plain', null],
      ['white', 'White', 0xf8fafc],
      ['cream', 'Cream', 0xfef3c7],
      ['butter', 'Butter yellow', 0xfde68a],
      ['peach', 'Peach', 0xfdba74],
      ['terracotta', 'Terracotta', 0xc2410c],
      ['rose', 'Rose', 0xfda4af],
      ['lavender', 'Lavender', 0xc4b5fd],
      ['sky', 'Sky blue', 0x93c5fd],
      ['navy', 'Navy', 0x1e3a8a],
      ['mint', 'Mint', 0x86efac],
      ['sage', 'Sage green', 0x84a98c],
      ['charcoal', 'Charcoal', 0x374151],
    ] as const
  ).map(([id, name, color]): PaintDef => ({ kind: 'paint', group: 'paints', id: `paint-${id}`, name, color })),
  // Finishes: textures that take the side's color (#11b)
  ...(
    [
      ['none', 'No finish', undefined, undefined],
      ['brushed', 'Brush painted', 'brushed', undefined],
      ['brick', 'Brickwork', 'brick', 0xa6452e],
      ['stone', 'Stonework', 'stone', 0xa8a294],
      ['block', 'Concrete block', 'block', 0xa3a3a0],
      ['wood', 'Wood panels', 'boards', 0xb07a48],
      ['wainscot', 'Wainscot', 'wainscot', undefined],
      ['tiles', 'Tiles', 'tiles', undefined],
      ['stripes', 'Striped paper', 'stripes', undefined],
      ['diamonds', 'Diamond paper', 'diamonds', undefined],
    ] as const
  ).map(([id, name, texture, natural]): PaintDef => ({
    kind: 'paint', group: 'finishes', id: `finish-${id}`, name, color: null, coat: 'finish',
    ...(texture ? { texture } : {}), ...(natural !== undefined ? { natural } : {}),
  })),

  // Fences
  fence('picket-fence', 'Picket fence', 0xf8fafc, { height: 16, post: 0xe5e7eb, rails: [5, 11], pickets: 5, panel: null }),
  fence('wooden-fence', 'Wooden fence', 0xa16207, { height: 20, post: 0x78350f, rails: [], pickets: 0, panel: { alpha: 1, thick: 0.05 } }),
  fence('metal-railing', 'Metal railing', 0x374151, { height: 14, post: 0x1f2937, rails: [3, 12], pickets: 4, panel: null }),
  fence('chain-link', 'Chain-link fence', 0x9ca3af, { height: 24, post: 0x6b7280, rails: [22], pickets: 0, panel: { alpha: 0.35, thick: 0.02 } }),
  fence('hedge-row', 'Hedge row', 0x15803d, { height: 20, post: null, rails: [], pickets: 0, panel: { alpha: 1, thick: 0.3 } }),
  fence('pillar-fence', 'Pillar fence', 0x1f2937, {
    height: 32, post: 0xd6d3d1, postSize: 0.22, rails: [14, 29], pickets: 6, panel: null,
    base: { height: 10, color: 0xa8a29e, thick: 0.16 },
  }),
  fence('rope-fence', 'Rope fence', 0xf5f0e1, {
    height: 20, post: 0xc4935c, postSize: 0.14, rails: [], pickets: 0, panel: null,
    rope: { z: 17, sag: 7, color: 0xf5f0e1 },
  }),
  fence('low-wall', 'Low brick wall', 0xb4532a, { height: 10, post: null, rails: [], pickets: 0, panel: { alpha: 1, thick: 0.16 } }),
  // (#38) a sand fence on the dunes: weathered slats on wire, low and open
  fence('dune-fence', 'Dune fence', 0xc2a578, { height: 15, post: 0x7a6a52, rails: [4, 12], pickets: 6, panel: null }),

  // Building: doors
  opening('doors', 'wooden-door', 'Wooden door', 0.25, 0.75, 0, 38, WOOD),
  opening('doors', 'painted-door', 'Painted door', 0.25, 0.75, 0, 38, { color: 0x0f766e, alpha: 1 }),
  opening('doors', 'glass-door', 'Glass door', 0.25, 0.75, 0, 40, GLASS),
  opening('doors', 'double-door', 'Double door', 0.1, 0.9, 0, 40, { color: 0x92400e, alpha: 1 }),
  ...spanning('doors', 'long-door', 'Long door', 0, 40, { color: 0x92400e, alpha: 1 }, 0.25),

  // Building: windows
  opening('windows', 'window', 'Window', 0.2, 0.8, 16, 42, GLASS),
  opening('windows', 'wide-window', 'Wide window', 0.08, 0.92, 16, 42, GLASS),
  opening('windows', 'tall-window', 'Tall window', 0.3, 0.7, 6, 48, GLASS),
  opening('windows', 'small-window', 'Small window', 0.35, 0.65, 26, 42, GLASS),
  ...spanning('windows', 'long-window', 'Long window', 14, 44, GLASS, 0.15),

  // Building: arches (open passages)
  opening('arches', 'arch', 'Arch', 0.2, 0.8, 0, 44, null),
  opening('arches', 'wide-arch', 'Wide arch', 0.05, 0.95, 0, 46, null),
  opening('arches', 'narrow-arch', 'Narrow arch', 0.32, 0.68, 0, 42, null),
  ...spanning('arches', 'long-arch', 'Long arch', 0, 46, null, 0.2),

  // Gates (openings that only go on fences)
  ...[
    opening('gates', 'garden-gate', 'Garden gate', 0.2, 0.8, 1, 14, { color: 0x92400e, alpha: 1 }),
    opening('gates', 'metal-gate', 'Metal gate', 0.15, 0.85, 0, 16, { color: 0x1f2937, alpha: 0.85 }),
    opening('gates', 'double-gate', 'Double gate', 0.05, 0.95, 0, 16, { color: 0x7c2d12, alpha: 1 }),
    opening('gates', 'fence-gap', 'Fence gap', 0.1, 0.9, 0, 30, null),
    ...spanning('gates', 'wide-gate', 'Wide gate', 0, 16, { color: 0x1f2937, alpha: 0.85 }, 0.1),
    ...spanning('gates', 'arched-gate', 'Arched gate', 0, 24, { color: 0x1f2937, alpha: 0.9 }, 0.15, {
      color: 0x1f2937, pillar: 0xd6d3d1, pillarSize: 0.2, pillarHeight: 50, spring: 42, rise: 20,
    }),
  ].map((o): OpeningDef => ({ ...o, gate: true })),

  // Flooring: wide roads (5 across; flat road surfaces that turn with R and join end to end)
  { ...flat('road', 'roads', 'wide-straight', 'Straight road', 1, WIDE, straight(WIDE)), run: true, lanes: 'wide' },
  { ...flat('road', 'roads', 'wide-dashed', '1 side dashed', 1, WIDE, straight(WIDE, 1)), run: true, lanes: 'wide' },
  { ...flat('road', 'roads', 'wide-dashed2', '2 sides dashed', 1, WIDE, straight(WIDE, 2)), run: true, lanes: 'wide' },
  flat('road', 'roads', 'wide-sharp', 'Sharp curve', wideSharp.size, wideSharp.size, wideSharp.marks, wideSharp.cells),
  flat('road', 'roads', 'wide-gentle', 'Gentle curve', wideGentle.size, wideGentle.size, wideGentle.marks, wideGentle.cells),
  flat('road', 'roads', 'wide-t', 'T-junction', WIDE, WIDE, junction(WIDE, WIDE, true)),
  flat('road', 'roads', 'wide-cross', 'Crossroads', WIDE, WIDE, junction(WIDE, WIDE, false)),
  flat('road', 'roads', 'wide-end', 'Road end', 1, WIDE, roadEnd(WIDE, 0.8)),

  // Flooring: medium roads (3 across; named narrow before #31, so their ids still say narrow)
  { ...flat('road', 'narrow', 'narrow-straight', 'Medium road', 1, NARROW, straight(NARROW)), run: true, lanes: 'medium' },
  { ...flat('road', 'narrow', 'narrow-dashed', 'Medium, 1 dashed', 1, NARROW, straight(NARROW, 1)), run: true, lanes: 'medium' },
  { ...flat('road', 'narrow', 'narrow-dashed2', 'Medium, 2 dashed', 1, NARROW, straight(NARROW, 2)), run: true, lanes: 'medium' },
  flat('road', 'narrow', 'narrow-sharp', 'Medium bend', narrowSharp.size, narrowSharp.size, narrowSharp.marks, narrowSharp.cells),
  flat('road', 'narrow', 'narrow-gentle', 'Medium curve', narrowGentle.size, narrowGentle.size, narrowGentle.marks, narrowGentle.cells),
  flat('road', 'narrow', 'narrow-t', 'Medium T', NARROW, NARROW, junction(NARROW, NARROW, true)),
  flat('road', 'narrow', 'narrow-cross', 'Medium cross', NARROW, NARROW, junction(NARROW, NARROW, false)),
  flat('road', 'narrow', 'narrow-end', 'Medium end', 1, NARROW, roadEnd(NARROW, 0.6)),


  // Flooring: narrow roads (2 across, edge lines only) and their links to medium roads (#31)
  { ...flat('road', 'small', 'small-straight', 'Narrow road', 1, SMALL, straight(SMALL)), run: true, lanes: 'narrow' },
  { ...flat('road', 'small', 'small-dashed', 'Narrow, 1 dashed', 1, SMALL, straight(SMALL, 1)), run: true, lanes: 'narrow' },
  { ...flat('road', 'small', 'small-dashed2', 'Narrow, 2 dashed', 1, SMALL, straight(SMALL, 2)), run: true, lanes: 'narrow' },
  flat('road', 'small', 'small-corner', 'Narrow corner', smallCorner.size, smallCorner.size, smallCorner.marks, smallCorner.cells),
  flat('road', 'small', 'small-sharp', 'Narrow bend', smallBend.size, smallBend.size, smallBend.marks, smallBend.cells),
  flat('road', 'small', 'small-gentle', 'Narrow curve', smallCurve.size, smallCurve.size, smallCurve.marks, smallCurve.cells),
  flat('road', 'small', 'small-t', 'Narrow T', SMALL, SMALL, junction(SMALL, SMALL, true)),
  flat('road', 'small', 'small-cross', 'Narrow cross', SMALL, SMALL, junction(SMALL, SMALL, false)),
  flat('road', 'small', 'small-end', 'Narrow end', 1, SMALL, roadEnd(SMALL, 0.7)),
  // Flooring: dirt roads (2 across), joined to paved narrow roads by Dirt to paved (#31)
  { ...flat('road', 'dirtroad', 'dirt-straight', 'Dirt road', 1, SMALL, dirtStraight), run: true },
  flat('road', 'dirtroad', 'dirt-corner', 'Dirt corner', dirtCorner.size, dirtCorner.size, dirtCorner.marks, dirtCorner.cells),
  flat('road', 'dirtroad', 'dirt-sharp', 'Dirt bend', dirtBend.size, dirtBend.size, dirtBend.marks, dirtBend.cells),
  flat('road', 'dirtroad', 'dirt-gentle', 'Dirt curve', dirtGentle.size, dirtGentle.size, dirtGentle.marks, dirtGentle.cells),
  flat('road', 'dirtroad', 'dirt-t', 'Dirt T', SMALL, SMALL, dirtJunction(false)),
  flat('road', 'dirtroad', 'dirt-cross', 'Dirt cross', SMALL, SMALL, dirtJunction(true)),
  flat('road', 'dirtroad', 'dirt-end', 'Dirt end', 1, SMALL, dirtEnd(0.7)),
  flat('road', 'dirtroad', 'dirt-paved', 'Dirt to paved', 1, SMALL, dirtToPaved),
  // Medium roads' links to wide roads, in the Medium roads tab (#31b; their ids say narrow, from before
  // the rename). A medium road ending into the side of a wide one: the wide road runs along x, the
  // medium road leaves through +y; and the other way round, a wide road ending into a medium one
  flat('road', 'narrow', 'link-narrow-t', 'Medium T wide', NARROW, WIDE, junction(NARROW, WIDE, true)),
  flat('road', 'narrow', 'link-wide-t', 'Wide T medium', WIDE, NARROW, junction(WIDE, NARROW, true)),
  // a medium road crossing a wide one: the wide road along x, the medium one along y
  flat('road', 'narrow', 'link-cross', 'Medium crossing', NARROW, WIDE, junction(NARROW, WIDE, false)),
  // a straight piece where both sides taper in, from 5 across at x = 0 to 3 across at x = 3
  flat('road', 'narrow', 'link-taper', 'Wide to medium', 3, WIDE, [
    { pts: [[0, 0], [3, 1], [3, 4], [0, 5]], color: ASPHALT },
    { pts: [[0, EDGE[0]], [3, 1 + EDGE[0]], [3, 1 + EDGE[1]], [0, EDGE[1]]], color: ROAD_LINE },
    { pts: [[0, 5 - EDGE[1]], [3, 4 - EDGE[1]], [3, 4 - EDGE[0]], [0, 5 - EDGE[0]]], color: ROAD_LINE },
    ...[0, 1, 2].map((x) => rectMark(x + 0.25, 2.5 - LINE / 2, x + 0.75, 2.5 + LINE / 2, ROAD_LINE)),
  ]),
  // a tight turn that narrows as it goes: in wide at x = 0, out medium through y = 5 (a right turn);
  // the left turn is its mirror image, out through y = 0
  flat('road', 'narrow', 'link-turn-right', 'Right to medium', NARROW, WIDE, wideTurn.marks, wideTurn.cells),
  flat('road', 'narrow', 'link-turn-left', 'Left to medium', NARROW, WIDE, wideTurn.marks.map(mirrorY(WIDE)),
    wideTurn.cells.map((c) => ({ x: c.x, y: WIDE - 1 - c.y }))),
  // Narrow roads' links, in the Narrow roads tab (#31b): a narrow road only tees into the side of a wide
  // one (across the whole road, or its near side only); with medium roads it tees both ways, crosses,
  // and narrows straight or round a turn
  flat('road', 'small', 'small-t-wide', 'Narrow T wide', SMALL, WIDE, junction(SMALL, WIDE, true)),
  // the same T joining only the near side of the wide road: its far lane line and the two solid lines of
  // its middle row run straight through, so traffic turns in and out of the near side only
  flat('road', 'small', 'small-t-wide-half', 'Narrow T 1 side', SMALL, WIDE, [
    ...junction(SMALL, WIDE, true),
    ...laneLines(WIDE).filter(({ at }) => at < 4).flatMap(({ at, dashed }) =>
      [0, 1].map((x) => (dashed ? rectMark(x + 0.25, at - LINE / 2, x + 0.75, at + LINE / 2, ROAD_LINE) : rectMark(x, at - LINE / 2, x + 1, at + LINE / 2, ROAD_LINE)))),
  ]),
  flat('road', 'small', 'small-t-medium', 'Narrow T medium', SMALL, NARROW, junction(SMALL, NARROW, true)),
  flat('road', 'small', 'medium-t-small', 'Medium T narrow', NARROW, SMALL, junction(NARROW, SMALL, true)),
  flat('road', 'small', 'small-cross-medium', 'Narrow crossing', SMALL, NARROW, junction(SMALL, NARROW, false)),
  flat('road', 'small', 'small-taper', 'Medium to narrow', 2, NARROW, narrowing),
  flat('road', 'small', 'small-turn-right', 'Right to narrow', SMALL, NARROW, mediumTurn.marks, mediumTurn.cells),
  flat('road', 'small', 'small-turn-left', 'Left to narrow', SMALL, NARROW, mediumTurn.marks.map(mirrorY(NARROW)),
    mediumTurn.cells.map((c) => ({ x: c.x, y: NARROW - 1 - c.y }))),

  // Flooring: bus bay, its own tab since #31b. Built in pieces beside a road (on the road's dashed side,
  // the bay's y = 0): an opening that tapers out over 4 tiles, as many 1-tile middles as needed, and a
  // closing that tapers back in. The Bus stop box (Markings) is painted in it
  flat('road', 'busbay', 'bay-start', 'Bus bay opening', 4, 2, [
    { pts: [[0, 0], [4, 0], [4, 2]], color: ASPHALT },
    segMark(0.5, 0.04, 3.96, 1.78, LINE, ROAD_LINE),
  ], [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 2, y: 1 }, { x: 3, y: 1 }]),
  { ...flat('road', 'busbay', 'bay-middle', 'Bus bay middle', 1, 2, [rectMark(0, 0, 1, 2, ASPHALT), rectMark(0, 1.74, 1, 1.82, ROAD_LINE)]), run: true },
  flat('road', 'busbay', 'bay-end', 'Bus bay closing', 4, 2, [
    { pts: [[0, 0], [4, 0], [0, 2]], color: ASPHALT },
    segMark(0.04, 1.78, 3.5, 0.04, LINE, ROAD_LINE),
  ], [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]),

  // Flooring: markings (paint laid over roads or paths)
  // zebra crossings, one tile deep: bars along the traffic, spread across a wide or a narrow road.
  // Each clears the lane lines under it (asphalt between the edge lines) so the bars read cleanly; a
  // median it crosses shows a paved refuge instead of its planting
  { ...flat('marking', 'markings', 'crosswalk', 'Crosswalk', 1, WIDE, [
    rectMark(0, 0.3, 1, WIDE - 0.3, ASPHALT),
    ...Array.from({ length: 10 }, (_, i) => rectMark(0.1, 0.4 + 0.45 * i, 0.9, 0.65 + 0.45 * i, ROAD_LINE)),
  ]), refuge: true },
  { ...flat('marking', 'markings', 'crosswalk-narrow', 'Medium crosswalk', 1, NARROW, [
    rectMark(0, 0.3, 1, NARROW - 0.3, ASPHALT),
    ...Array.from({ length: 5 }, (_, i) => rectMark(0.1, 0.45 + 0.45 * i, 0.9, 0.7 + 0.45 * i, ROAD_LINE)),
  ]), refuge: true },
  // on a 2-wide narrow road (#56): three bars centered between the edge lines (a narrow road has no
  // lane lines to clear, and no middle row, so no median refuge)
  flat('marking', 'markings', 'crosswalk-small', 'Narrow crosswalk', 1, SMALL, [
    rectMark(0, 0.3, 1, SMALL - 0.3, ASPHALT),
    ...Array.from({ length: 3 }, (_, i) => rectMark(0.1, 0.425 + 0.45 * i, 0.9, 0.675 + 0.45 * i, ROAD_LINE)),
  ]),
  // a median strip, one tile at a time: a curb around a planting bed that joins its neighbors like a
  // canal does, rounding off wherever it ends. Drag it along the middle of a wide road; plant trees on it
  { kind: 'object', group: 'markings', id: 'median', name: 'Median strip', w: 1, h: 1, parts: [], marks: [], layer: 'median', smart: 'median' },
  // lane arrows, pointing along +x in a 3 by 1 row (#40): drawn by `arrowMarks` in the size that fits
  // what they lie on; these marks are the off-road look
  { ...flat('marking', 'markings', 'arrow-straight', 'Straight arrow', 3, 1, arrowMarks('straight', 'off')), arrow: 'straight' },
  { ...flat('marking', 'markings', 'arrow-left', 'Left turn arrow', 3, 1, arrowMarks('left', 'off')), arrow: 'left' },
  { ...flat('marking', 'markings', 'arrow-right', 'Right turn arrow', 3, 1, arrowMarks('right', 'off')), arrow: 'right' },
  // a car bay, open at +y: half-width side lines, so bays side by side share one full line
  flat('marking', 'markings', 'car-bay', 'Car bay', 2, 4, [
    rectMark(0, 0, 0.06, 4, ROAD_LINE),
    rectMark(1.94, 0, 2, 4, ROAD_LINE),
    rectMark(0, 0, 2, 0.08, ROAD_LINE),
    rectMark(0.85, 0.6, 1.15, 0.7, ROAD_LINE), // a wheel stop line near the back
  ]),
  // a truck loading bay, open at +y: yellow side and back lines, a hatched keep-clear strip at the
  // dock end and an arrow pointing in, for backing up to the dock
  // a bus stop box for a bus bay (#31c): a yellow outline 3 long inside the bay's lane, with BUS in
  // block letters reading along it, their tops toward the bay's y = 0 side (the road)
  flat('marking', 'busbay', 'bus-box', 'Bus stop box', 3, 2, busBox),
  flat('marking', 'markings', 'loading-bay', 'Loading bay', 4, 8, [
    rectMark(0, 0, 0.1, 8, BAY_YELLOW),
    rectMark(3.9, 0, 4, 8, BAY_YELLOW),
    rectMark(0, 0, 4, 0.1, BAY_YELLOW),
    rectMark(0.1, 1.4, 3.9, 1.5, BAY_YELLOW),
    ...Array.from({ length: 8 }, (_, i): Mark => ({
      pts: [[0.3 + i * 0.45, 0.2], [0.55 + i * 0.45, 0.2], [0.35 + i * 0.45, 1.3], [0.1 + i * 0.45, 1.3]],
      color: BAY_YELLOW,
    })).filter((m) => m.pts.every(([x]) => x <= 3.85)),
    rectMark(1.92, 3.2, 2.08, 6, BAY_YELLOW),
    { pts: [[2, 2.4], [2.6, 3.3], [1.4, 3.3]], color: BAY_YELLOW },
  ]),

  ...COURTS,

  // Building: floors
  { kind: 'tile', group: 'floors', id: 'wood-floor', name: 'Wood floor', color: 0xd6b38a },
  { kind: 'tile', group: 'floors', id: 'stone-floor', name: 'Stone floor', color: 0xcbd5e1 },
  { kind: 'tile', group: 'floors', id: 'carpet', name: 'Carpet', color: 0x9f1239 },
  // A floor for every kind of room: wood for offices and halls, hard floors for classrooms and
  // corridors, tile and stone for toilets and lobbies, epoxy for labs, rubber for the gym
  { kind: 'tile', group: 'floors', id: 'light-oak', name: 'Light oak', color: 0xeccb96 },
  { kind: 'tile', group: 'floors', id: 'dark-wood', name: 'Dark wood', color: 0x7f4f27 },
  { kind: 'tile', group: 'floors', id: 'linoleum', name: 'Linoleum', color: 0xb5c7ae },
  { kind: 'tile', group: 'floors', id: 'white-tile', name: 'White tile', color: 0xf3f6f9 },
  { kind: 'tile', group: 'floors', id: 'marble', name: 'Marble', color: 0xece2cf },
  { kind: 'tile', group: 'floors', id: 'terrazzo', name: 'Terrazzo', color: 0xd9b8a8 },
  { kind: 'tile', group: 'floors', id: 'epoxy', name: 'Epoxy', color: 0x8fb3ad },
  { kind: 'tile', group: 'floors', id: 'gym-floor', name: 'Gym floor', color: 0x3e6db0 },
  { kind: 'tile', group: 'floors', id: 'blue-carpet', name: 'Blue carpet', color: 0x253f7a },
  { kind: 'tile', group: 'floors', id: 'grey-carpet', name: 'Grey carpet', color: 0x5f6b80 },
  // sports floors (#33), colors chosen by measured distance from every floor, path, water and terrain
  { kind: 'tile', group: 'floors', id: 'court-blue', name: 'Court blue', color: 0x3966bf },
  { kind: 'tile', group: 'floors', id: 'court-green', name: 'Court green', color: 0x5a9f80 },
  { kind: 'tile', group: 'floors', id: 'court-red', name: 'Court red', color: 0xc0504a },
  { kind: 'tile', group: 'floors', id: 'court-yellow', name: 'Court yellow', color: 0xd6a033 },
  { kind: 'tile', group: 'floors', id: 'mowed-grass', name: 'Mowed grass', color: 0x5fa04a, stripe: 0x4f8c3d },
  { kind: 'tile', group: 'floors', id: 'turf-grass', name: 'Turf grass light', color: 0x34a865 },
  { kind: 'tile', group: 'floors', id: 'turf-grass-dark', name: 'Turf grass dark', color: 0x1a9060 },

  // Terrain, one tab per biome (#43; a stopgap until #30 settles categories). `grass` is the eraser:
  // painting it takes the terrain away, so the tile is plain grass again.
  { kind: 'terrain', group: 'terrain-grassland', id: 'grass', name: 'Grass', color: 0x3a7d44 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'lush-grass', name: 'Lush grass', color: 0x2c6834 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'turf', name: 'Turf', color: 0x529e48 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'meadow', name: 'Meadow', color: 0x709240 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'flowery-grass', name: 'Flowery grass', color: 0x4a8a46, specks: [0xf4f1ea, 0xf2c94c, 0xe98fb5, 0xb69ae8] },
  // 'dirt' is the Dirt path tile, so the terrain keeps its own id
  { kind: 'terrain', group: 'terrain-grassland', id: 'soil-dirt', name: 'Soil', color: 0x7a5536 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'mulch', name: 'Mulch', color: 0x5b3a24 },
  { kind: 'terrain', group: 'terrain-grassland', id: 'terrain-gravel', name: 'Gravel', color: 0xb09c70 },
  { kind: 'terrain', group: 'terrain-woodland', id: 'forest-floor', name: 'Forest floor', color: 0x463822, specks: [0x8a5a2a, 0x6a7a34, 0xa06a32] },
  { kind: 'terrain', group: 'terrain-woodland', id: 'bluebells', name: 'Bluebells', color: 0x4a5a88, specks: [0x3f7a3a, 0x8a8ae0, 0x4f8a44] },
  { kind: 'terrain', group: 'terrain-desert', id: 'terrain-sand', name: 'Sand', color: 0xf0d77a },
  { kind: 'terrain', group: 'terrain-desert', id: 'red-sand', name: 'Red sand', color: 0xe0866a },
  { kind: 'terrain', group: 'terrain-desert', id: 'cracked-earth', name: 'Cracked earth', color: 0xd9b679, specks: [0x8f7350] },
  { kind: 'terrain', group: 'terrain-savanna', id: 'savanna-grass', name: 'Savanna grass', color: 0xbfae5a, specks: [0xd9bf6a, 0xa8863a] },
  { kind: 'terrain', group: 'terrain-savanna', id: 'dry-grass', name: 'Dry grass', color: 0x96974e },
  { kind: 'terrain', group: 'terrain-savanna', id: 'clay', name: 'Clay', color: 0xb8613a },
  { kind: 'terrain', group: 'terrain-tropical', id: 'jungle-floor', name: 'Jungle floor', color: 0x2e4a24, specks: [0x5b7a2e, 0x7a5a2e] },
  { kind: 'terrain', group: 'terrain-tropical', id: 'leaf-litter', name: 'Leaf litter', color: 0x97592a, specks: [0xc08040, 0x6a8a34, 0xa04a2a] },
  { kind: 'terrain', group: 'terrain-wetland', id: 'marsh-grass', name: 'Marsh grass', color: 0x66804e, specks: [0x8aa066] },
  { kind: 'terrain', group: 'terrain-wetland', id: 'mud', name: 'Mud', color: 0x66543e },
  { kind: 'terrain', group: 'terrain-wetland', id: 'peat', name: 'Peat', color: 0x3a2f27 },
  { kind: 'terrain', group: 'terrain-wetland', id: 'moss', name: 'Moss', color: 0x3e6c54 },
  { kind: 'terrain', group: 'terrain-coastal', id: 'wet-sand', name: 'Wet sand', color: 0x7f7558, specks: [0xf4efe6] },
  { kind: 'terrain', group: 'terrain-coastal', id: 'pebbles', name: 'Pebbles', color: 0x827684, specks: [0xd6d2cc, 0x5f6468] },
  { kind: 'terrain', group: 'terrain-coastal', id: 'dune-grass', name: 'Dune grass', color: 0xe8d48f, specks: [0x8aa04a, 0x6f8a3a] },
  { kind: 'terrain', group: 'terrain-cold', id: 'snow', name: 'Snow', color: 0xe4edff },
  { kind: 'terrain', group: 'terrain-cold', id: 'frost', name: 'Frost', color: 0xc2d8d2, specks: [0xe6eeee] },
  { kind: 'terrain', group: 'terrain-cold', id: 'ice', name: 'Ice', color: 0xb8e2f2, specks: [0xe8f6fb] },
  { kind: 'terrain', group: 'terrain-alpine', id: 'alpine-meadow', name: 'Alpine meadow', color: 0x93b04c, specks: [0xffffff, 0x9a7ad8] },
  { kind: 'terrain', group: 'terrain-alpine', id: 'scree', name: 'Scree', color: 0xc9bfa8, specks: [0x7c7366] },
  { kind: 'terrain', group: 'terrain-alpine', id: 'bare-rock', name: 'Bare rock', color: 0x5a5552, specks: [0x5a5653, 0x8f8a85] },
];

// Gravel and sand used to be path tiles. Saves and blueprints that still hold them get terrain instead.
export const TILE_TO_TERRAIN: Readonly<Record<string, string>> = { gravel: 'terrain-gravel', sand: 'terrain-sand' };

export const CATALOG: readonly CatalogItem[] = ITEMS;

const BY_ID: ReadonlyMap<string, CatalogItem> = new Map(CATALOG.map((i) => [i.id, i]));

export const getItem = (id: string): CatalogItem => {
  const item = BY_ID.get(id);
  if (!item) throw new Error(`Unknown catalog item: ${id}`);
  return item;
};

const getOfKind = <K extends CatalogItem['kind']>(kind: K, id: string): Extract<CatalogItem, { kind: K }> => {
  const item = getItem(id);
  if (item.kind !== kind) throw new Error(`${id} is a ${item.kind}, expected ${kind}`);
  return item as Extract<CatalogItem, { kind: K }>;
};

export const getObjectDef = (id: string) => getOfKind('object', id);
export const getTileDef = (id: string) => getOfKind('tile', id);
export const getTerrainDef = (id: string) => getOfKind('terrain', id);
export const isTerrain = (id: string): boolean => BY_ID.get(id)?.kind === 'terrain';
export const isWaterTile = (id: string): boolean => getTileDef(id).bank !== undefined;
// Water that sinks into the ground picture (terrainField.ts) instead of a stone-walled box like the canal:
// the stream, and the sea (#38), which is drawn the same way and joins a stream where a mouth opens it
export const isSea = (id: string | undefined): boolean => id === 'shallow-sea' || id === 'deep-sea';
export const isGroundWater = (id: string | undefined): boolean => id === 'stream' || isSea(id);

// Things that float sit down at the water's surface when they are on water (#17); on land they stand
// on the ground as before. The footbridge spans at ground level, so it does not float.
const FLOATING: ReadonlySet<string> = new Set([
  'lily-pads', 'reeds', 'stepping-stones', 'rowboat', 'duck', 'white-duck', 'yellow-duck',
  // (#38) boats, the buoy, and breakwaters, which stand in the water up to their middles
  'swan-boat', 'pedal-boat', 'banana-boat', 'kayak', 'canoe', 'sailboat', 'jet-ski', 'paddle-board', 'buoy',
  'tetrapods', 'armour-rocks', 'groyne', 'seawall',
]);
export const floats = (id: string): boolean => FLOATING.has(id);
export const getWallStyle = (id: string) => getOfKind('wall', id);
export const getPaint = (id: string) => getOfKind('paint', id);
export const isFinish = (id: string): boolean => getItem(id).kind === 'paint' && getPaint(id).coat === 'finish';
// The finishes of the first build of #11b were paints with a fixed color. Older saves and blueprints that
// hold one read it as that finish plus the closest paint (null: Plain)
export const OLD_FINISHES: Readonly<Record<string, readonly [string, string | null]>> = {
  'paint-brushed': ['finish-brushed', null],
  'paint-red-brick': ['finish-brick', null],
  'paint-white-brick': ['finish-brick', 'paint-white'],
  'paint-stonework': ['finish-stone', null],
  'paint-block': ['finish-block', null],
  'paint-wood': ['finish-wood', null],
  'paint-wainscot': ['finish-wainscot', 'paint-cream'],
  'paint-tiles': ['finish-tiles', 'paint-white'],
  'paint-stripes': ['finish-stripes', 'paint-sage'],
  'paint-diamonds': ['finish-diamonds', 'paint-rose'],
};
// Walls take paint (on glass it tints the pane); fences do not
export const isPaintable = (styleId: string): boolean => getWallStyle(styleId).fence === undefined && getWallStyle(styleId).pole === undefined;
export const isPole = (styleId: string): boolean => getWallStyle(styleId).pole !== undefined;
export const isFence = (styleId: string): boolean => getWallStyle(styleId).fence !== undefined;
export const getOpeningDef = (id: string) => getOfKind('opening', id);


// Span pieces are placed through their parent item, so they never show in the tray
export const isPiece = (item: CatalogItem): boolean =>
  (item.kind === 'opening' && item.parent !== undefined) || (item.kind === 'tile' && item.field?.rows === 'y');

// Fields (#41): the tile a crop paints for a build facing (rows along x for 0 and 2, along y for 1 and
// 3), and the same crop with its rows the other way (what a quarter turn makes of it). Anything else
// stays as it is.
const fieldOf = (id: string) => {
  const item = BY_ID.get(id);
  return item?.kind === 'tile' ? item.field : undefined;
};
export const isField = (id: string): boolean => fieldOf(id) !== undefined;
export const fieldAcross = (id: string): string => fieldOf(id)?.pair ?? id;
export const fieldFor = (id: string, rotation: number): string => {
  const f = fieldOf(id);
  if (!f) return id;
  return (f.rows === 'x') === (rotation % 2 === 0) ? id : f.pair;
};
export const fieldRows = (id: string): 'x' | 'y' | undefined => fieldOf(id)?.rows;

export const itemsIn = (group: GroupId): readonly CatalogItem[] =>
  CATALOG.filter((i) => i.group === group && !isPiece(i));

// The tray item a placed opening belongs to (the parent for a span piece)
export const trayItemOf = (id: string): string => {
  const item = getItem(id);
  if (item.kind === 'tile' && item.field?.rows === 'y') return item.field.pair;
  return item.kind === 'opening' && item.parent ? item.parent : id;
};

export const swatchOf = (item: CatalogItem): number => {
  switch (item.kind) {
    case 'object':
      return item.parts.at(-1)?.color ?? 0xffffff;
    case 'tile':
    case 'terrain':
    case 'wall':
      return item.color;
    case 'opening':
      return item.fill?.color ?? 0x94a3b8;
    case 'culvert':
      return 0x57534e;
    case 'paint':
      return item.color ?? 0xe7e5e4;
  }
};

// Rotation swaps the footprint axes. Parts are transposed to match
// (a mirror across the diagonal, which reads as a turn for these symmetric objects).
// ===== Rotation =====
// Objects face one of four ways: quarter turns clockwise seen from above (north to east to south to west).
// Turns are plain data: each part's box turns about the footprint, and odd turns swap the footprint.
export type Rotation = 0 | 1 | 2 | 3;
export const turn = (r: Rotation, by: number): Rotation => ((((r + by) % 4) + 4) % 4) as Rotation;

export const footprintOf = (def: ObjectDef, r: Rotation) => (r % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h });

// One part turned r quarter turns inside a W by H footprint
const turnPart = (p: Part, W: number, H: number, r: Rotation): Part => {
  switch (r) {
    case 0:
      return p;
    case 1:
      return { ...p, dx: H - p.dy - p.h, dy: p.dx, w: p.h, h: p.w };
    case 2:
      return { ...p, dx: W - p.dx - p.w, dy: H - p.dy - p.h };
    case 3:
      return { ...p, dx: p.dy, dy: W - p.dx - p.w, w: p.h, h: p.w };
  }
};

// Draw order for parts after a turn. Parts are written back to front and bottom to top for the
// unturned object; once turned, each pair of parts that overlaps on screen is ordered again as 3D
// boxes (behind first, then lower first), and boxes that truly intersect keep the written order.
// A topological order over those rules, visiting in written order so ties keep the author's intent.
const boxOf = (p: Part): Box => ({ x: p.dx, y: p.dy, w: p.w, h: p.h, z: p.z, height: p.height });
export const orderParts = (parts: readonly Part[]): readonly Part[] => {
  const indexed = parts.map((part, i) => ({ part, i, box: boxOf(part) }));
  // boxes that intersect (a seat set inside its arms) keep the written order
  const before = (a: (typeof indexed)[number], b: (typeof indexed)[number]): boolean =>
    boxDrawsBefore(a.box, b.box) ?? a.i < b.i;
  const done = new Set<number>();
  const visiting = new Set<number>();
  const out: Part[] = [];
  const visit = (n: (typeof indexed)[number]): void => {
    if (done.has(n.i) || visiting.has(n.i)) return;
    visiting.add(n.i);
    indexed.forEach((m) => m !== n && before(m, n) && visit(m));
    visiting.delete(n.i);
    done.add(n.i);
    out.push(n.part);
  };
  indexed.forEach(visit);
  return out;
};

// A point of a mark turned r quarter turns inside a W by H footprint (the same turn as parts)
const turnPoint = ([x, y]: MarkPoint, W: number, H: number, r: Rotation): MarkPoint => {
  switch (r) {
    case 0:
      return [x, y];
    case 1:
      return [H - y, x];
    case 2:
      return [W - x, H - y];
    case 3:
      return [y, W - x];
  }
};

const turnedMarks = new Map<string, readonly Mark[]>();
// A piece's marks turned to a facing. A lane arrow may be given its paint and how far to slide across
// its row (in its own unturned y), to sit in the middle of a lane (#40)
export const marksOf = (def: ObjectDef, r: Rotation, paint?: ArrowPaint, shift = 0): readonly Mark[] => {
  if (!def.marks) return [];
  const own = def.arrow && paint ? arrowMarks(def.arrow, paint) : def.marks;
  const key = `${def.id}:${r}:${def.arrow && paint ? paint : ''}:${shift}`;
  const cached = turnedMarks.get(key);
  if (cached) return cached;
  const marks = own.map((m) => ({ ...m, pts: m.pts.map(([x, y]) => turnPoint([x, y + shift], def.w, def.h, r)) }));
  turnedMarks.set(key, marks);
  return marks;
};

// The cells an object stands on, in the world: its whole footprint unless it lists its cells
const turnedCells = new Map<string, readonly Cell[] | null>();
const ownCells = (def: ObjectDef, r: Rotation): readonly Cell[] | null => {
  const key = `${def.id}:${r}`;
  const cached = turnedCells.get(key);
  if (cached !== undefined) return cached;
  // a cell turns like a 1 by 1 part
  const cells = def.cells?.map((c) => turnPart({ shape: 'box', dx: c.x, dy: c.y, w: 1, h: 1, z: 0, height: 0, color: 0 }, def.w, def.h, r)).map((p) => ({ x: p.dx, y: p.dy })) ?? null;
  turnedCells.set(key, cells);
  return cells;
};
type Placed = Readonly<{ defId: string; rotation: Rotation; x: number; y: number; w: number; h: number }>;
export const occupiedCells = (p: Placed): readonly Cell[] => {
  const own = ownCells(getObjectDef(p.defId), p.rotation);
  return own
    ? own.map((c) => ({ x: p.x + c.x, y: p.y + c.y }))
    : Array.from({ length: p.w * p.h }, (_, i) => ({ x: p.x + (i % p.w), y: p.y + Math.floor(i / p.w) }));
};
export const isFlat = (defId: string): boolean => getObjectDef(defId).marks !== undefined;
export const isSmart = (defId: string): boolean => getObjectDef(defId).smart !== undefined;
export const isRun = (defId: string): boolean => getObjectDef(defId).run === true;
// The layer an object lives in: a ground layer for flat pieces, null for things that stand
export const layerOf = (defId: string): GroundLayer | null => getObjectDef(defId).layer ?? null;

// Turned and ordered parts, worked out once per object and direction
const turnedParts = new Map<string, readonly Part[]>();
// afloat: the look on water, for an item that has one (a duck)
export const partsOf = (def: ObjectDef, r: Rotation, afloat = false): readonly Part[] => {
  const water = afloat && def.afloat !== undefined;
  const key = `${def.id}:${r}${water ? ':afloat' : ''}`;
  const cached = turnedParts.get(key);
  if (cached) return cached;
  const parts = orderParts((water ? def.afloat! : def.parts).map((p) => turnPart(p, def.w, def.h, r)));
  turnedParts.set(key, parts);
  return parts;
};

// The catalog item for a culvert edge by its stored kind
export const culvertItemOf = (piece: CulvertPiece | undefined): string =>
  piece === 'outlet' ? 'canal-outlet' : piece === 'inlet' ? 'canal-inlet' : piece === 'mouth' ? 'stream-mouth' : 'culvert';
