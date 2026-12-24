import type { Point, Sdf } from './sdf.ts';

/** Square grid of distances covering the 24 x 24 drawing area. */
export interface Grid {
  n: number;
  step: number;
  data: Float32Array;
}
/** One outline with the holes that sit inside it. */
export interface Region {
  outer: Point[];
  holes: Point[][];
}

export const SIZE = 24;
const PAD = 1.5;
/** The grid is a little larger than the drawing, so grown outlines still fit. */
export const ORIGIN = -PAD;
export const SPAN = SIZE + PAD * 2;

export function sampleGrid(f: Sdf, n: number): Grid {
  const step = SPAN / (n - 1);
  const data = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = f(ORIGIN + i * step, ORIGIN + j * step);
  return { n, step, data };
}

/**
 * Same as `sampleGrid`, but only calls the shape close to its outline.
 * Far away the coarse value is enough, because just the sign matters there.
 */
export function sampleOutline(f: Sdf, n: number): Grid {
  const step = SPAN / (n - 1);
  const data = new Float32Array(n * n);
  const block = 6;
  for (let j = 0; j < n; j += block) {
    for (let i = 0; i < n; i += block) {
      const mid = f(ORIGIN + (i + block / 2) * step, ORIGIN + (j + block / 2) * step);
      const near = Math.abs(mid) < block * step * 1.3;
      for (let y = j; y < Math.min(n, j + block); y++) {
        for (let x = i; x < Math.min(n, i + block); x++) {
          data[y * n + x] = near ? f(ORIGIN + x * step, ORIGIN + y * step) : mid;
        }
      }
    }
  }
  return { n, step, data };
}

export function gridAt(g: Grid, x: number, y: number): number {
  const u = Math.min(g.n - 1.001, Math.max(0, (x - ORIGIN) / g.step));
  const v = Math.min(g.n - 1.001, Math.max(0, (y - ORIGIN) / g.step));
  const i = u | 0;
  const j = v | 0;
  const fx = u - i;
  const fy = v - j;
  const k = j * g.n + i;
  const d = g.data;
  return (d[k] * (1 - fx) + d[k + 1] * fx) * (1 - fy) + (d[k + g.n] * (1 - fx) + d[k + g.n + 1] * fx) * fy;
}

export const mapGrid = (g: Grid, f: (d: number) => number): Grid => ({ ...g, data: g.data.map(f) });

/** Marching squares: closed outlines of the area where the grid is below `level`. */
export function trace(g: Grid, level = 0): Point[][] {
  const { n, step, data } = g;
  const val = (i: number, j: number) =>
    i <= 0 || j <= 0 || i >= n - 1 || j >= n - 1 ? 1 : data[j * n + i] - level || 1e-6;
  const next = new Map<number, number>();
  const points = new Map<number, Point>();
  // Edge ids: even = horizontal edge from (i, j), odd = vertical edge from (i, j).
  const edge = (i: number, j: number, vertical: boolean): number => {
    const id = (j * n + i) * 2 + (vertical ? 1 : 0);
    if (!points.has(id)) {
      const a = val(i, j);
      const b = vertical ? val(i, j + 1) : val(i + 1, j);
      const t = a / (a - b);
      points.set(id, [ORIGIN + (i + (vertical ? 0 : t)) * step, ORIGIN + (j + (vertical ? t : 0)) * step]);
    }
    return id;
  };
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = val(i, j);
      const b = val(i + 1, j);
      const c = val(i + 1, j + 1);
      const d = val(i, j + 1);
      const code = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const T = () => edge(i, j, false);
      const R = () => edge(i + 1, j, true);
      const B = () => edge(i, j + 1, false);
      const L = () => edge(i, j, true);
      const link = (from: number, to: number) => next.set(from, to);
      switch (code) {
        case 1: link(L(), T()); break;
        case 2: link(T(), R()); break;
        case 3: link(L(), R()); break;
        case 4: link(R(), B()); break;
        case 6: link(T(), B()); break;
        case 7: link(L(), B()); break;
        case 8: link(B(), L()); break;
        case 9: link(B(), T()); break;
        case 11: link(B(), R()); break;
        case 12: link(R(), L()); break;
        case 13: link(R(), T()); break;
        case 14: link(T(), L()); break;
        case 5:
          if (a + b + c + d < 0) { link(L(), B()); link(R(), T()); } else { link(L(), T()); link(R(), B()); }
          break;
        case 10:
          if (a + b + c + d < 0) { link(T(), L()); link(B(), R()); } else { link(T(), R()); link(B(), L()); }
          break;
      }
    }
  }
  const loops: Point[][] = [];
  while (next.size) {
    const start = next.keys().next().value as number;
    const loop: Point[] = [];
    let at: number | undefined = start;
    while (at !== undefined && next.has(at)) {
      loop.push(points.get(at)!);
      const to: number = next.get(at)!;
      next.delete(at);
      at = to;
    }
    if (loop.length > 3 && Math.abs(area(loop)) > 0.05) loops.push(loop.reverse());
  }
  return loops;
}

