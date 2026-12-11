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
// The sea (#38) is drawn by the same pass, but its shore is a beach rather than a bank: it slopes down
// gently over two tiles or so, by how far a point is from the shore (worked out from how open the water
// is around: a wider blur of all water). Damp sand runs a little way in, then clear shallow water where
// the sand still shows through, turning turquoise and then deep blue further out, with a thin line of
// foam at the water's edge. Where a stream runs into the sea the two blend; without a stream mouth a
// thin bar of sand stays between them.
const SEA_SHALLOW = [84, 190, 196] as const, SEA_DEEP = [32, 92, 148] as const, FOAM = [234, 242, 238] as const;
const OPEN_SIGMA = 0.95;
const OPEN_REACH = 3; // tiles (over 3 sigma)
const OPEN_PER_TILE = 4; // the openness is smooth, so it is worked out at 4 points per tile and read between them
// How far a point is from the shore, in tiles (below 0 on land), from the openness there: across a
// straight shore the openness is the normal curve's share up to that distance, so this inverts it
// (Acklam's approximation of the inverse). Good to about 2.5 tiles, past which the beach is over anyway.
const shoreDist = (open: number): number => {
  const p = Math.min(1 - 1e-6, Math.max(1e-6, open));
  const lo = p < 0.5;
  const pp = lo ? p : 1 - p;
  const q = Math.sqrt(-2 * Math.log(pp));
  const z = (((((-7.784894002430293e-3 * q - 0.3223964580411365) * q - 2.400758277161838) * q - 2.549732539343734) * q + 4.374664141464968) * q + 2.938163982698783) /
    ((((7.784695709041462e-3 * q + 0.3224671290700398) * q + 2.445134137142996) * q + 3.754408661907416) * q + 1);
  return OPEN_SIGMA * (lo ? z : -z); // (the formula gives the lower tail, below 0)
};
// The beach's depth at a distance from the shore: damp sand sloping in from just past the tiles' edge,
// the water's edge most of a tile in, full depth two and a half tiles in
const BEACH_TOP = -0.2, BEACH_WATER = 0.7, BEACH_FULL = 2.5;
const beachDepth = (dist: number): number => {
  if (dist <= BEACH_TOP) return 0;
  if (dist < BEACH_WATER) {
    const t = (dist - BEACH_TOP) / (BEACH_WATER - BEACH_TOP);
    return BANK_END * t * (2 - t);
  }
  const t = Math.min(1, (dist - BEACH_WATER) / (BEACH_FULL - BEACH_WATER));
  return BANK_END + (1 - BANK_END) * t * (2 - t);
};
// How deep the sea's color is at a distance from the shore (turquoise near it, deep blue from two and a
// half tiles out), with a slow drift so the deep water is not one flat color. Fixed per place, so it matches across
// chunks and picture sizes.
const OPEN_DEEP = 3; // a distance past which the sea is as deep a color as it gets
const seaColor = (dist: number, qx: number, qy: number): [number, number, number] => {
  const n = valueNoise(qx * 0.21 + 17.3, qy * 0.21 + 5.1) - 0.5;
  const t0 = Math.max(0, Math.min(1, (dist - 0.6) / 1.8));
  const t = Math.max(0, Math.min(1, t0 * t0 * (3 - 2 * t0) + n * 0.3));
  const k = 1 + (valueNoise(qx * 0.9 + 3.7, qy * 0.9 + 11.2) - 0.5) * 0.06;
  return [(SEA_SHALLOW[0] + (SEA_DEEP[0] - SEA_SHALLOW[0]) * t) * k, (SEA_SHALLOW[1] + (SEA_DEEP[1] - SEA_SHALLOW[1]) * t) * k, (SEA_SHALLOW[2] + (SEA_DEEP[2] - SEA_SHALLOW[2]) * t) * k];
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
// stream[y * w + x] is 1 where a stream tile lies, 2 where a sea tile lies; pins[y * w + x] marks the
// sides of a stream tile that have stonework on them (a culvert's headwall, a canal outlet or inlet): 1
// west, 2 north, 4 east, 8 south. The stream is flattened against them: its water reaches straight up to
// the stone. 64 and 128 mark a bar on the tile's west or north edge: a stream meets the sea there with no
// mouth, so a thin strip of land stays between them.
export type TerrainGrid = Readonly<{ w: number; h: number; kinds: Int16Array; stream: Uint8Array; pins: Uint8Array }>;
// side 'pool' marks a tile whose water is deep right across (inside a culvert), easing off around it
// side 'raise' marks an inlet's tile: the stream's water is lowered less near it, rising to the inlet
export type StreamPin = Readonly<{ x: number; y: number; side: 'west' | 'north' | 'east' | 'south' | 'pool' | 'raise' | 'bar-west' | 'bar-north' }>;
const PIN_BIT = { west: 1, north: 2, east: 4, south: 8, pool: 16, raise: 32, 'bar-west': 64, 'bar-north': 128 } as const;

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
    if (c.x >= 0 && c.y >= 0 && c.x < w && c.y < h) stream[c.y * w + c.x] = c.defId === 'sea' ? 2 : 1;
  });
  const pins = new Uint8Array(w * h);
  streamPins.forEach((p) => {
    if (p.x >= 0 && p.y >= 0 && p.x < w && p.y < h) pins[p.y * w + p.x]! |= PIN_BIT[p.side];
  });
  return { w, h, kinds, stream, pins };
};

