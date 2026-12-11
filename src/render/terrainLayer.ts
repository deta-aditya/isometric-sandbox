// The terrain layer: soft blended ground drawn as pictures, one per chunk of 32 by 32 tiles.
// The pixels come from terrainField.ts; here each chunk's picture becomes a texture on a sprite laid
// on the ground with the isometric slant. The grid is a straight grid seen at a slant, so a chunk
// picture maps to the ground by one affine matrix: its x axis runs along the grid's x (right and down
// the screen) and its y axis along the grid's y (left and down).
//
// Like the rest of the scene it draws the turned state, so a camera turn simply redraws what shows.
// A chunk is redrawn only when its tiles (or the ring of tiles around it, which its blend reaches)
// changed, and only while it lies in the drawn window. Chunks of bare ground draw nothing: the ground
// fill under them is the same color (unless the ground has specks, which only the pictures show).
import { Container, Matrix, Sprite, Texture } from 'pixi.js';
import { TILE_H, TILE_W } from '../config';
import type { Size } from '../geometry';
import { isGroundWater, isSea } from '../catalog';
import { type State, culvertShape, jointOf, streamSeaOf } from '../world';
import { type ScreenWindow, inWindow } from './drawables';
import { CHUNK, GROUND_KIND, REACH, type StreamPin, type TerrainGrid, type TerrainLook, anyStream, anyTerrain, chunkPixels, chunkPx, changedBox, INFLUENCE, SEA_INFLUENCE, regionPixels, chunkSize, terrainGrid } from './terrainField';

// Where a stream meets the sea with no stream mouth on the edge between them, a bar of land stays (#38):
// marked on the tile east or south of the edge
const bars = (state: State): readonly StreamPin[] => {
  const at = new Map(state.tiles.map((t) => [`${t.x},${t.y}`, t.defId]));
  const mouth = new Set(state.culverts.filter((c) => c.kind === 'mouth').map((c) => `${c.axis},${c.x},${c.y}`));
  const pair = (a: string | undefined, b: string | undefined) => (a === 'stream' && isSea(b)) || (isSea(a) && b === 'stream');
  return state.tiles.flatMap((t): StreamPin[] => {
    if (!isGroundWater(t.defId)) return [];
    const out: StreamPin[] = [];
    if (pair(t.defId, at.get(`${t.x - 1},${t.y}`)) && !mouth.has(`y,${t.x},${t.y}`)) out.push({ x: t.x, y: t.y, side: 'bar-west' });
    if (pair(t.defId, at.get(`${t.x},${t.y - 1}`)) && !mouth.has(`x,${t.x},${t.y}`)) out.push({ x: t.x, y: t.y, side: 'bar-north' });
    return out;
  });
};

// The stream sides with stonework on them: plain culverts on a stream bank, canal outlets and inlets
const streamPins = (state: State): readonly StreamPin[] =>
  state.culverts.flatMap((e): StreamPin[] => {
    // a stream mouth: the sea tile past it counts as stream, so the stream's channel runs on into the sea
    if (e.kind === 'mouth') {
      const m = streamSeaOf(state, e);
      return m ? [{ ...m.sea, side: 'mouth' }] : [];
    }
    if (e.kind) {
      // a canal outlet or inlet: its stream tile is lined with stone, so the water lies flat against the
      // joint and against each wall (a wall stands where the next tile along is not part of the run), and
      // an inlet's raised water draws the stream up toward it
      const cs = jointOf(state, e);
      if (!cs) return [];
      const { stream: st, canal: c } = cs;
      const back: StreamPin['side'] = c.x < st.x ? 'west' : c.x > st.x ? 'east' : c.y < st.y ? 'north' : 'south';
      const across = back === 'north' || back === 'south';
      const inRun = (dx: number, dy: number) =>
        state.culverts.some((o) => {
          if (o.kind !== e.kind) return false;
          const q = jointOf(state, o);
          return q !== null && q.stream.x === st.x + dx && q.stream.y === st.y + dy && q.canal.x === c.x + dx && q.canal.y === c.y + dy;
        });
      const sides: StreamPin['side'][] = [back, 'pool'];
      if (!inRun(across ? -1 : 0, across ? 0 : -1)) sides.push(across ? 'west' : 'north');
      if (!inRun(across ? 1 : 0, across ? 0 : 1)) sides.push(across ? 'east' : 'south');
      if (e.kind === 'inlet') sides.push('raise');
      return sides.map((side) => ({ ...st, side }));
    }
    // a culvert piece on a stream: the water lies flat against its back wall and its side walls
    const p = culvertShape(state, e);
    if (!p || !state.tiles.some((t) => t.x === p.cell.x && t.y === p.cell.y && isGroundWater(t.defId))) return [];
    const across = p.back === 'north' || p.back === 'south';
    const sides: StreamPin['side'][] = [p.back, 'pool'];
    if (p.before) sides.push(across ? 'west' : 'north');
    if (p.after) sides.push(across ? 'east' : 'south');
    return sides.map((side) => ({ ...p.cell, side }));
  });

