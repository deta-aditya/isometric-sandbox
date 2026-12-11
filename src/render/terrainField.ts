// The terrain look as plain numbers: a grid of terrain kinds turns into the pixels of a chunk picture.
// No Pixi here, so it runs (and is tested) in node.
//
// Each tile has one terrain (the map's ground when none). At any point on the ground, every terrain gets
// a weight: its share of the tiles around the point, counted with a Gaussian falloff (a blur of "this
// tile is that terrain"), raised to a power. The color is the weighted mix. Deep inside a patch one
// terrain has all the weight; a tile with other terrains around it only gets part of it, so lone tiles
// and thin paths read softer than a well-surrounded patch, and every border is a gradient. Terrains
// blend straight into each other, corners come out round, and there is no stacking order to get wrong.

import { INLET_RAISE, STREAM_DEPTH, TILE_H } from '../config';

export const TERRAIN_PX = 8; // pixels per tile in a chunk picture
// A chunk with a stream near is drawn finer, so the water's edge stays crisp up close. Only the last
// pass runs at this size: the terrain blend and the stream's depth are worked out at TERRAIN_PX and read
// smoothly between their pixels.
export const STREAM_PX = 16;
// tiles per chunk side: small enough that a stroke near a stream (which switches its chunk to finer
// detail) or a brush step redraws and re-sends little (#53b)
export const CHUNK = 16;
const SIGMA = 0.8; // spread of the Gaussian, in tiles: how far a tile's color reaches
export const REACH = 3; // tiles beyond which a tile's share is too small to count (about 3.75 sigma)
// The weights are raised to the power 1.5 (w * sqrt(w)): higher is crisper, 1 is a plain average
const SPECK_DENSITY = 0.07; // share of a fully flowery pixel that is a speck

// ===== The stream =====
// A stream sinks into the ground as a gentle bed: its field (a blur of its tiles plus a slow wobble)
// gives a depth, the edge slopes from the ground around through damp earth with a few pebbles into
// shallow water, then deeper and darker water in the middle. The picture is warped so each point shows
// where a lowered surface would really appear on screen: a surface lowered by z pixels shows z / TILE_H
// tiles further along both +x and +y, so the far bank's slope faces the camera and the near bank's
// tucks away behind its rim.
const STREAM_SIGMA = 0.62;
const WOBBLE = 0.13; // how far the edge wanders (in field units)
const WOBBLE_SCALE = 0.8; // how slowly it wanders (per tile)
const SINK = STREAM_DEPTH / TILE_H;
const BANK_END = 0.72; // depth where the slope gives way to water
const EARTH = [126, 98, 66] as const, WET = [96, 80, 58] as const, PEBBLE = [138, 128, 114] as const;
const SHALLOW = [59, 147, 168] as const, DEEP = [40, 120, 140] as const;
// ===== The sea (#38) =====
// The sea is painted shallow or deep. Its water is level, lowered as far as a stream's (so a stream runs
// into it at the same level), with only a short damp slope down to it on the land side. What slopes is
// the sand under the water: from the shoreline it falls away for SLOPE tiles, showing through the clear
// water less and less, into the shallows' turquoise; painted deep water darkens to deep blue only past
// that slope, so every shore ends in shallows. The distances behind this (to the shoreline, and into
// the deep water) are kept per half tile with the grid, so most of the sea is a cheap look-up rather
// than the stream's samples, and the open sea is drawn at the coarser size.
const SEA_SHALLOW = [78, 186, 196] as const, SEA_DEEP = [30, 88, 146] as const, FOAM = [234, 242, 238] as const;
const SLOPE = 4; // tiles from the shoreline to the shallows' floor
const DEEP_RAMP = 1.5; // tiles into painted deep water before it is fully deep
const SEA_BANK = 0.5; // the damp slope down to the water on the land side, in tiles
const SEA_REACH = 6; // how far the distances are kept (past SLOPE + DEEP_RAMP)
// The sea's depth at a signed distance from the shoreline (below 0 on land): a short bank, then level water
const seaDepth = (s: number): number => {
  if (s <= -SEA_BANK) return 0;
  if (s < 0) {
    const t = 1 + s / SEA_BANK;
    return BANK_END * t * t * (3 - 2 * t);
  }
  return BANK_END + (1 - BANK_END) * Math.min(1, s / 0.1);
};
// The shoreline wanders a little off the tiles' edges
const shoreWobble = (qx: number, qy: number): number => (valueNoise(qx * 0.9 + 7.1, qy * 0.9 + 2.3) - 0.5) * 0.22;
// The sea's water at a signed distance s from the shoreline and deep into painted deep water, over
// ground the color under (seen through the clear water near the shore). Fixed per place, so it matches
// across chunks and picture sizes.
// (into seaOut, which it returns: it runs for most pixels of the sea, so it makes no arrays of its own)
const seaOut: [number, number, number] = [0, 0, 0];
// (shore: how much the shore shows at all, its clear water and foam; less where a stream runs in)
const seaWater = (s: number, deep: number, under: readonly number[], qx: number, qy: number, shore = 1): [number, number, number] => {
  const t = s <= 0 ? 0 : s >= SLOPE ? 1 : s / SLOPE, slope = t * (2 - t);
  const clear = (1 - t) * 0.75 * shore; // how much of the sand shows through: less and less, evenly down the slope
  let dd = 0;
  if (deep > 0 && slope > 0) {
    const dw = Math.min(1, deep / DEEP_RAMP);
    // (deep water drifts a little in color, so it is not one flat blue)
    const n = valueNoise(qx * 0.21 + 17.3, qy * 0.21 + 5.1) - 0.5;
    dd = Math.max(0, Math.min(1, dw * dw * (3 - 2 * dw) * slope * slope * (1 + n * 0.5)));
  }
  const k = 1 + (valueNoise(qx * 0.9 + 3.7, qy * 0.9 + 11.2) - 0.5) * 0.05;
  const foam = s < 0.1 ? (1 - Math.max(0, s) / 0.1) ** 1.5 * 0.75 * shore : 0;
  for (let c = 0; c < 3; c++) {
    const w = (SEA_SHALLOW[c]! + (SEA_DEEP[c]! - SEA_SHALLOW[c]!) * dd) * k;
    // the damp sand under the water, from the ground's own color
    const sand = (under[c]! + (WET[c]! - under[c]!) * 0.3) * 0.62;
    const v = w + (sand - w) * clear;
    seaOut[c] = v + (FOAM[c]! - v) * foam;
  }
  return seaOut;
};

const streamDepth = (f: number): number => {
  const t = Math.max(0, Math.min(1, (f - 0.14) / 0.6));
  return t * t * (3 - 2 * t);
};
// Smooth value noise in [0, 1], fixed per place
const valueNoise = (x: number, y: number): number => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (a: number, b: number) => hash(a, b);
  const top = h(i, j) + (h(i + 1, j) - h(i, j)) * sx, bottom = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * sx;
  return top + (bottom - top) * sy;
};