/** Signed area; positive for outer outlines produced by `trace`. */
export function area(p: Point[]): number {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
}

export function contains(p: Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Ramer-Douglas-Peucker on a closed loop, returning the indices to keep. */
export function simplifyIndices(loop: Point[], tolerance: number): number[] {
  const far = loop.reduce((best, p, i) => {
    const d = (p[0] - loop[0][0]) ** 2 + (p[1] - loop[0][1]) ** 2;
    return d > best.d ? { d, i } : best;
  }, { d: -1, i: 0 }).i;
  const run = (from: number, to: number): number[] => {
    const a = loop[from];
    const b = loop[to % loop.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1e-9;
    let worst = 0;
    let at = -1;
    for (let k = from + 1; k < to; k++) {
      const d = Math.abs((loop[k][0] - a[0]) * dy - (loop[k][1] - a[1]) * dx) / len;
      if (d > worst) { worst = d; at = k; }
    }
    return worst > tolerance ? [...run(from, at), ...run(at, to)] : [from];
  };
  return [...run(0, far), ...run(far, loop.length)];
}

export const simplify = (loop: Point[], tolerance: number): Point[] =>
  simplifyIndices(loop, tolerance).map((i) => loop[i]);

/** Sorts loops into outlines and the holes that belong to them. */
export function regions(loops: Point[][]): Region[] {
  const outers = loops.filter((l) => area(l) > 0).map((outer) => ({ outer, holes: [] as Point[][] }));
  for (const hole of loops) {
    if (area(hole) > 0) continue;
    const owner = outers
      .filter((o) => contains(o.outer, hole[0][0], hole[0][1]))
      .sort((a, b) => area(a.outer) - area(b.outer))[0];
    owner?.holes.push(hole);
  }
  return outers;
}

export interface Nearest {
  distance: number;
  /** Length along the outline, used to place wrinkles and stitches. */
  along: number;
}

/**
 * Exact signed distances to a set of loops.
 * Each node learns its nearest segment from its neighbours in two sweeps, so only a few
 * segments are tested per node instead of all of them.
 */
export function distanceField(loops: Point[][], n: number): { grid: Grid; nearest: (x: number, y: number) => Nearest } {
  const list: number[] = [];
  let run = 0;
  for (const l of loops) {
    for (let i = 0; i < l.length; i++) {
      const a = l[i];
      const b = l[(i + 1) % l.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      list.push(a[0], a[1], (b[0] - a[0]) / len, (b[1] - a[1]) / len, len, run);
      run += len;
    }
    run += 7;
  }
  const seg = new Float64Array(list);
  const step = SPAN / (n - 1);
  const data = new Float32Array(n * n).fill(Infinity);
  const owner = new Int32Array(n * n).fill(-1);

  let along = 0;
  const measure = (k: number, x: number, y: number): number => {
    const px = x - seg[k];
    const py = y - seg[k + 1];
    const t = Math.min(seg[k + 4], Math.max(0, px * seg[k + 2] + py * seg[k + 3]));
    along = seg[k + 5] + t;
    return Math.hypot(px - seg[k + 2] * t, py - seg[k + 3] * t);
  };
  const offer = (node: number, k: number, x: number, y: number) => {
    const d = measure(k, x, y);
    if (d < data[node]) {
      data[node] = d;
      owner[node] = k;
    }
  };
  // Every segment claims the nodes right next to it.
  const cell = (v: number) => (v - ORIGIN) / step;
  for (let k = 0; k < seg.length; k += 6) {
    const x2 = seg[k] + seg[k + 2] * seg[k + 4];
    const y2 = seg[k + 1] + seg[k + 3] * seg[k + 4];
    const i1 = Math.min(n - 1, Math.ceil(cell(Math.max(seg[k], x2))) + 1);
    const j1 = Math.min(n - 1, Math.ceil(cell(Math.max(seg[k + 1], y2))) + 1);
    for (let j = Math.max(0, Math.floor(cell(Math.min(seg[k + 1], y2))) - 1); j <= j1; j++) {
      for (let i = Math.max(0, Math.floor(cell(Math.min(seg[k], x2))) - 1); i <= i1; i++) offer(j * n + i, k, ORIGIN + i * step, ORIGIN + j * step);
    }
  }
  // Then the claims spread, down the grid and back up.
  const learn = (i: number, j: number, di: number, dj: number) => {
    if (i + di < 0 || i + di >= n || j + dj < 0 || j + dj >= n) return;
    const node = j * n + i;
    const k = owner[node + dj * n + di];
    if (k >= 0 && k !== owner[node]) offer(node, k, ORIGIN + i * step, ORIGIN + j * step);
  };
  for (const dir of [1, -1]) {
    for (let a = 0; a < n; a++) {
      const j = dir > 0 ? a : n - 1 - a;
      for (let i = 0; i < n; i++) {
        learn(i, j, -1, 0);
        learn(i, j, 0, -dir);
        learn(i, j, -1, -dir);
        learn(i, j, 1, -dir);
      }
      for (let i = n - 1; i >= 0; i--) learn(i, j, 1, 0);
    }
  }
  // Inside or outside: count crossings along each row.
  const flips = new Uint8Array(n * n);
  for (const l of loops) {
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const [ax, ay] = l[i];
      const [bx, by] = l[j];
      if (ay === by) continue;
      const lo = Math.max(0, Math.floor(cell(Math.min(ay, by))));
      const hi = Math.min(n - 1, Math.ceil(cell(Math.max(ay, by))));
      for (let r = lo; r <= hi; r++) {
        const y = ORIGIN + r * step;
        if (ay > y === by > y) continue;
        const c = Math.max(0, Math.floor(cell(((bx - ax) * (y - ay)) / (by - ay) + ax)) + 1);
        if (c < n) flips[r * n + c] ^= 1;
      }
    }
  }
  for (let r = 0; r < n; r++) {
    let inside = 0;
    for (let c = 0; c < n; c++) {
      inside ^= flips[r * n + c];
      if (inside) data[r * n + c] *= -1;
    }
  }

  const nearest = (x: number, y: number): Nearest => {
    const i = Math.min(n - 2, Math.max(0, Math.floor(cell(x))));
    const j = Math.min(n - 2, Math.max(0, Math.floor(cell(y))));
    const best = { distance: Infinity, along: 0 };
    for (const node of [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1]) {
      const d = measure(owner[node], x, y);
      if (d < best.distance) {
        best.distance = d;
        best.along = along;
      }
    }
    return best;
  };
  return { grid: { n, step, data }, nearest };
}