// Off the map, a stream (or the sea) at the edge carries on, like terrain
const waterAt = (g: TerrainGrid, x: number, y: number): number => g.stream[Math.min(g.h - 1, Math.max(0, y)) * g.w + Math.min(g.w - 1, Math.max(0, x))]!;
const streamAt = (g: TerrainGrid, x: number, y: number): boolean => waterAt(g, x, y) > 0;
const seaAt = (g: TerrainGrid, x: number, y: number): boolean => waterAt(g, x, y) === 2;
// (a stream or the sea)
export const anyStream = (g: TerrainGrid, x0: number, y0: number, x1: number, y1: number): boolean => {
  for (let y = Math.max(0, y0); y < Math.min(g.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(g.w, x1); x++) if (g.stream[y * g.w + x]! > 0) return true;
  return false;
};
// Open sea: sea all around, far enough from any shore, bar or stonework that the pass would draw it as
// plain deep water. Such a chunk skips the pass and is drawn at the coarser size (the middle of a big sea).
const OPEN_MARGIN = OPEN_REACH + 1;
const openSea = (g: TerrainGrid, x0: number, y0: number, cw: number, ch: number, margin = OPEN_MARGIN): boolean => {
  for (let y = Math.max(0, y0 - margin); y < Math.min(g.h, y0 + ch + margin); y++)
    for (let x = Math.max(0, x0 - margin); x < Math.min(g.w, x0 + cw + margin); x++) {
      const i = y * g.w + x;
      if (g.stream[i] !== 2 || g.pins[i] !== 0) return false;
    }
  return true;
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
  for (let y = Math.max(0, y0); y < Math.min(a.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(a.w, x1); x++) {
      const i = y * a.w + x;
      if (a.kinds[i] === b.kinds[i] && a.stream[i] === b.stream[i] && a.pins[i] === b.pins[i]) continue;
      bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1);
    }
  return bx0 === Infinity ? null : { x0: bx0, y0: by0, x1: bx1, y1: by1 };
};
// How far a changed tile can change the picture around it, in tiles: the terrain blend reaches 3, a
// stream's blur 2 plus its lowering 1, a pool 1.5 and an inlet's rise 2 (plus its lowering), and the
// sea's openness 3 plus the lowering (which also decides where open sea starts)
export const INFLUENCE = OPEN_MARGIN;

// The normal distribution's cumulative function (Abramowitz and Stegun 7.1.26, error under 1.5e-7)
const phi = (x: number): number => {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * (1 + (x >= 0 ? e : -e));
};
// How much of a Gaussian centered at p falls on the tile from t to t + 1 (along one axis)
const share = (p: number, t: number, sigma = SIGMA): number => phi((t + 1 - p) / sigma) - phi((t - p) / sigma);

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

const streamNear = (g: TerrainGrid, x0: number, y0: number, cw: number, ch: number): boolean =>
  anyStream(g, x0 - REACH - 1, y0 - REACH - 1, x0 + cw + REACH, y0 + ch + REACH);
export const chunkPx = (g: TerrainGrid, cx: number, cy: number): number => {
  const { cw, ch } = chunkSize(g, cx, cy);
  const [x0, y0] = [cx * CHUNK, cy * CHUNK];
  return streamNear(g, x0, y0, cw, ch) && !openSea(g, x0, y0, cw, ch) ? STREAM_PX : TERRAIN_PX;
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
  const colors = new Map<number, readonly [number, number, number]>();
  const colorOf = (k: number) => colors.get(k) ?? (colors.set(k, rgb(k)), colors.get(k)!);
  const put = (i: number, r: number, gr: number, b: number) => {
    out[i] = r; out[i + 1] = gr; out[i + 2] = b; out[i + 3] = 255;
  };
  // open sea: deep water all over, each pixel showing the lowered point up and to the left of it, as the
  // pass would (its depth is full there, so the point is a whole sink away)
  if (P === TERRAIN_PX && openSea(g, x0, y0, cw, ch)) {
    for (let py = 0; py < ph; py++)
      for (let px = 0; px < pw; px++) {
        const c = seaColor(OPEN_DEEP, x0 + (px + 0.5) / P - SINK, y0 + (py + 0.5) / P - SINK);
        put((py * pw + px) * 4, c[0], c[1], c[2]);
      }
    return out;
  }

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
      for (let py = ty * TERRAIN_PX; py < (ty + 1) * TERRAIN_PX; py++)
        for (let px = tx * TERRAIN_PX; px < (tx + 1) * TERRAIN_PX; px++) {
          const i = (py * epw + px) * 4;
          if (uniform && !specks) {
            const c = colorOf(k);
            putE(i, c[0], c[1], c[2]);
            continue;
          }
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
  if (!near) return out;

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
      for (const [xx, ox] of sxs[px]!) if (streamAt(g, xx, ry0 + r)) sum += ox;
      across[r * fw + px] = sum;
    }
  const field = new Float32Array(fw * fh);
  // (the bars' caps on the field, kept apart too: the sea's own depth, which does not come from the field,
  // is held under them as well)
  const caps = new Float32Array(bars.length ? fw * fh : 0).fill(2);
  // (and where stonework deepens it, as at a canal outlet into the sea: the beach is cut to that depth)
  const carves = new Float32Array(strips.length || pools.length ? fw * fh : 0);
  // Most tiles need none of this: with no water within the blur's reach the field is too low to sink,
  // and with only water within it (and no stonework or bar near) it is deep right across; either way
  // the depth comes out the same as worked out in full (0, or 1). 0 dry, 1 deep, 2 worked out.
  const plainOf = new Uint8Array(ecw * ech);
  for (let ty = 0; ty < ech; ty++)
    for (let tx = 0; tx < ecw; tx++) {
      const gx = ex0 + tx, gy = ey0 + ty;
      let any = false, all = true, pinned = false;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const k = waterAt(g, gx + dx, gy + dy) > 0;
          any ||= k; all &&= k;
        }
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
      const blurred = f;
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
      if (carves.length) carves[py * fw + px] = f > blurred ? f : 0;
      field[py * fw + px] = dry.some(([a, b, c, d]) => wx >= a && wx < c && wy >= b && wy < d) && !streamAt(g, Math.floor(wx), Math.floor(wy)) ? -1 : Math.min(cap, f + wobble);
    }
  // The sea's openness (a wide blur of all water) and its share of it (a wide blur of the sea alone), at
  // OPEN_PER_TILE points per tile over the extended picture; only where the sea is near
  const seaNear = (() => {
    for (let y = ey0 - OPEN_REACH; y < ey0 + ech + OPEN_REACH; y++) for (let x = ex0 - OPEN_REACH; x < ex0 + ecw + OPEN_REACH; x++) if (seaAt(g, x, y)) return true;
    return false;
  })();
  const ow = ecw * OPEN_PER_TILE, oh = ech * OPEN_PER_TILE;
  // (kept as the distance from the shore, and the beach's depth there)
  const openAll = new Float32Array(seaNear ? ow * oh : 0), openSeaShare = new Float32Array(seaNear ? ow * oh : 0), seaDepth = new Float32Array(seaNear ? ow * oh : 0);
  if (seaNear) {
    const oxs = spans(ecw, ex0, OPEN_SIGMA, OPEN_REACH, OPEN_PER_TILE), oys = spans(ech, ey0, OPEN_SIGMA, OPEN_REACH, OPEN_PER_TILE);
    const oy0 = ey0 - OPEN_REACH, orows = ech + 2 * OPEN_REACH + 1;
    const allRows = new Float32Array(orows * ow), seaRows = new Float32Array(orows * ow);
    for (let r = 0; r < orows; r++)
      for (let px = 0; px < ow; px++) {
        let a = 0, sw = 0;
        for (const [xx, ox] of oxs[px]!) {
          const k = waterAt(g, xx, oy0 + r);
          if (k > 0) a += ox;
          if (k === 2) sw += ox;
        }
        allRows[r * ow + px] = a; seaRows[r * ow + px] = sw;
      }
    for (let py = 0; py < oh; py++)
      for (let px = 0; px < ow; px++) {
        let a = 0, sw = 0;
        for (const [yy, oyw] of oys[py]!) {
          a += oyw * allRows[(yy - oy0) * ow + px]!;
          sw += oyw * seaRows[(yy - oy0) * ow + px]!;
        }
        openAll[py * ow + px] = shoreDist(a);
        openSeaShare[py * ow + px] = a > 1e-4 ? sw / a : 0;
        seaDepth[py * ow + px] = beachDepth(shoreDist(a));
      }
  }
  // bilinear read of one of them at a grid point (clamped to the extended picture)
  const openRead = (arr: Float32Array, qx: number, qy: number) => {
    const u = Math.min(ow - 1, Math.max(0, (qx - ex0) * OPEN_PER_TILE - 0.5)), v = Math.min(oh - 1, Math.max(0, (qy - ey0) * OPEN_PER_TILE - 0.5));
    const i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(ow - 1, i0 + 1), j1 = Math.min(oh - 1, j0 + 1);
    const fu = u - i0, fv = v - j0;
    const a = arr[j0 * ow + i0]! + (arr[j0 * ow + i1]! - arr[j0 * ow + i0]!) * fu;
    const b = arr[j1 * ow + i0]! + (arr[j1 * ow + i1]! - arr[j1 * ow + i0]!) * fu;
    return a + (b - a) * fv;
  };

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
  // the stream's depth from the field; by the sea, the beach's, with the stream's channel cut into it
  // where a stream comes in (by the stream's share of the water around: the field itself counts the sea
  // as water too, so it only holds where the sea's share is low)
  const depthAt = (qx: number, qy: number) => {
    const d = streamDepth(fieldAt(qx, qy));
    if (!seaNear) return d;
    const share = openRead(openSeaShare, qx, qy);
    const w = Math.max(0, Math.min(1, (1 - share) / 0.3));
    const channel = Math.max(d * w * w * (3 - 2 * w), carves.length ? streamDepth(gridAt(carves, qx, qy)) : 0);
    const mixed = share > 0 ? 1 - (1 - channel) * (1 - openRead(seaDepth, qx, qy)) : d;
    return bars.length ? Math.min(mixed, streamDepth(capAt(qx, qy))) : mixed;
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
        const sea = seaNear ? Math.min(1, Math.max(0, openRead(openSeaShare, qx, qy))) : 0;
        const t = (dd - BANK_END) / (1 - BANK_END);
        const dp = Math.min(1, Math.max(0, t - 0.3) / 0.5) * 0.6;
        const own: [number, number, number] = [SHALLOW[0] + (DEEP[0] - SHALLOW[0]) * dp, SHALLOW[1] + (DEEP[1] - SHALLOW[1]) * dp, SHALLOW[2] + (DEEP[2] - SHALLOW[2]) * dp];
        if (sea <= 0) return own;
        // the sea's water, clear at first so the damp sand shows through, and a line of foam at its edge
        const sc = seaColor(openRead(openAll, qx, qy), qx, qy);
        const under = bankColor(BANK_END - 1e-3);
        const k = Math.min(1, t / 0.4), clear = (1 - k * k * (3 - 2 * k)) * 0.6;
        const foam = sea * Math.max(0, 1 - t / 0.07) ** 1.5 * 0.8;
        return [0, 1, 2].map((n) => {
          const sw = sc[n]! + (under[n]! - sc[n]!) * clear;
          const w = own[n]! + (sw - own[n]!) * sea;
          return w + (FOAM[n]! - w) * foam;
        }) as [number, number, number];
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
  for (let ty = 0; ty < ch; ty++)
    for (let tx = 0; tx < cw; tx++) {
      const gx = x0 + tx, gy = y0 + ty;
      const wet = anyStream(g, gx - 3, gy - 3, gx + 4, gy + 4);
      // a tile in open sea (sea all around it, as far as anything can reach) is plain deep water, as in
      // an open-sea chunk, so it skips the samples
      const deep = wet && seaNear && openSea(g, gx, gy, 1, 1);
      for (let py = ty * P; py < (ty + 1) * P; py++)
        for (let px = tx * P; px < (tx + 1) * P; px++) {
          const i = (py * pw + px) * 4;
          const wx = x0 + (px + 0.5) / P, wy = y0 + (py + 0.5) / P;
          if (deep) {
            const c = seaColor(OPEN_DEEP, wx - SINK, wy - SINK);
            put(i, c[0], c[1], c[2]);
            kind[py * pw + px] = 2; // water, with no edge to smooth
            continue;
          }
          // (as is a point with no water near it or the point a sink up and to the left: it shows the plain ground)
          if (!wet || (plainOf[(ty + M) * ecw + tx + M] === 0 && plainOf[(ty + M - 1) * ecw + tx + M - 1] === 0 && plainOf[(ty + M - 1) * ecw + tx + M] === 0 && plainOf[(ty + M) * ecw + tx + M - 1] === 0)) {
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