// No entry: the map's own ground
export const GROUND_KIND = -1;
export type TerrainLook = Readonly<{ color: number; specks?: readonly number[] }>;
// kinds[y * w + x] is an index into the looks, or GROUND_KIND
// stream[y * w + x] is 1 where a stream tile lies, 2 shallow sea, 3 deep sea; pins[y * w + x] marks the
// sides of a stream tile that have stonework on them (a culvert's headwall, a canal outlet or inlet): 1
// west, 2 north, 4 east, 8 south. The stream is flattened against them: its water reaches straight up to
// the stone. 64 and 128 mark a bar on the tile's west or north edge: a stream meets the sea there with no
// mouth, so a thin strip of land stays between them; 256 marks a sea tile past a stream mouth, which the
// stream's own field counts as stream, so its channel runs on into the sea.
// sea holds the sea's distances (see seaField), or null with no sea on the map.
export type TerrainGrid = Readonly<{ w: number; h: number; kinds: Int16Array; stream: Uint8Array; pins: Uint16Array; sea: SeaField | null }>;
// side 'pool' marks a tile whose water is deep right across (inside a culvert), easing off around it
// side 'raise' marks an inlet's tile: the stream's water is lowered less near it, rising to the inlet
export type StreamPin = Readonly<{ x: number; y: number; side: 'west' | 'north' | 'east' | 'south' | 'pool' | 'raise' | 'bar-west' | 'bar-north' | 'mouth' }>;
const PIN_BIT = { west: 1, north: 2, east: 4, south: 8, pool: 16, raise: 32, 'bar-west': 64, 'bar-north': 128, mouth: 256 } as const;

// The sea's distances, at every half tile (corners, edge middles and middles of tiles) over the sea's
// box and SEA_REACH around it: dist, signed, from the shoreline (the edges between sea and other tiles;
// above 0 in the sea), and deep, how far into painted deep water. Exact Euclidean distances to the
// tiles' squares (Felzenszwalb and Huttenlocher's transform, rows then columns), read between the half
// tiles. Off the map the edge tiles carry on.
export type SeaField = Readonly<{ x0: number; y0: number; gw: number; gh: number; dist: Float32Array; deep: Float32Array }>;
const BIG = 1e20;
// squared distances to the nearest site (where f is 0) along one line, into d
const line = (f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void => {
  let k = 0;
  v[0] = 0; z[0] = -BIG; z[1] = BIG;
  for (let q = 1; q < n; q++) {
    let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    while (s <= z[k]!) {
      k--;
      s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    }
    k++;
    v[k] = q; z[k] = s; z[k + 1] = BIG;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    d[q] = (q - v[k]!) ** 2 + f[v[k]!]!;
  }
};
// distances (in half tiles) from every point to the nearest site
const transform = (site: Uint8Array, gw: number, gh: number): Float32Array => {
  const n = Math.max(gw, gh);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const tmp = new Float64Array(gw * gh);
  for (let x = 0; x < gw; x++) {
    for (let y = 0; y < gh; y++) f[y] = site[y * gw + x] ? 0 : BIG;
    line(f, gh, d, v, z);
    for (let y = 0; y < gh; y++) tmp[y * gw + x] = d[y]!;
  }
  const out = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) f[x] = tmp[y * gw + x]!;
    line(f, gw, d, v, z);
    for (let x = 0; x < gw; x++) out[y * gw + x] = Math.sqrt(d[x]!);
  }
  return out;
};
// three passes of a 1-2-1 blur along each axis (ends held)
const soften = (a: Float32Array, gw: number, gh: number): void => {
  const t = new Float32Array(Math.max(gw, gh));
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) t[x] = a[y * gw + x]!;
      for (let x = 1; x < gw - 1; x++) a[y * gw + x] = (t[x - 1]! + 2 * t[x]! + t[x + 1]!) / 4;
    }
    for (let x = 0; x < gw; x++) {
      for (let y = 0; y < gh; y++) t[y] = a[y * gw + x]!;
      for (let y = 1; y < gh - 1; y++) a[y * gw + x] = (t[y - 1]! + 2 * t[y]! + t[y + 1]!) / 4;
    }
  }
};
const seaField = (stream: Uint8Array, w: number, h: number): SeaField | null => {
  let [sx0, sy0, sx1, sy1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (stream[y * w + x]! >= 2) { sx0 = Math.min(sx0, x); sy0 = Math.min(sy0, y); sx1 = Math.max(sx1, x + 1); sy1 = Math.max(sy1, y + 1); }
  if (sx0 === Infinity) return null;
  const x0 = sx0 - SEA_REACH, y0 = sy0 - SEA_REACH, bw = sx1 - sx0 + 2 * SEA_REACH, bh = sy1 - sy0 + 2 * SEA_REACH;
  const gw = 2 * bw + 1, gh = 2 * bh + 1;
  const code = (tx: number, ty: number) => stream[Math.min(h - 1, Math.max(0, ty)) * w + Math.min(w - 1, Math.max(0, tx))]!;
  const land = new Uint8Array(gw * gh), sea = new Uint8Array(gw * gh), shallow = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      // the tiles whose squares hold this point (1 for a middle, 2 for an edge, 4 for a corner)
      const txs = i % 2 ? [(i - 1) / 2] : [i / 2 - 1, i / 2], tys = j % 2 ? [(j - 1) / 2] : [j / 2 - 1, j / 2];
      for (const ty of tys)
        for (const tx of txs) {
          const k = code(x0 + tx, y0 + ty);
          if (k >= 2) sea[j * gw + i] = 1; else land[j * gw + i] = 1;
          if (k !== 3) shallow[j * gw + i] = 1;
        }
    }
  const toLand = transform(land, gw, gh), toSea = transform(sea, gw, gh), toShallow = transform(shallow, gw, gh);
  const dist = new Float32Array(gw * gh), deep = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) {
    dist[i] = Math.min(SEA_REACH, toLand[i]! > 0 ? toLand[i]! / 2 : -toSea[i]! / 2);
    deep[i] = Math.min(SEA_REACH, toShallow[i]! / 2);
  }
  // softened a little (about 0.6 of a tile), so a shore laid in steps of tiles reads as a curving one; a
  // straight shore stays where it is
  soften(dist, gw, gh);
  soften(deep, gw, gh);
  return { x0, y0, gw, gh, dist, deep };
};
// One of the sea's distances at a point, read between the half tiles (past its box: as at its edge)
const seaRead = (f: SeaField, arr: Float32Array, qx: number, qy: number): number => {
  const u = Math.min(f.gw - 1, Math.max(0, (qx - f.x0) * 2)), v = Math.min(f.gh - 1, Math.max(0, (qy - f.y0) * 2));
  const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(f.gw - 1, i0 + 1), j1 = Math.min(f.gh - 1, j0 + 1);
  const fu = u - i0, fv = v - j0;
  const a = arr[j0 * f.gw + i0]! + (arr[j0 * f.gw + i1]! - arr[j0 * f.gw + i0]!) * fu;
  const b = arr[j1 * f.gw + i0]! + (arr[j1 * f.gw + i1]! - arr[j1 * f.gw + i0]!) * fu;
  return a + (b - a) * fv;
};
// the signed distance from the shoreline (with its wobble) and the distance into deep water at a point
const shoreAt = (g: TerrainGrid, qx: number, qy: number): number => (g.sea ? seaRead(g.sea, g.sea.dist, qx, qy) + shoreWobble(qx, qy) : -SEA_REACH);
const deepAt = (g: TerrainGrid, qx: number, qy: number): number => (g.sea ? seaRead(g.sea, g.sea.deep, qx, qy) : 0);

