import { distanceField, regions, sampleOutline, simplify, trace } from './contour.ts';
import type { Grid, Nearest, Region } from './contour.ts';
import { loopToPath } from './curves.ts';
import type { Sdf, Point } from './sdf.ts';

/** One colour of an icon: its distance field and everything derived from it. */
export interface Layer {
  /** Exact signed distance to the outline. */
  grid: Grid;
  loops: Point[][];
  nearest: (x: number, y: number) => Nearest;
  path: string;
}
export interface Icon {
  id: string;
  name: string;
  main: Layer;
  accent?: Layer;
}

const TRACE_N = 217;
const FIELD_N = 109;

/** Outlines of a layer grown (level > 0) or shrunk (level < 0). */
export function regionsAt(grid: Grid, level: number, tolerance = 0.02): Region[] {
  return regions(trace(grid, level).map((l) => simplify(l, tolerance)).filter((l) => l.length > 2));
}

export function makeLayer(shape: Sdf | Point[][]): Layer | undefined {
  // Outlines that were traced before only need their distances.
  const raw = typeof shape === 'function' ? trace(sampleOutline(shape, TRACE_N)) : shape;
  if (!raw.length) return undefined;
  const loops = raw.map((l) => simplify(l, 0.012));
  const { grid, nearest } = distanceField(loops, FIELD_N);
  let path: string | undefined;
  return {
    grid,
    loops,
    nearest,
    get path() {
      return (path ??= raw.map((l) => loopToPath(l)).join(''));
    },
  };
}

export function makeIcon(def: { id: string; name: string; main: Sdf | Point[][]; accent?: Sdf | Point[][] }): Icon {
  const main = makeLayer(def.main);
  const accent = def.accent && makeLayer(def.accent);
  if (!main && !accent) throw new Error(`The icon "${def.name}" is empty.`);
  return main ? { id: def.id, name: def.name, main, accent } : { id: def.id, name: def.name, main: accent! };
}
