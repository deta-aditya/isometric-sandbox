// Grain on road surfaces (#55). The asphalt of every paved road piece takes the Asphalt path's own fine
// specks, and the earth and tracks of dirt roads the Dirt path's grit and crumbs. The grain is a small
// picture of PERIOD by PERIOD world tiles, each drawn with the floor pattern for its tile (#11), laid on
// the road surfaces as a repeating fill tied to the world: it runs on across the joints between pieces
// with no seam and looks the same from every camera side (the view is a straight, affine mapping of the
// world, so the picture is only turned and slanted). A fill costs no more to draw than the plain color,
// however much grain there is. Lines and markings are drawn after the surface, so paint stays clean.
import { FillPattern, type Graphics, Matrix, Texture } from 'pixi.js';
import { ASPHALT, DIRT, TRACK } from '../catalog';
import { toScreen } from '../geometry';
import { LAWN, PATTERNS } from './patterns';

const GRAIN: ReadonlyMap<number, string> = new Map([[ASPHALT, 'asphalt'], [DIRT, 'dirt'], [TRACK, 'dirt']]);
export const PERIOD = 8; // world tiles before the grain repeats
export const RES = 64; // picture pixels per world tile, so the smallest specks are a pixel or two across

type Point = Readonly<{ x: number; y: number }>;
// a view point (tiles, in the drawn frame) to the world, and back
export type Frame = Readonly<{ toWorld: (x: number, y: number) => Point; toView: (x: number, y: number) => Point }>;
export const IDENTITY: Frame = { toWorld: (x, y) => ({ x, y }), toView: (x, y) => ({ x, y }) };
// Covers a surface shape (screen points, already filled in its color) with its grain, if the color takes any
export type Grain = (g: Graphics, color: number, screenPts: readonly number[], alpha: number) => void;

// the grain picture for a surface color: the color, with each tile's pattern marks drawn on it
const pictures = new Map<number, Texture>();
const pictureFor = (color: number, id: string): Texture => {
  let t = pictures.get(color);
  if (t) return t;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PERIOD * RES;
  const ctx = canvas.getContext('2d')!;
  const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = css(color);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < PERIOD; i++) for (let j = 0; j < PERIOD; j++)
    PATTERNS[id]!(i, j, color, () => undefined, LAWN).forEach((m) => {
      ctx.globalAlpha = m.alpha ?? 1;
      ctx.fillStyle = css(m.color);
      ctx.beginPath();
      m.pts.forEach(([u, v], k) => (k === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, (i + u) * RES, (j + v) * RES));
      ctx.closePath();
      ctx.fill();
    });
  // no mipmaps: they blur the specks soft next to the Asphalt path's, and zoomed out the grain still reads
  t = Texture.from({ resource: canvas, autoGenerateMipmaps: false });
  pictures.set(color, t);
  return t;
};

// The grain picture's pixels to the screen: world (px / RES) -> view -> screen. The view turns the world
// by quarter turns and the screen slants it, both affine, so three points give the whole map.
export const grainMatrix = (frame: Frame): Matrix => {
  const at = (u: number, v: number) => { const p = frame.toView(u, v); return toScreen(p.x, p.y); };
  const o = at(0, 0), ex = at(1, 0), ey = at(0, 1);
  return new Matrix((ex.sx - o.sx) / RES, (ex.sy - o.sy) / RES, (ey.sx - o.sx) / RES, (ey.sy - o.sy) / RES, o.sx, o.sy);
};

export const grainIn = (frame: Frame): Grain => {
  const m = grainMatrix(frame);
  const fills = new Map<number, FillPattern>();
  return (g, color, screenPts, alpha) => {
    const id = GRAIN.get(color);
    if (!id) return;
    let f = fills.get(color);
    if (!f) {
      fills.set(color, (f = new FillPattern(pictureFor(color, id), 'repeat')));
      f.setTransform(m);
    }
    g.poly(screenPts as number[]).fill({ fill: f, alpha });
  };
};
