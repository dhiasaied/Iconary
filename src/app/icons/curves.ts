import { simplifyIndices } from './contour.ts';
import type { Point } from './sdf.ts';

/** Turns traced outlines into compact cubic curves (Schneider's fitting method). */
type Cubic = [Point, Point, Point, Point];

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const add = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const unit = (a: Point): Point => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
const at = (c: Cubic, t: number): Point => {
  const s = 1 - t;
  const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  return [0, 1].map((k) => w.reduce((sum, v, i) => sum + v * c[i][k], 0)) as Point;
};

function fit(p: Point[], t1: Point, t2: Point, error: number, depth = 0): Cubic[] {
  const first = p[0];
  const last = p[p.length - 1];
  const chord = Math.hypot(last[0] - first[0], last[1] - first[1]);
  if (p.length === 2) return [[first, add(first, t1, chord / 3), add(last, t2, chord / 3), last]];
  const u = [0];
  for (let i = 1; i < p.length; i++) u.push(u[i - 1] + Math.hypot(...sub(p[i], p[i - 1])));
  const total = u[u.length - 1];
  for (let i = 0; i < u.length; i++) u[i] /= total;

  let c: Cubic = [first, first, last, last];
  let worst = 0;
  let split = p.length >> 1;
  for (let pass = 0; pass < 4; pass++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    for (let i = 0; i < p.length; i++) {
      const t = u[i];
      const s = 1 - t;
      const a1: Point = [t1[0] * 3 * s * s * t, t1[1] * 3 * s * s * t];
      const a2: Point = [t2[0] * 3 * s * t * t, t2[1] * 3 * s * t * t];
      c00 += dot(a1, a1); c01 += dot(a1, a2); c11 += dot(a2, a2);
      const rest = sub(p[i], at([first, first, last, last], t));
      x0 += dot(a1, rest); x1 += dot(a2, rest);
    }
    const det = c00 * c11 - c01 * c01;
    let l = det ? (x0 * c11 - x1 * c01) / det : 0;
    let r = det ? (c00 * x1 - c01 * x0) / det : 0;
    if (l < chord * 1e-3 || r < chord * 1e-3 || l > total || r > total) l = r = chord / 3;
    c = [first, add(first, t1, l), add(last, t2, r), last];
    worst = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const q = sub(at(c, u[i]), p[i]);
      const d = dot(q, q);
      if (d > worst) { worst = d; split = i; }
    }
    if (worst < error * error) return [c];
    // Newton step: move each parameter towards its closest point on the curve.
    for (let i = 1; i < p.length - 1; i++) {
      const h = 1e-3;
      const q = sub(at(c, u[i]), p[i]);
      const d1 = sub(at(c, u[i] + h), at(c, u[i] - h)).map((v) => v / (2 * h)) as Point;
      const step = dot(q, d1) / (dot(d1, d1) || 1);
      u[i] = Math.min(1, Math.max(0, u[i] - step));
    }
  }
  if (depth > 12) return [c];
  const mid = unit(sub(p[Math.max(0, split - 1)], p[Math.min(p.length - 1, split + 1)]));
  return [
    ...fit(p.slice(0, split + 1), t1, mid, error, depth + 1),
    ...fit(p.slice(split), [-mid[0], -mid[1]], t2, error, depth + 1),
  ];
}

const num = (v: number) => String(Math.round(v * 100) / 100);

/** SVG path data for one closed loop: true lines where it is straight, fitted curves in the bends. */
export function loopToPath(loop: Point[], error = 0.02): string {
  const n = loop.length;
  const keys = simplifyIndices(loop, 0.012);
  const m = keys.length;
  const key = (k: number) => loop[keys[((k % m) + m) % m]];
  const dir = (k: number) => unit(sub(key(k + 1), key(k)));
  const size = (k: number) => Math.hypot(...sub(key(k + 1), key(k)));
  const isLine = (k: number) => size(((k % m) + m) % m) > 1.1;
  const angle = (k: number) => Math.acos(Math.max(-1, Math.min(1, dot(dir(k - 1), dir(k)))));
  const isBreak = (k: number) => isLine(k - 1) || isLine(k) || angle(k) > 0.8;

  let start = 0;
  while (start < m && !isBreak(start)) start++;
  const closedCurve = start === m;
  if (closedCurve) start = 0;

  let d = `M${key(start).map(num).join(' ')}`;
  let k = start;
  while (k < start + m) {
    if (isLine(k)) {
      d += `L${key(++k).map(num).join(' ')}`;
      continue;
    }
    let end = k + 1;
    while (end < start + m && !isBreak(end) && !(closedCurve && end - k >= m >> 1 && k === start)) end++;
    const run: Point[] = [];
    const from = keys[k % m];
    let to = keys[end % m];
    if (to <= from) to += n;
    for (let i = from; i <= to; i++) run.push(loop[i % n]);
    // A bend that continues a line, or the other half of a closed curve, starts in the same direction.
    const tangent = (at: number, own: Point): Point => {
      if (closedCurve) return unit(add(dir(at - 1), dir(at)));
      if (angle(at) > 0.6) return own;
      return isLine(at - 1) ? dir(at - 1) : isLine(at) ? dir(at) : own;
    };
    const t1 = tangent(k, dir(k));
    const t2 = tangent(end, dir(end - 1));
    for (const c of fit(run, t1, [-t2[0], -t2[1]], error)) d += `C${c.slice(1).map((p) => p.map(num).join(' ')).join(' ')}`;
    k = end;
  }
  return `${d}Z`;
}