type Chunk = { sprite: Sprite; canvas: HTMLCanvasElement; texture: Texture; drawn: TerrainGrid };

export const createTerrainLayer = (lookOf: (defId: string) => TerrainLook | null) => {
  const container = new Container();
  const chunks = new Map<string, Chunk>();
  // Terrain kinds are numbered as they are first seen, so the grid stays small integers
  const looks: TerrainLook[] = [];
  const kinds = new Map<string, number>();
  const kindOf = (defId: string): number => {
    const known = kinds.get(defId);
    if (known !== undefined) return known;
    const look = lookOf(defId);
    if (!look) return GROUND_KIND;
    looks.push(look);
    kinds.set(defId, looks.length - 1);
    return looks.length - 1;
  };

  let from: Readonly<{ terrain: State['terrain']; tiles: State['tiles']; culverts: State['culverts']; size: Size; ground: string }> | null = null;
  let grid: TerrainGrid | null = null;
  let ground: TerrainLook = { color: 0 };

  const drop = (key: string): void => {
    const c = chunks.get(key);
    if (!c) return;
    c.sprite.destroy();
    c.texture.destroy(true);
    chunks.delete(key);
  };

  const paint = (key: string, cx: number, cy: number, g: TerrainGrid): void => {
    const { cw, ch } = chunkSize(g, cx, cy);
    const P = chunkPx(g, cx, cy);
    const [pw, ph] = [cw * P, ch * P];
    let c = chunks.get(key);
    if (c && (c.canvas.width !== pw || c.canvas.height !== ph)) {
      drop(key);
      c = undefined;
    }
    const pixels = chunkPixels(g, cx, cy, looks, ground);
    if (!c) {
      const canvas = document.createElement('canvas');
      canvas.width = pw;
      canvas.height = ph;
      canvas.getContext('2d')!.putImageData(new ImageData(pixels, pw, ph), 0, 0);
      const texture = Texture.from(canvas);
      const sprite = new Sprite(texture);
      // grid (x, y) to the world container: ((x - y) * TILE_W / 2, (x + y) * TILE_H / 2)
      const [x0, y0] = [cx * CHUNK, cy * CHUNK];
      const [u, v] = [TILE_W / 2 / P, TILE_H / 2 / P];
      sprite.setFromMatrix(new Matrix(u, v, -u, v, (x0 - y0) * (TILE_W / 2), (x0 + y0) * (TILE_H / 2)));
      container.addChild(sprite);
      chunks.set(key, { sprite, canvas, texture, drawn: g });
      return;
    }
    c.canvas.getContext('2d')!.putImageData(new ImageData(pixels, pw, ph), 0, 0);
    c.texture.source.update();
    c.drawn = g;
  };

  // Redraws the part of a chunk's picture around the changed tiles in box (or all of it when its size
  // per tile changed, as when a stream first comes near)
  const repaint = (key: string, cx: number, cy: number, g: TerrainGrid, box: Readonly<{ x0: number; y0: number; x1: number; y1: number; sea: boolean }>): void => {
    const c = chunks.get(key)!;
    const { cw, ch } = chunkSize(g, cx, cy);
    const P = chunkPx(g, cx, cy);
    if (c.canvas.width !== cw * P || c.canvas.height !== ch * P) {
      paint(key, cx, cy, g);
      return;
    }
    const [x0, y0] = [cx * CHUNK, cy * CHUNK];
    // (a change to the sea reaches further: the sand's slope under its water)
    const reach = box.sea ? SEA_INFLUENCE : INFLUENCE;
    const px0 = Math.max(x0, box.x0 - reach), py0 = Math.max(y0, box.y0 - reach);
    const px1 = Math.min(x0 + cw, box.x1 + reach), py1 = Math.min(y0 + ch, box.y1 + reach);
    if (px1 <= px0 || py1 <= py0) {
      c.drawn = g;
      return;
    }
    const pixels = regionPixels(g, px0, py0, px1 - px0, py1 - py0, P, looks, ground);
    c.canvas.getContext('2d')!.putImageData(new ImageData(pixels, (px1 - px0) * P, (py1 - py0) * P), (px0 - x0) * P, (py0 - y0) * P);
    c.texture.source.update();
    c.drawn = g;
  };

  // state is the turned state the scene draws; win the part of the world to draw (null: all of it).
  // With `until` (a performance.now() time) it stops before the next picture once that time is past and
  // says whether it finished, so the pictures of a side not on screen can be drawn ahead in small steps.
  const render = (state: State, win: ScreenWindow | null, until?: number): boolean => {
    if (!from || from.terrain !== state.terrain || from.tiles !== state.tiles || from.culverts !== state.culverts || from.size !== state.size || from.ground !== state.ground) {
      // a new map or ground, or a turn of a non-square one: every picture starts over
      if (from && (from.size !== state.size || from.ground !== state.ground)) [...chunks.keys()].forEach(drop);
      from = { terrain: state.terrain, tiles: state.tiles, culverts: state.culverts, size: state.size, ground: state.ground };
      ground = lookOf(state.ground) ?? { color: 0 };
      // streams and the sea are drawn in the ground picture too (they sink into it, see terrainField.ts)
      grid = terrainGrid(state.terrain, state.size.w, state.size.h, kindOf, state.tiles.filter((t) => isGroundWater(t.defId)), [...streamPins(state), ...bars(state)]);
    }
    const g = grid!;
    for (let cy = 0; cy * CHUNK < g.h; cy++)
      for (let cx = 0; cx * CHUNK < g.w; cx++) {
        const key = `${cx},${cy}`;
        const { cw, ch } = chunkSize(g, cx, cy);
        const [x0, y0] = [cx * CHUNK, cy * CHUNK];
        // the blend reaches a few tiles beyond the chunk, so that ring of neighbors counts too
        const [rx0, ry0, rx1, ry1] = [x0 - REACH, y0 - REACH, x0 + cw + REACH, y0 + ch + REACH];
        const known = chunks.get(key);
        if (!ground.specks && !anyTerrain(g, rx0, ry0, rx1, ry1) && !anyStream(g, rx0 - 1, ry0 - 1, rx1 + 1, ry1 + 1)) {
          drop(key);
          continue;
        }
        const seen = inWindow(win, { x: x0, y: y0, w: cw, h: ch }, 0);
        if (known) known.sprite.visible = seen;
        if (!seen) continue;
        if (until !== undefined && (!known || known.drawn !== g) && performance.now() > until) return false;
        if (!known) {
          paint(key, cx, cy, g);
          continue;
        }
        if (known.drawn === g) continue;
        // only the tiles that changed (and as far around them as a change can show) are redrawn
        const box = changedBox(known.drawn, g, x0 - SEA_INFLUENCE, y0 - SEA_INFLUENCE, x0 + cw + SEA_INFLUENCE, y0 + ch + SEA_INFLUENCE);
        if (!box) {
          known.drawn = g;
          continue;
        }
        repaint(key, cx, cy, g, box);
      }
    return true;
  };

  return { container, render };
};
