import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { getObjectDef } from '../catalog';
import { toScreen } from '../geometry';
import type { Drawable } from './drawables';

// Everything that stands (objects, walls, roofs, canopies), kept drawn between frames (#53).
//
// Each drawable has its own Graphics, and the container holds them in depth order. A frame only redraws
// the drawables that look different from last time (a placed tree, the ghost following the pointer, a
// wall lowered in cutaway near the pointer, a fading canopy), and reorders the children only when the
// order changed. Before this, every pointer move cleared one big Graphics and drew every part of every
// standing thing again, and Pixi rebuilt all their shapes.
//
// Objects that stand are drawn the same wherever they are (their parts only move with the tile), so
// every copy of an item in the same facing, alpha and sink shares one shape: it is built once at the
// origin and each copy is placed at its tile. A field of one crop is one shape used many times.
// Walls, roofs and canopies depend on where they are (textures run along the wall's world line), so
// each keeps a shape of its own.

type Entry = { readonly g: Graphics; look: string; at: string; shared: boolean };
type Draw = (g: Graphics, d: Drawable) => void;

// what tells two drawables apart between frames
const keyOf = (d: Drawable, ghost: number | null): string => {
  switch (d.kind) {
    case 'object':
      // placed objects carry their id (drawables are made from the world's objects)
      return ghost === null ? `o${(d as Readonly<{ id?: number }>).id ?? `${d.x},${d.y}`}` : `g${ghost}`;
    case 'wall':
      return `w${d.axis}${d.x},${d.y}`;
    case 'roof':
      return `r${d.x},${d.y}`;
    case 'canopy':
      return `c${d.x},${d.y}`;
  }
};

// a standing object's look apart from where it stands; flat pieces and smart pieces are never here,
// but are kept apart to be safe
const sharedLook = (d: Drawable): string | null => {
  if (d.kind !== 'object') return null;
  const def = getObjectDef(d.defId);
  if (def.marks || def.smart) return null;
  return `${d.defId}|${d.rotation}|${d.alpha}|${d.sink ?? 0}`;
};

export const createStanding = (draw: Draw) => {
  // its children are only added, removed, reordered or redrawn, so Pixi keeps their batches between frames
  const container = new Container({ isRenderGroup: true });
  const shapes = new Map<string, GraphicsContext>();
  const kept = new Map<string, Entry>();
  let order: readonly string[] = [];

  const shapeFor = (look: string, d: Drawable): GraphicsContext => {
    const known = shapes.get(look);
    if (known) return known;
    const g = new Graphics();
    draw(g, { ...d, x: 0, y: 0 });
    shapes.set(look, g.context);
    return g.context;
  };

  // `sorted` in depth order, then the ghosts that go on top of everything
  const sync = (sorted: readonly Drawable[], onTop: readonly Drawable[]): void => {
    let ghost = 0;
    const list = [...sorted.map((d) => ({ d, onTop: false })), ...onTop.map((d) => ({ d, onTop: true }))];
    const keys = list.map(({ d }) => {
      const isGhost = d.kind === 'object' && d.alpha < 1; // placed objects are drawn solid, ghosts faded
      const key = keyOf(d, isGhost ? ghost++ : null);
      const shared = sharedLook(d);
      const look = shared ?? JSON.stringify(d);
      let e = kept.get(key);
      if (!e) {
        e = { g: new Graphics(), look: '', at: '', shared: false };
        kept.set(key, e);
      }
      if (e.look !== look) {
        if (shared !== null) e.g.context = shapeFor(shared, d);
        else {
          if (e.shared) e.g.context = new GraphicsContext(); // never clear a shape others use
          e.g.clear();
          draw(e.g, d);
        }
        e.look = look;
        e.shared = shared !== null;
      }
      // a shared shape is drawn at the origin and moved to its tile; others are drawn in place
      const at = shared !== null ? `${d.x},${d.y}` : '0,0';
      if (e.at !== at) {
        const s = shared !== null ? toScreen(d.x, d.y) : { sx: 0, sy: 0 };
        e.g.position.set(s.sx, s.sy);
        e.at = at;
      }
      return key;
    });

    // drop what is gone (a shared shape stays cached for the next copy), then restore the order if it changed
    const live = new Set(keys);
    kept.forEach((e, key) => {
      if (live.has(key)) return;
      e.g.destroy();
      kept.delete(key);
    });
    if (keys.length !== order.length || keys.some((k, i) => k !== order[i])) {
      container.removeChildren();
      if (keys.length) container.addChild(...keys.map((k) => kept.get(k)!.g));
      order = keys;
    }
  };

  return { container, sync };
};