export const terrainGrid = (
  cells: readonly Readonly<{ x: number; y: number; defId: string }>[],
  w: number,
  h: number,
  kindOf: (defId: string) => number,
  streams: readonly Readonly<{ x: number; y: number; defId?: string }>[] = [],
  streamPins: readonly StreamPin[] = [],
): TerrainGrid => {
  const kinds = new Int16Array(w * h).fill(GROUND_KIND);
  cells.forEach((c) => {
    if (c.x >= 0 && c.y >= 0 && c.x < w && c.y < h) kinds[c.y * w + c.x] = kindOf(c.defId);
  });
  const stream = new Uint8Array(w * h);
  streams.forEach((c) => {
    if (c.x >= 0 && c.y >= 0 && c.x < w && c.y < h) stream[c.y * w + c.x] = c.defId === 'deep-sea' ? 3 : c.defId === 'shallow-sea' ? 2 : 1;
  });
  const pins = new Uint16Array(w * h);
  streamPins.forEach((p) => {
    if (p.x >= 0 && p.y >= 0 && p.x < w && p.y < h) pins[p.y * w + p.x]! |= PIN_BIT[p.side];
  });
  return { w, h, kinds, stream, pins, sea: seaField(stream, w, h) };
};

// Off the map, a stream (or the sea) at the edge carries on, like terrain
const waterAt = (g: TerrainGrid, x: number, y: number): number => g.stream[Math.min(g.h - 1, Math.max(0, y)) * g.w + Math.min(g.w - 1, Math.max(0, x))]!;
const streamAt = (g: TerrainGrid, x: number, y: number): boolean => waterAt(g, x, y) > 0;
const seaAt = (g: TerrainGrid, x: number, y: number): boolean => waterAt(g, x, y) >= 2;
// what the stream's own field counts as water: streams, and a sea tile past a stream mouth
const channelAt = (g: TerrainGrid, x: number, y: number): boolean => {
  const i = Math.min(g.h - 1, Math.max(0, y)) * g.w + Math.min(g.w - 1, Math.max(0, x));
  return g.stream[i] === 1 || (g.pins[i]! & 256) !== 0;
};
// (a stream or the sea)
export const anyStream = (g: TerrainGrid, x0: number, y0: number, x1: number, y1: number): boolean => {
  for (let y = Math.max(0, y0); y < Math.min(g.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(g.w, x1); x++) if (g.stream[y * g.w + x]! > 0) return true;
  return false;
};
// Anything near the rectangle (by margin) that needs the stream's samples: a stream, stonework, a bar or
// a mouth, or a stretch of shore (a sea tile beside another)
const busyNear = (g: TerrainGrid, x0: number, y0: number, cw: number, ch: number, margin: number, shore: number): boolean => {
  for (let y = Math.max(0, y0 - margin); y < Math.min(g.h, y0 + ch + margin); y++)
    for (let x = Math.max(0, x0 - margin); x < Math.min(g.w, x0 + cw + margin); x++) {
      const i = y * g.w + x;
      if (g.stream[i] === 1 || g.pins[i] !== 0) return true;
    }
  for (let y = y0 - shore; y < y0 + ch + shore; y++)
    for (let x = x0 - shore; x < x0 + cw + shore; x++) {
      const sea = seaAt(g, x, y);
      if (sea !== seaAt(g, x + 1, y) || sea !== seaAt(g, x, y + 1) || sea !== seaAt(g, x + 1, y + 1) || sea !== seaAt(g, x - 1, y + 1)) return true;
    }
  return false;
};
// A tile of quiet sea: sea all around it, with nothing near that the stream's samples would change. Its
// water is level, so each pixel shows the point a whole sink up and to the left, and its color is just
// the sea's there.
// (sea all around is enough for its shore: the point a sink up and to the left stays half a tile from
// any land, past the shoreline's bank, wobble and foam)
const quietSea = (g: TerrainGrid, x: number, y: number): boolean => {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!seaAt(g, x + dx, y + dy)) return false;
  return !busyNear(g, x, y, 1, 1, REACH, 0);
};

// Off the map, the edge's own terrain carries on (so a patch at the edge does not fade to the ground there)
const kindAt = (g: TerrainGrid, x: number, y: number): number =>
  g.kinds[Math.min(g.h - 1, Math.max(0, y)) * g.w + Math.min(g.w - 1, Math.max(0, x))]!;

