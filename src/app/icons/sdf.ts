/**
 * A small language for drawing icons on a 24 x 24 grid (y points down).
 * Every shape is a signed distance function: negative inside, positive outside.
 */
export type Sdf = (x: number, y: number) => number;
export type Point = [number, number];

const { min, max, abs, hypot, sqrt, cos, sin, PI } = Math;
const rad = (deg: number) => (deg * PI) / 180;

export const circle = (cx: number, cy: number, r: number): Sdf => (x, y) => hypot(x - cx, y - cy) - r;

export const ellipse = (cx: number, cy: number, rx: number, ry: number): Sdf => (x, y) =>
  (hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry);

/** Box given by its centre, full size and corner radius. */
export const box = (cx: number, cy: number, w: number, h: number, r = 0): Sdf => (x, y) => {
  const qx = abs(x - cx) - w / 2 + r;
  const qy = abs(y - cy) - h / 2 + r;
  return hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r;
};

/** Straight stroke with round ends. */
export const cap = (x1: number, y1: number, x2: number, y2: number, w = 2): Sdf => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = dx * dx + dy * dy || 1e-9;
  return (x, y) => {
    const t = min(1, max(0, ((x - x1) * dx + (y - y1) * dy) / len));
    return hypot(x - x1 - dx * t, y - y1 - dy * t) - w / 2;
  };
};

export const line = (points: Point[], w = 2): Sdf =>
  union(...points.slice(1).map((p, i) => cap(points[i][0], points[i][1], p[0], p[1], w)));

/** Stroke whose radius changes from r1 to r2. */
export const taper = (x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): Sdf => {
  const h = hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / h;
  const uy = (y2 - y1) / h;
  const b = (r1 - r2) / h;
  const a = sqrt(max(0, 1 - b * b));
  return (x, y) => {
    const px = x - x1;
    const py = y - y1;
    const along = px * ux + py * uy;
    const side = abs(px * uy - py * ux);
    const k = along * a - side * b;
    if (k < 0) return hypot(px, py) - r1;
    if (k > a * h) return hypot(x - x2, y - y2) - r2;
    return side * a + along * b - r1;
  };
};

/** Pointed leaf shape between two points. */
export const lens = (x1: number, y1: number, x2: number, y2: number, w: number): Sdf => {
  const half = hypot(x2 - x1, y2 - y1) / 2;
  const r = (half * half + (w * w) / 4) / w;
  const off = r - w / 2;
  const nx = -(y2 - y1) / (2 * half);
  const ny = (x2 - x1) / (2 * half);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return both(circle(mx + nx * off, my + ny * off, r), circle(mx - nx * off, my - ny * off, r));
};

/** Closed polygon, grown by r so that its corners are round. */
export const poly = (pts: Point[], r = 0): Sdf => (x, y) => {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    const ex = bx - ax;
    const ey = by - ay;
    const t = min(1, max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1e-9)));
    const qx = x - ax - ex * t;
    const qy = y - ay - ey * t;
    d = min(d, qx * qx + qy * qy);
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return (inside ? -sqrt(d) : sqrt(d)) - r;
};

/** Smooth closed curve through the given points. */
export const blob = (pts: Point[]): Sdf => {
  const out: Point[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let s = 0; s < 10; s++) {
      const t = s / 10;
      const at = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return poly(out);
};

export const ring = (cx: number, cy: number, r: number, w: number): Sdf => (x, y) =>
  abs(hypot(x - cx, y - cy) - r) - w / 2;

/** Part of a ring, angles in degrees, clockwise from the right. */
export const arc = (cx: number, cy: number, r: number, w: number, from: number, to: number): Sdf => {
  const steps = max(4, Math.ceil(abs(to - from) / 12));
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = rad(from + ((to - from) * i) / steps);
    pts.push([cx + r * cos(a), cy + r * sin(a)]);
  }
  return line(pts, w);
};

/** Vertical wavy stroke. */
export const wave = (x: number, y1: number, y2: number, amp: number, turns: number, w: number): Sdf => {
  const pts: Point[] = [];
  for (let i = 0; i <= 18; i++) pts.push([x + amp * sin((i / 18) * turns * 2 * PI), y1 + ((y2 - y1) * i) / 18]);
  return line(pts, w);
};

export const star = (cx: number, cy: number, r: number, inner = 0.5, points = 5, round = 0.5): Sdf => {
  const pts: Point[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -PI / 2 + (i * PI) / points;
    const q = (i % 2 ? r * inner : r) - round;
    pts.push([cx + q * cos(a), cy + q * sin(a)]);
  }
  return poly(pts, round);
};

export function union(...s: Sdf[]): Sdf {
  return (x, y) => {
    let d = Infinity;
    for (const f of s) d = min(d, f(x, y));
    return d;
  };
}

export function both(...s: Sdf[]): Sdf {
  return (x, y) => {
    let d = -Infinity;
    for (const f of s) d = max(d, f(x, y));
    return d;
  };
}

export const cut = (a: Sdf, ...holes: Sdf[]): Sdf => {
  const h = union(...holes);
  return (x, y) => max(a(x, y), -h(x, y));
};

/** Union with a soft joint of radius k. */
export const blend = (k: number, ...s: Sdf[]): Sdf => (x, y) => {
  let d = s[0](x, y);
  for (let i = 1; i < s.length; i++) {
    const e = s[i](x, y);
    const h = max(k - abs(d - e), 0) / k;
    d = min(d, e) - (h * h * k) / 4;
  }
  return d;
};

export const above = (limit: number): Sdf => (_x, y) => y - limit;
export const below = (limit: number): Sdf => (_x, y) => limit - y;

/** Rotation around the centre of the grid, clockwise. */
export const turn = (s: Sdf, deg: number, cx = 12, cy = 12): Sdf => {
  const c = cos(rad(deg));
  const n = sin(rad(deg));
  return (x, y) => s(cx + (x - cx) * c + (y - cy) * n, cy - (x - cx) * n + (y - cy) * c);
};

/** Left half repeated on the right. */
export const mirror = (s: Sdf): Sdf => (x, y) => min(s(x, y), s(24 - x, y));

/** Copies of a shape spread around the centre. */
export const around = (s: Sdf, count: number, start = 0): Sdf =>
  union(...Array.from({ length: count }, (_, i) => turn(s, start + (360 * i) / count)));