// Whether any tile in the rectangle (clipped to the map) has terrain other than the ground
export const anyTerrain = (g: TerrainGrid, x0: number, y0: number, x1: number, y1: number): boolean => {
  for (let y = Math.max(0, y0); y < Math.min(g.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(g.w, x1); x++) if (g.kinds[y * g.w + x] !== GROUND_KIND) return true;
  return false;
};

// Whether two grids differ anywhere in the rectangle
export const differs = (a: TerrainGrid, b: TerrainGrid, x0: number, y0: number, x1: number, y1: number): boolean => {
  if (a.w !== b.w || a.h !== b.h) return true;
  for (let y = Math.max(0, y0); y < Math.min(a.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(a.w, x1); x++) {
      const i = y * a.w + x;
      if (a.kinds[i] !== b.kinds[i] || a.stream[i] !== b.stream[i] || a.pins[i] !== b.pins[i]) return true;
    }
  return false;
};

// The box of tiles (x0, y0 to x1, y1, ends exclusive) whose kind, stream or pins differ between two grids
// of the same size within a range, or null when none do
export const changedBox = (a: TerrainGrid, b: TerrainGrid, x0: number, y0: number, x1: number, y1: number) => {
  let [bx0, by0, bx1, by1] = [Infinity, Infinity, -Infinity, -Infinity];
  let sea = false; // (whether any of them is or was sea, which reaches further: SEA_INFLUENCE)
  for (let y = Math.max(0, y0); y < Math.min(a.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(a.w, x1); x++) {
      const i = y * a.w + x;
      if (a.kinds[i] === b.kinds[i] && a.stream[i] === b.stream[i] && a.pins[i] === b.pins[i]) continue;
      bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1);
      sea ||= a.stream[i]! >= 2 || b.stream[i]! >= 2;
    }
  return bx0 === Infinity ? null : { x0: bx0, y0: by0, x1: bx1, y1: by1, sea };
};
// How far a changed tile can change the picture around it, in tiles: the terrain blend reaches 3, a
// stream's blur 2 plus its lowering 1, a pool 1.5 and an inlet's rise 2 (plus its lowering)
// (the sea reaches further, SEA_INFLUENCE: a sea tile changes the sand's slope under the water for SLOPE
// tiles around it, plus the lowering and the shoreline's wobble)
export const INFLUENCE = 4;
export const SEA_INFLUENCE = SLOPE + 2;

// The normal distribution's cumulative function (Abramowitz and Stegun 7.1.26, error under 1.5e-7)
const phi = (x: number): number => {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * (1 + (x >= 0 ? e : -e));
};
// How much of a Gaussian centered at p falls on the tile from t to t + 1 (along one axis)
const share = (p: number, t: number, sigma = SIGMA): number => phi((t + 1 - p) / sigma) - phi((t - p) / sigma);

// The quiet sea's colors on a lattice of points (LATTICE a tile) covering the lowered points of the
// rectangle (x0, y0, cw by ch), each pixel then read between them: its colors change only slowly, over
// tiles, so this is a few thousand look-ups a chunk instead of one a pixel. The lattice is the world's,
// so pictures side by side (and coarse or fine) agree. ground gives the ground's color at a point.
const LATTICE = 4;
type SeaLattice = Readonly<{ i0: number; j0: number; n: number; m: number; c: Float32Array }>;
const seaLattice = (g: TerrainGrid, x0: number, y0: number, cw: number, ch: number, ground: (qx: number, qy: number) => readonly number[]): SeaLattice => {
  const i0 = Math.floor((x0 - SINK) * LATTICE), j0 = Math.floor((y0 - SINK) * LATTICE);
  const n = Math.ceil((x0 + cw - SINK) * LATTICE) - i0 + 1, m = Math.ceil((y0 + ch - SINK) * LATTICE) - j0 + 1;
  const c = new Float32Array(n * m * 3);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const qx = (i0 + i) / LATTICE, qy = (j0 + j) / LATTICE;
      const v = seaWater(shoreAt(g, qx, qy), deepAt(g, qx, qy), ground(qx, qy), qx, qy);
      c[(j * n + i) * 3] = v[0]; c[(j * n + i) * 3 + 1] = v[1]; c[(j * n + i) * 3 + 2] = v[2];
    }
  return { i0, j0, n, m, c };
};
const latticeOut: [number, number, number] = [0, 0, 0];
const latticeRgb = (L: SeaLattice, qx: number, qy: number): [number, number, number] => {
  const u = Math.min(L.n - 1, Math.max(0, qx * LATTICE - L.i0)), v = Math.min(L.m - 1, Math.max(0, qy * LATTICE - L.j0));
  const a = Math.min(L.n - 2, Math.floor(u)), b = Math.min(L.m - 2, Math.floor(v)), fu = u - a, fv = v - b;
  for (let k = 0; k < 3; k++) {
    const top = L.c[(b * L.n + a) * 3 + k]! + (L.c[(b * L.n + a + 1) * 3 + k]! - L.c[(b * L.n + a) * 3 + k]!) * fu;
    const bottom = L.c[((b + 1) * L.n + a) * 3 + k]! + (L.c[((b + 1) * L.n + a + 1) * 3 + k]! - L.c[((b + 1) * L.n + a) * 3 + k]!) * fu;
    latticeOut[k] = top + (bottom - top) * fv;
  }
  return latticeOut;
};

// A color read smoothly from a picture of the rectangle (x0, y0) at P pixels per tile (clamped to it)
const readRgb = (pic: Uint8ClampedArray, pw: number, ph: number, x0: number, y0: number, P: number, qx: number, qy: number): [number, number, number] => {
  const u = Math.min(pw - 1, Math.max(0, (qx - x0) * P - 0.5)), v = Math.min(ph - 1, Math.max(0, (qy - y0) * P - 0.5));
  const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(pw - 1, i0 + 1), j1 = Math.min(ph - 1, j0 + 1);
  const fu = u - i0, fv = v - j0;
  const out: [number, number, number] = [0, 0, 0];
  for (let n = 0; n < 3; n++) {
    const a = pic[(j0 * pw + i0) * 4 + n]! + (pic[(j0 * pw + i1) * 4 + n]! - pic[(j0 * pw + i0) * 4 + n]!) * fu;
    const b = pic[(j1 * pw + i0) * 4 + n]! + (pic[(j1 * pw + i1) * 4 + n]! - pic[(j1 * pw + i0) * 4 + n]!) * fu;
    out[n] = a + (b - a) * fv;
  }
  return out;
};

// A fixed pseudo-random number in [0, 1) per pixel of the whole map, so specks stay put across chunks
const hash = (x: number, y: number): number => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// The picture of one chunk (chunk column cx, row cy): RGBA, (cw * px) by (ch * px), where cw and ch are
// the chunk's tiles clipped to the map and px is chunkPx (STREAM_PX near a stream, else TERRAIN_PX)
export const chunkSize = (g: TerrainGrid, cx: number, cy: number) => ({
  cw: Math.max(0, Math.min(CHUNK, g.w - cx * CHUNK)),
  ch: Math.max(0, Math.min(CHUNK, g.h - cy * CHUNK)),
});

export const chunkPx = (g: TerrainGrid, cx: number, cy: number): number => {
  const { cw, ch } = chunkSize(g, cx, cy);
  const [x0, y0] = [cx * CHUNK, cy * CHUNK];
  // (open sea, away from any shore, stays at the coarser size: it is a smooth color look-up there)
  return busyNear(g, x0, y0, cw, ch, REACH + 1, 2) ? STREAM_PX : TERRAIN_PX;
};

export const chunkPixels = (g: TerrainGrid, cx: number, cy: number, looks: readonly TerrainLook[], ground: TerrainLook): Uint8ClampedArray<ArrayBuffer> => {
  const { cw, ch } = chunkSize(g, cx, cy);
  return regionPixels(g, cx * CHUNK, cy * CHUNK, cw, ch, chunkPx(g, cx, cy), looks, ground);
};

// The picture of any rectangle of tiles (x0, y0, cw by ch) at P pixels per tile: exactly the pixels the
// whole chunk's picture has there, so a changed part of a chunk can be redrawn on its own. P is the
// chunk's own size (chunkPx), so a part of a stream chunk is worked out the stream's way even where no
// stream is near that part.
export const regionPixels = (
  g: TerrainGrid, x0: number, y0: number, cw: number, ch: number, P: number,
  looks: readonly TerrainLook[], ground: TerrainLook,
): Uint8ClampedArray<ArrayBuffer> => {
  const pw = cw * P, ph = ch * P;
  const out = new Uint8ClampedArray(pw * ph * 4);
  const lookOf = (k: number): TerrainLook => (k === GROUND_KIND ? ground : looks[k]!);
  const rgb = (k: number): readonly [number, number, number] => {
    const c = lookOf(k).color;
    return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  };
  // (by kind, the ground first: an array, as this is read for every share of every blended pixel)
  const colors: (readonly [number, number, number])[] = [];
  const colorOf = (k: number) => colors[k + 1] ?? (colors[k + 1] = rgb(k));
  const put = (i: number, r: number, gr: number, b: number) => {
    out[i] = r; out[i + 1] = gr; out[i + 2] = b; out[i + 3] = 255;
  };
  // A stream sinks: each pixel shows a lowered point up to half a tile up and to the left of it, so a
  // chunk with a stream near is worked out over one more tile on those sides (M), then the stream pass
  // writes the chunk's own pixels. Without a stream near, the extended picture is the chunk itself.
  const near = P === STREAM_PX;
  // (and one more tile on the other sides, so smooth reads near the edge never run out of picture: a part
  // of a chunk then comes out exactly as the whole chunk has it)
  const M = near ? 1 : 0;
  const ex0 = x0 - M, ey0 = y0 - M, ecw = cw + 2 * M, ech = ch + 2 * M, epw = ecw * TERRAIN_PX, eph = ech * TERRAIN_PX;
  const ext = near ? new Uint8ClampedArray(epw * eph * 4) : out;
  const putE = (i: number, r: number, gr: number, b: number) => {
    ext[i] = r; ext[i + 1] = gr; ext[i + 2] = b; ext[i + 3] = 255;
  };

  // For each pixel row and column: the tiles within reach and each one's share along that axis
  const spans = (n: number, origin: number, sigma: number, reach: number, perTile = TERRAIN_PX) =>
    Array.from({ length: n * perTile }, (_, i) => {
      const p = origin + (i + 0.5) / perTile;
      const parts: [number, number][] = [];
      for (let t = Math.floor(p) - reach; t <= Math.floor(p) + reach; t++) {
        const o = share(p, t, sigma);
        if (o > 1e-4) parts.push([t, o]);
      }
      return parts;
    });
  const xs = spans(ecw, ex0, SIGMA, REACH), ys = spans(ech, ey0, SIGMA, REACH);
  // the terrains within one pixel's reach and their shares (at most 7 by 7 tiles, so small arrays)
  const wk = new Int16Array(49), wv = new Float64Array(49);
  let wn = 0;
  const add = (kk: number, v: number) => {
    for (let j = 0; j < wn; j++) if (wk[j] === kk) { wv[j]! += v; return; }
    wk[wn] = kk; wv[wn] = v; wn++;
  };

  for (let ty = 0; ty < ech; ty++)
    for (let tx = 0; tx < ecw; tx++) {
      const gx = ex0 + tx, gy = ey0 + ty;
      const k = kindAt(g, gx, gy);
      // a tile with only its own terrain within reach is one flat color (most tiles)
      let uniform = true;
      for (let dy = -REACH; dy <= REACH && uniform; dy++) for (let dx = -REACH; dx <= REACH; dx++) if (kindAt(g, gx + dx, gy + dy) !== k) { uniform = false; break; }
      const specks = lookOf(k).specks;
      if (uniform && !specks) {
        const c = colorOf(k);
        for (let py = ty * TERRAIN_PX; py < (ty + 1) * TERRAIN_PX; py++)
          for (let px = tx * TERRAIN_PX; px < (tx + 1) * TERRAIN_PX; px++) putE((py * epw + px) * 4, c[0], c[1], c[2]);
        continue;
      }
      for (let py = ty * TERRAIN_PX; py < (ty + 1) * TERRAIN_PX; py++)
        for (let px = tx * TERRAIN_PX; px < (tx + 1) * TERRAIN_PX; px++) {
          const i = (py * epw + px) * 4;
          wn = 0;
          if (uniform) add(k, 1);
          else
            for (const [yy, oy] of ys[py]!) for (const [xx, ox] of xs[px]!) add(kindAt(g, xx, yy), ox * oy);
          let r = 0, gr = 0, b = 0, total = 0;
          let speckWeight = 0, speckKind: number | null = null;
          for (let j = 0; j < wn; j++) {
            const kk = wk[j]!, w = wv[j]!;
            const s = w * Math.sqrt(w); // the weight to the power 1.5
            const c = colorOf(kk);
            r += c[0] * s; gr += c[1] * s; b += c[2] * s; total += s;
            if (lookOf(kk).specks && w > speckWeight) { speckWeight = w; speckKind = kk; }
          }
          r /= total; gr /= total; b /= total;
          // specks: a few pixels take a flower color, more of them the more of the terrain is there
          if (speckKind !== null) {
            const wx = ex0 * TERRAIN_PX + px, wy = ey0 * TERRAIN_PX + py;
            const part = (speckWeight * Math.sqrt(speckWeight)) / total;
            if (hash(wx, wy) < SPECK_DENSITY * part) {
              const list = lookOf(speckKind).specks!;
              const c = list[Math.floor(hash(wy, wx) * list.length)]!;
              r = (c >> 16) & 255; gr = (c >> 8) & 255; b = c & 255;
            }
          }
          putE(i, r, gr, b);
        }
    }
  if (!near) {
    // the open sea at the coarser size: quiet sea everywhere it lies (no shore near, or the chunk would be
    // finer), each pixel the sea's color at the point a sink up and to the left, over the ground there
    if (g.sea && anyStream(g, x0, y0, x0 + cw, y0 + ch)) {
      const under = out.slice();
      const L = seaLattice(g, x0, y0, cw, ch, (qx, qy) => readRgb(under, pw, ph, x0, y0, P, qx, qy));
      for (let ty = 0; ty < ch; ty++)
        for (let tx = 0; tx < cw; tx++) {
          if (!seaAt(g, x0 + tx, y0 + ty)) continue;
          for (let py = ty * P; py < (ty + 1) * P; py++)
            for (let px = tx * P; px < (tx + 1) * P; px++) {
              const c = latticeRgb(L, x0 + (px + 0.5) / P - SINK, y0 + (py + 0.5) / P - SINK);
              put((py * pw + px) * 4, c[0], c[1], c[2]);
            }
        }
    }
    return out;
  }

  // ===== The stream pass =====
  // The stream's own field at every pixel of the extended picture: a blur of its tiles plus a gentle
  // wobble, so its edge wanders instead of following the tiles. Its depth comes from the field.
  // (worked out at the picture's own finer size, so the water's edge has no kinks where coarse pixels meet)
  const fw = ecw * P, fh = ech * P;
  const sxs = spans(ecw, ex0, STREAM_SIGMA, 2, P), sys = spans(ech, ey0, STREAM_SIGMA, 2, P);
  // the strips of water pinned against stonework near this chunk (0.6 of a tile in from the pinned side)
  const strips: [number, number, number, number][] = [], bars: [number, number, number, number][] = [], dry: [number, number, number, number][] = [], pools: [number, number][] = [], raises: [number, number][] = [];
  // (gathered from 3 tiles around: a pool reaches 1.5 tiles and an inlet's rise 2)
  for (let y = Math.max(0, ey0 - 3); y < Math.min(g.h, ey0 + ech + 3); y++)
    for (let x = Math.max(0, ex0 - 3); x < Math.min(g.w, ex0 + ecw + 3); x++) {
      const bits = g.pins[y * g.w + x]!;
      if (bits & 1) strips.push([x, y, x + 0.6, y + 1]);
      if (bits & 2) strips.push([x, y, x + 1, y + 0.6]);
      if (bits & 4) strips.push([x + 0.4, y, x + 1, y + 1]);
      if (bits & 8) strips.push([x, y + 0.4, x + 1, y + 1]);
      if (bits & 16) pools.push([x, y]);
      if (bits & 32) raises.push([x, y]);
      if (bits & 64) bars.push([x, y, x, y + 1]);
      if (bits & 128) bars.push([x, y, x + 1, y]);
      // and the ground on the other side of the stonework stays level: no bank slopes down past a wall
      if (bits & 1) dry.push([x - 1, y, x, y + 1]);
      if (bits & 2) dry.push([x, y - 1, x + 1, y]);
      if (bits & 4) dry.push([x + 1, y, x + 2, y + 1]);
      if (bits & 8) dry.push([x, y + 1, x + 1, y + 2]);
    }
  // the blur in two passes: first along x for every tile row in reach, then those rows down y
  const ry0 = ey0 - 3, rows = ech + 6;
  const across = new Float32Array(rows * fw);
  for (let r = 0; r < rows; r++)
    for (let px = 0; px < fw; px++) {
      let sum = 0;
      for (const [xx, ox] of sxs[px]!) if (channelAt(g, xx, ry0 + r)) sum += ox;
      across[r * fw + px] = sum;
    }
  const field = new Float32Array(fw * fh);
  // (the bars' caps on the field, kept apart too: the sea's own depth, which does not come from the field,
  // is held under them as well)
  const caps = new Float32Array(bars.length ? fw * fh : 0).fill(2);
  // Most tiles need none of this: with no water within the blur's reach the field is too low to sink,
  // and with only water within it (and no stonework or bar near) it is deep right across; either way
  // the depth comes out the same as worked out in full (0, or 1). 0 dry, 1 deep, 2 worked out. (This is
  // the stream's field alone; dryOf marks the tiles with no water of any kind within reach.)
  const plainOf = new Uint8Array(ecw * ech), dryOf = new Uint8Array(ecw * ech);
  for (let ty = 0; ty < ech; ty++)
    for (let tx = 0; tx < ecw; tx++) {
      const gx = ex0 + tx, gy = ey0 + ty;
      let any = false, all = true, pinned = false, wetNear = false;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const k = channelAt(g, gx + dx, gy + dy);
          any ||= k; all &&= k;
          // (the sea's bank reaches only into the tiles beside it)
          wetNear ||= waterAt(g, gx + dx, gy + dy) === 1 || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && seaAt(g, gx + dx, gy + dy));
        }
      dryOf[ty * ecw + tx] = wetNear ? 0 : 1;
      for (let dy = -3; dy <= 3 && !pinned; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const x = gx + dx, y = gy + dy;
          if (x >= 0 && y >= 0 && x < g.w && y < g.h && g.pins[y * g.w + x] !== 0) { pinned = true; break; }
        }
      plainOf[ty * ecw + tx] = pinned ? 2 : !any ? 0 : all ? 1 : 2;
    }
  for (let py = 0; py < fh; py++)
    for (let px = 0; px < fw; px++) {
      const plain = plainOf[Math.floor(py / P) * ecw + Math.floor(px / P)]!;
      if (plain < 2) {
        field[py * fw + px] = plain;
        continue;
      }
      let f = 0;
      for (const [yy, oy] of sys[py]!) f += oy * across[(yy - ry0) * fw + px]!;
      const wx = ex0 + (px + 0.5) / P, wy = ey0 + (py + 0.5) / P;
      let wobble = (valueNoise(wx * WOBBLE_SCALE, wy * WOBBLE_SCALE) - 0.5) * WOBBLE;
      // near stonework the edge is straight: the wobble fades out, and the strip itself is deep water
      for (const [x0s, y0s, x1s, y1s] of strips) {
        const d = Math.hypot(Math.max(x0s - wx, 0, wx - x1s), Math.max(y0s - wy, 0, wy - y1s));
        if (d === 0) f = Math.max(f, 1.05);
        if (d < 1.2) wobble *= 1 - (1 - d / 1.2) ** 2;
      }
      // a pool: deep across its tile, easing back to the stream's own depth over a tile and a half (only
      // on the stream's own tiles, so it never spreads onto the land around)
      if (pools.length && streamAt(g, Math.floor(wx), Math.floor(wy))) for (const [px0, py0] of pools) {
        const d = Math.hypot(Math.max(px0 - wx, 0, wx - px0 - 1), Math.max(py0 - wy, 0, wy - py0 - 1));
        if (d >= 1.5) continue;
        // outside the pool's own tile it eases off toward land, so the stream keeps its earth bank there
        let shore = 1;
        if (d > 0) {
          const cx = Math.floor(wx), cy = Math.floor(wy);
          let near = 1;
          for (let ny = cy - 1; ny <= cy + 1; ny++)
            for (let nx = cx - 1; nx <= cx + 1; nx++)
              if (!streamAt(g, nx, ny)) near = Math.min(near, Math.hypot(Math.max(nx - wx, 0, wx - nx - 1), Math.max(ny - wy, 0, wy - ny - 1)));
          shore = Math.min(1, near / 0.9) ** 2;
        }
        f = Math.max(f, 1.05 * (1 - (d / 1.5) ** 1.5) * shore);
      }
      // a bar: land along the edge where a stream meets the sea without a mouth, sloping down to both
      let cap = Infinity;
      for (const [x0b, y0b, x1b, y1b] of bars) {
        const d = Math.hypot(Math.max(x0b - wx, 0, wx - x1b), Math.max(y0b - wy, 0, wy - y1b));
        if (d < 0.8) cap = Math.min(cap, 0.15 + 1.4 * d);
      }
      if (bars.length) caps[py * fw + px] = Math.min(cap, 2);
      field[py * fw + px] = dry.some(([a, b, c, d]) => wx >= a && wx < c && wy >= b && wy < d) && !streamAt(g, Math.floor(wx), Math.floor(wy)) ? -1 : Math.min(cap, f + wobble);
    }
  // bilinear reads of the extended picture at a grid point (clamped to it)
  const at = (qx: number, qy: number) => {
    const u = Math.min(epw - 1, Math.max(0, (qx - ex0) * TERRAIN_PX - 0.5)), v = Math.min(eph - 1, Math.max(0, (qy - ey0) * TERRAIN_PX - 0.5));
    const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(epw - 1, i0 + 1), j1 = Math.min(eph - 1, j0 + 1);
    return { i0, j0, i1, j1, fu: u - i0, fv: v - j0 };
  };
  const fieldAt = (qx: number, qy: number) => {
    const u = Math.min(fw - 1, Math.max(0, (qx - ex0) * P - 0.5)), v = Math.min(fh - 1, Math.max(0, (qy - ey0) * P - 0.5));
    const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(fw - 1, i0 + 1), j1 = Math.min(fh - 1, j0 + 1);
    const fu = u - i0, fv = v - j0;
    const a = field[j0 * fw + i0]! + (field[j0 * fw + i1]! - field[j0 * fw + i0]!) * fu;
    const b = field[j1 * fw + i0]! + (field[j1 * fw + i1]! - field[j1 * fw + i0]!) * fu;
    return a + (b - a) * fv;
  };
  // all three channels at once (one set of weights), into mix
  const mix: [number, number, number] = [0, 0, 0];
  const rgbAt = (qx: number, qy: number) => {
    const { i0, j0, i1, j1, fu, fv } = at(qx, qy);
    const a0 = (j0 * epw + i0) * 4, a1 = (j0 * epw + i1) * 4, b0 = (j1 * epw + i0) * 4, b1 = (j1 * epw + i1) * 4;
    for (let n = 0; n < 3; n++) {
      const top = ext[a0 + n]! + (ext[a1 + n]! - ext[a0 + n]!) * fu, bottom = ext[b0 + n]! + (ext[b1 + n]! - ext[b0 + n]!) * fu;
      mix[n] = top + (bottom - top) * fv;
    }
    return mix;
  };
  const capAt = (qx: number, qy: number) => gridAt(caps, qx, qy);
  const gridAt = (arr: Float32Array, qx: number, qy: number) => {
    const u = Math.min(fw - 1, Math.max(0, (qx - ex0) * P - 0.5)), v = Math.min(fh - 1, Math.max(0, (qy - ey0) * P - 0.5));
    const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(fw - 1, i0 + 1), j1 = Math.min(fh - 1, j0 + 1);
    const fu = u - i0, fv = v - j0;
    const a = arr[j0 * fw + i0]! + (arr[j0 * fw + i1]! - arr[j0 * fw + i0]!) * fu;
    const b = arr[j1 * fw + i0]! + (arr[j1 * fw + i1]! - arr[j1 * fw + i0]!) * fu;
    return a + (b - a) * fv;
  };
  // the depth: the stream's from its field and the sea's together (each deepens the other, so where a
  // stream runs into the sea their two banks do not leave a strip of land between them), kept under any bar
  // (with no stream near, its field is nothing anywhere here, so only the sea's is read)
  const channel = plainOf.some((c) => c !== 0);
  const depthAt = (qx: number, qy: number) => {
    const d = channel ? streamDepth(fieldAt(qx, qy)) : 0;
    if (!g.sea) return d;
    const m = 1 - (1 - d) * (1 - seaDepth(shoreAt(g, qx, qy)));
    return bars.length ? Math.min(m, streamDepth(capAt(qx, qy))) : m;
  };
  // How much of the full lowering applies at a point: near an inlet the stream rises to the inlet's
  // raised water, easing back to its own level over two tiles
  const RAISED = INLET_RAISE / STREAM_DEPTH;
  const lowering = (qx: number, qy: number) => {
    let k = 1;
    for (const [rx, ry] of raises) {
      const d = Math.hypot(Math.max(rx - qx, 0, qx - rx - 1), Math.max(ry - qy, 0, qy - ry - 1));
      if (d < 2) {
        const t = d / 2;
        k = Math.min(k, RAISED + (1 - RAISED) * t * t * (3 - 2 * t));
      }
    }
    return k;
  };

  // One sample of the stream pass at a grid point: its color into col; 1 when it shows water, else 0
  const col: [number, number, number] = [0, 0, 0];
  const sample = (wx: number, wy: number): number => {
    // the plain ground at this point, read smoothly from the coarser picture
    const plain = () => {
      const c = rgbAt(wx, wy);
      col[0] = c[0]; col[1] = c[1]; col[2] = c[2];
      return 0;
    };
    // the lowered point that shows here: q + SINK * depth(q) * (1, 1) = p
    let qx = wx, qy = wy;
    // found by repeated steps; each step goes only part way, so on a steep bank it settles instead of
    // jumping back and forth (which left a jagged edge)
    for (let n = 0; n < 8; n++) {
      const d = depthAt(qx, qy);
      const k = raises.length ? lowering(qx, qy) : 1;
      const sx = (wx - SINK * d * k - qx) * 0.6, sy = (wy - SINK * d * k - qy) * 0.6;
      qx += sx; qy += sy;
      // (settled: on level ground at once, in deep water after a few steps)
      if (Math.abs(sx) + Math.abs(sy) < 1e-4) break;
    }
    // stonework on the far side of a stream (its west or north edge): the lowered point would lie past
    // the stone, on the level ground behind it, so the water here reaches right up to the stone instead
    const cx = Math.floor(wx), cy = Math.floor(wy);
    if (streamAt(g, cx, cy)) {
      const own = g.pins[cy * g.w + cx]!;
      // (one coarse pixel in, where the depth no longer mixes with the level ground behind the stone)
      const inset = 1.5 / TERRAIN_PX;
      if (own & 1 && qx < cx + inset) qx = Math.max(qx, cx + inset);
      if (own & 2 && qy < cy + inset) qy = Math.max(qy, cy + inset);
    }
    // stonework on the near side of a stream (its east or south edge) stands in front of the water,
    // so the ground just past it is not covered by the lowered water behind it
    const qcx = Math.floor(qx), qcy = Math.floor(qy);
    if ((qcx !== cx || qcy !== cy) && !streamAt(g, cx, cy) && qcx >= 0 && qcy >= 0 && qcx < g.w && qcy < g.h) {
      const bits = g.pins[qcy * g.w + qcx]!;
      if ((qcx < cx && bits & 4) || (qcy < cy && bits & 8)) return plain();
    }
    const d = depthAt(qx, qy);
    const [r0, g0, b0] = rgbAt(qx, qy);
    let [r, gr, b] = [r0, g0, b0];
    if (d > 0) {
      // a slope that goes down toward the camera (+x and +y) faces it and is lit; one going down away is in shade
      const slope = (depthAt(qx - 0.08, qy - 0.08) - depthAt(qx + 0.08, qy + 0.08)) / 0.16;
      const raw = Math.min(1.14, Math.max(0.74, 1 - slope * 0.25));
      const bankColor = (dd: number): [number, number, number] => {
        const band = dd / BANK_END;
        // light and shade come in with the slope, so the grass where it starts is not brightened
        const light = 1 + (raw - 1) * Math.min(1, band * 1.8);
        // the bank is the ground around it, damp (#52): it darkens quickly at the top of the slope (a crisp
        // edge), then darker and wetter toward the water, with only a touch of earth in it, so a stream
        // looks right on snow, sand or forest floor as well as on grass
        const damp = (k: number, mix: readonly [number, number, number], m: number): [number, number, number] =>
          [(r0 + (mix[0] - r0) * m) * k, (g0 + (mix[1] - g0) * m) * k, (b0 + (mix[2] - b0) * m) * k];
        const [tr, tg, tb] = damp(0.82, EARTH, 0.2), [wr, wg, wb] = damp(0.62, WET, 0.3);
        const toEarth = Math.min(1, band / 0.3);
        let [er, eg, eb] = [r0 + (tr - r0) * toEarth, g0 + (tg - g0) * toEarth, b0 + (tb - b0) * toEarth];
        if (band > 0.55) {
          const t = (band - 0.55) / 0.45;
          [er, eg, eb] = [tr + (wr - tr) * t, tg + (wg - tg) * t, tb + (wb - tb) * t];
        }
        // a few pebbles in the lower part of the slope
        if (band > 0.55 && band < 0.95 && hash(Math.floor(qx * 16), Math.floor(qy * 16)) > 0.975) return [PEBBLE[0] * light, PEBBLE[1] * light, PEBBLE[2] * light];
        return [er * light, eg * light, eb * light];
      };
      // the water starts with a clear edge, straight at the shallow color, and darkens only a little
      // toward the middle, so the stream reads as one even color
      const waterColor = (dd: number): [number, number, number] => {
        const t = (dd - BANK_END) / (1 - BANK_END);
        const dp = Math.min(1, Math.max(0, t - 0.3) / 0.5) * 0.6;
        const own: [number, number, number] = [SHALLOW[0] + (DEEP[0] - SHALLOW[0]) * dp, SHALLOW[1] + (DEEP[1] - SHALLOW[1]) * dp, SHALLOW[2] + (DEEP[2] - SHALLOW[2]) * dp];
        if (!g.sea) return own;
        // the sea's water where the sea is the wetter of the two (half and half where a stream runs in)
        const shore = shoreAt(g, qx, qy);
        const seaWet = Math.max(0, seaDepth(shore) - BANK_END), streamWet = channel ? Math.max(0, streamDepth(fieldAt(qx, qy)) - BANK_END) : 0;
        if (seaWet <= 0) return own;
        const sw = seaWet / (seaWet + streamWet);
        // (where a stream runs in, its channel carries on into the sea: no sand or foam across it)
        const sc = seaWater(shore, deepAt(g, qx, qy), [r0, g0, b0], qx, qy, 1 - streamWet / (1 - BANK_END));
        return [own[0] + (sc[0] - own[0]) * sw, own[1] + (sc[1] - own[1]) * sw, own[2] + (sc[2] - own[2]) * sw];
      };
      // across the waterline the two blend over about a pixel, so the edge is crisp but not a staircase
      const EDGE = 0.05;
      if (d < BANK_END - EDGE) [r, gr, b] = bankColor(d);
      else if (d > BANK_END + EDGE) [r, gr, b] = waterColor(d);
      else {
        const t = (d - (BANK_END - EDGE)) / (2 * EDGE), lo = bankColor(Math.min(d, BANK_END - 1e-3)), hi = waterColor(Math.max(d, BANK_END));
        [r, gr, b] = [lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, lo[2] + (hi[2] - lo[2]) * t];
      }
    }
    col[0] = r; col[1] = gr; col[2] = b;
    return d > BANK_END ? 1 : 0;
  };

  // Every pixel near the stream takes one sample at its middle. Where water meets the bank (a pixel that
  // shows water next to one that does not), the near bank's edge is a hard fold in the lowered picture,
  // so those pixels are taken again as the average of four samples, which smooths the edge.
  const kind = new Int8Array(pw * ph).fill(-1);
  let lattice: SeaLattice | null = null; // (the quiet sea's colors, made when first needed)
  for (let ty = 0; ty < ch; ty++)
    for (let tx = 0; tx < cw; tx++) {
      const gx = x0 + tx, gy = y0 + ty;
      const wet = anyStream(g, gx - 3, gy - 3, gx + 4, gy + 4);
      // a tile of quiet sea is a color look-up, read between the sea's lattice as at the coarser size
      if (wet && g.sea !== null && quietSea(g, gx, gy)) {
        lattice ??= seaLattice(g, x0, y0, cw, ch, (qx, qy) => rgbAt(qx, qy).slice());
        for (let py = ty * P; py < (ty + 1) * P; py++)
          for (let px = tx * P; px < (tx + 1) * P; px++) {
            const c = latticeRgb(lattice, x0 + (px + 0.5) / P - SINK, y0 + (py + 0.5) / P - SINK);
            put((py * pw + px) * 4, c[0], c[1], c[2]);
            kind[py * pw + px] = 2; // water, with no edge to smooth
          }
        continue;
      }
      for (let py = ty * P; py < (ty + 1) * P; py++)
        for (let px = tx * P; px < (tx + 1) * P; px++) {
          const i = (py * pw + px) * 4;
          const wx = x0 + (px + 0.5) / P, wy = y0 + (py + 0.5) / P;
          // (as is a point with no water near it or the point a sink up and to the left: it shows the plain ground)
          if (!wet || (dryOf[(ty + M) * ecw + tx + M] && dryOf[(ty + M - 1) * ecw + tx + M - 1] && dryOf[(ty + M - 1) * ecw + tx + M] && dryOf[(ty + M) * ecw + tx + M - 1])) {
            const c = rgbAt(wx, wy);
            put(i, c[0], c[1], c[2]);
            continue;
          }
          kind[py * pw + px] = sample(wx, wy);
          put(i, col[0], col[1], col[2]);
        }
    }
  const Q = 0.25 / P;
  for (let py = 0; py < ph; py++)
    for (let px = 0; px < pw; px++) {
      const k = kind[py * pw + px]!;
      if (k < 0 || k === 2) continue;
      // a neighbor past this picture's edge is sampled on its own, so the edge is found the same way
      // whether this is a whole chunk or a part of one (and across chunk seams)
      const kindAt = (x: number, y: number): number => {
        if (x >= 0 && y >= 0 && x < pw && y < ph) return kind[y * pw + x]!;
        const nx = x0 + (x + 0.5) / P, ny = y0 + (y + 0.5) / P, tx = Math.floor(nx), ty = Math.floor(ny);
        if (tx < 0 || ty < 0 || tx >= g.w || ty >= g.h || !anyStream(g, tx - 3, ty - 3, tx + 4, ty + 4)) return -1;
        return sample(nx, ny);
      };
      const differs = (x: number, y: number) => {
        const n = Math.min(1, kindAt(x, y));
        return n >= 0 && n !== k;
      };
      if (!differs(px - 1, py) && !differs(px + 1, py) && !differs(px, py - 1) && !differs(px, py + 1)) continue;
      const wx = x0 + (px + 0.5) / P, wy = y0 + (py + 0.5) / P;
      let sr = 0, sg = 0, sb = 0;
      for (const [ox, oy] of [[-Q, -Q], [Q, -Q], [-Q, Q], [Q, Q]] as const) {
        sample(wx + ox, wy + oy);
        sr += col[0]; sg += col[1]; sb += col[2];
      }
      put((py * pw + px) * 4, sr / 4, sg / 4, sb / 4);
    }
  return out;
};
