import { gridAt, mapGrid } from '../icons/contour.ts';
import type { Grid } from '../icons/contour.ts';
import { regionsAt } from '../icons/icon.ts';
import type { Icon, Layer } from '../icons/icon.ts';
import type { Point } from '../icons/sdf.ts';
import { inflate } from './inflate.ts';
import { MeshBuilder } from './mesh-builder.ts';
import type { MeshData } from './mesh-builder.ts';
import type { PackId } from './packs.ts';

export type Role = 'main' | 'accent' | 'trim';
export interface ForgedPart {
  role: Role;
  mesh: MeshData;
}
export interface Forged {
  parts: ForgedPart[];
  /** Height of the finished object in icon units, resting on zero. */
  depth: number;
}

type Builders = Record<Role, MeshBuilder>;
const noise = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** True when the accent is drawn on top of the main shape instead of beside it. */
function accentOnTop({ main, accent }: Icon): boolean {
  if (!accent) return false;
  let inside = 0, total = 0;
  accent.grid.data.forEach((d, k) => {
    if (d < -0.1) {
      total++;
      if (main.grid.data[k] < 0) inside++;
    }
  });
  return inside > total * 0.4;
}

/** Area of `a` with a margin kept clear around `b`. */
const carve = (a: Grid, b: Grid | undefined, gap: number): Grid =>
  b ? { ...a, data: a.data.map((d, i) => Math.max(d, gap - b.data[i])) } : a;

const layersOf = (icon: Icon) =>
  [['main', icon.main], ['accent', icon.accent]].filter((l): l is ['main' | 'accent', Layer] => !!l[1]);

const block = (icon: Icon, m: Builders, top: boolean) => {
  m.main.solid(regionsAt(icon.main.grid, 0), 0, 3.4, { bevel: 0.42, back: true });
  if (icon.accent) m.accent.solid(regionsAt(icon.accent.grid, 0), top ? 3 : 0, top ? 4.4 : 3.4, { bevel: 0.42, back: true });
};

const cube = (icon: Icon, m: Builders) => {
  const covered = (l: Layer | undefined, x: number, y: number) => {
    if (!l) return false;
    let hit = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (gridAt(l.grid, x - 0.33 + a * 0.33, y - 0.33 + b * 0.33) < 0) hit++;
    return hit > 4;
  };
  for (let j = -1; j < 25; j++) {
    for (let i = -1; i < 25; i++) {
      const x = i + 0.5, y = j + 0.5, r = 0.47;
      const accent = covered(icon.accent, x, y);
      if (!accent && !covered(icon.main, x, y)) continue;
      const v = noise(i, j);
      m[accent ? 'accent' : 'main'].piece([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], 0,
        2.2 + v * 0.35 + (accent ? 0.6 : 0), 0.13, 0.9 + v * 0.14);
    }
  }
};

const paper = (icon: Icon, m: Builders, top: boolean) => {
  m.trim.solid(regionsAt(icon.main.grid, 0.75), 0, 0.22);
  if (icon.accent && !top) m.trim.solid(regionsAt(icon.accent.grid, 0.75), 0, 0.2);
  for (const [role, layer] of layersOf(icon)) {
    const start = role === 'accent' && top ? 2.6 : 0.75;
    [0, -0.95, -1.9, -2.9].forEach((level, k) => {
      m[role].solid(regionsAt(layer.grid, level, 0.03), start + k * 0.62, start + k * 0.62 + 0.22, { shade: 0.78 + k * 0.17 });
    });
  }
};

const mosaic = (icon: Icon, m: Builders) => {
  m.trim.solid(regionsAt(icon.main.grid, 0.4), 0, 0.9, { bevel: 0.25 });
  if (icon.accent) m.trim.solid(regionsAt(icon.accent.grid, 0.4), 0, 0.88, { bevel: 0.25 });
  const size = 1.62, half = 0.7;
  for (const [role, layer] of layersOf(icon)) {
    const grid = role === 'main' ? carve(layer.grid, icon.accent?.grid, 0.1) : layer.grid;
    const at = (x: number, y: number) => gridAt(grid, x, y) + 0.06;
    for (let j = -1; j < 17; j++) {
      for (let i = -1; i < 17; i++) {
        const cx = (i + 0.35) * size, cy = (j + 0.35) * size;
        const turn = (noise(i + 5, j) - 0.5) * 0.14;
        const rim: Point[] = [];
        for (let s = 0; s < 24; s++) {
          const e = (s % 6) / 6 * 2 - 1;
          const [px, py] = [[e, -1], [1, e], [-e, 1], [-1, -e]][(s / 6) | 0];
          rim.push([cx + half * (px - py * turn), cy + half * (py + px * turn)]);
        }
        const inside = rim.map((p) => at(p[0], p[1]) < 0);
        if (!inside.some(Boolean)) continue;
        // Follow the edge of the tile and cut it where the drawing ends.
        const poly: Point[] = [];
        rim.forEach((p, s) => {
          const q = rim[(s + 1) % 24];
          if (inside[s] && (s % 6 === 0 || !inside[(s + 23) % 24] || !inside[(s + 1) % 24])) poly.push(p);
          if (inside[s] !== inside[(s + 1) % 24]) {
            const a = at(p[0], p[1]), b = at(q[0], q[1]);
            const t = a / (a - b);
            poly.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          }
        });
        if (poly.length < 3) continue;
        const mx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
        const my = poly.reduce((s, p) => s + p[1], 0) / poly.length;
        let area = 0;
        poly.forEach((p, s) => { const q = poly[(s + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; });
        if (Math.abs(area) / 2 < 0.16 || at(mx, my) > 0.1) continue;
        const v = noise(i, j * 3 + 1);
        m[role].piece(poly, 0.8, 1.5 + v * 0.3, 0.11, 0.72 + v * 0.42, [(noise(j, i) - 0.5) * 0.22, (noise(i, j + 9) - 0.5) * 0.22, 1]);
      }
    }
  }
};

const balloon = (icon: Icon, m: Builders, top: boolean) => {
  const height = (l: Layer) => Math.min(4, -Math.min(...l.grid.data) * 0.85);
  const centre = Math.max(...layersOf(icon).map(([, l]) => height(l)));
  for (const [role, layer] of layersOf(icon)) {
    const z = role === 'accent' && top ? centre + height(icon.main) * 0.72 : centre;
    inflate(m[role], layer, z, 0.86);
    if (!(role === 'accent' && top)) m[role].solid(regionsAt(layer.grid, 0.38), z - 0.05, z + 0.05, { shade: 0.92 });
  }
};

const wire = (icon: Icon, m: Builders) => {
  for (const [role, layer] of layersOf(icon)) {
    let found = regionsAt(layer.grid, -0.5, 0.01);
    if (!found.length) found = regionsAt(layer.grid, -0.2, 0.01);
    for (const region of found) {
      for (const loop of [region.outer, ...region.holes]) {
        const even: Point[] = [];
        loop.forEach((p, i) => {
          const q = loop[(i + 1) % loop.length];
          const parts = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.9));
          for (let s = 0; s < parts; s++) even.push([p[0] + ((q[0] - p[0]) * s) / parts, p[1] + ((q[1] - p[1]) * s) / parts]);
        });
        const soft = even.flatMap((p, i): Point[] => {
          const q = even[(i + 1) % even.length];
          return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
        });
        if (soft.length > 7) m[role].tube(soft, 0.52, role === 'accent' ? 1.5 : 0.55);
      }
    }
  }
};

const stitch = (icon: Icon, m: Builders, top: boolean) => {
  m.trim.solid(regionsAt(icon.main.grid, 0.9), 0, 0.7, { bevel: 0.3 });
  if (icon.accent && !top) m.trim.solid(regionsAt(icon.accent.grid, 0.9), 0, 0.68, { bevel: 0.3 });
  for (const [role, layer] of layersOf(icon)) {
    const over = role === 'accent' && top;
    const z = over ? 1.2 : 0.65;
    const angle = role === 'accent' ? -0.7 : 0.5;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const at = (a: number, b: number): Point => [12 + a * dx - b * dy, 12 + a * dy + b * dx];
    const inside = (a: number, b: number) => gridAt(layer.grid, ...at(a, b)) < -0.55;
    for (let row = -40; row <= 40; row++) {
      const b = row * 0.44;
      let from: number | undefined;
      for (let a = -18; a <= 18; a += 0.18) {
        const on = inside(a, b);
        if (on && from === undefined) from = a;
        if ((!on || a > 17.7) && from !== undefined) {
          let s = from;
          const shift = (((row * 5) % 8) + 8) % 8 * 0.36;
          while (s < a - 0.2) {
            const e = Math.min(a, (Math.floor((s - shift) / 2.9 + 0.001) + 1) * 2.9 + shift);
            const end = a - e < 0.7 ? a : e;
            m[role].thread(...at(s, b), ...at(end, b), 0.27, z, 0.2, 0.9 + noise(row, Math.round(s * 3)) * 0.16);
            s = end;
          }
          from = undefined;
        }
      }
    }
    // Border of short stitches across the outline.
    for (const loop of layer.loops) {
      let walked = 0, next = 0;
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % loop.length];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 1e-5) return;
        const nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l;
        while (next <= walked + l) {
          const t = (next - walked) / l;
          const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
          const lean = 0.18;
          m[role].thread(x + nx * 0.2 + ny * lean, y + ny * 0.2 - nx * lean, x - nx * 0.95 - ny * lean, y - ny * 0.95 + nx * lean, 0.25, z + 0.08, 0.3, 0.94 + noise(next, i) * 0.12);
          next += 0.4;
        }
        walked += l;
      });
    }
  }
};

const enamel = (icon: Icon, m: Builders, top: boolean) => {
  for (const [role, layer] of layersOf(icon)) {
    const base = role === 'accent' && top ? 1.6 : 0;
    const rim = mapGrid(layer.grid, (d) => Math.max(d - 0.3, -(d + 0.42)));
    m.trim.solid(regionsAt(layer.grid, 0.3), base, base + 1, { shade: 0.9 });
    m.trim.solid(regionsAt(rim, 0), base + 0.9, base + 2.3, { bevel: 0.24 });
    m[role].solid(regionsAt(layer.grid, -0.4), base + 0.9, base + 1.95, { bevel: 0.3 });
  }
};

const MAKERS: Record<PackId, (icon: Icon, m: Builders, top: boolean) => void> = {
  block, cube, paper, mosaic, balloon, wire, stitch, enamel,
};

export function forge(icon: Icon, pack: PackId): Forged {
  const builders: Builders = { main: new MeshBuilder(), accent: new MeshBuilder(), trim: new MeshBuilder() };
  MAKERS[pack](icon, builders, accentOnTop(icon));
  let depth = 0;
  const parts = (Object.keys(builders) as Role[]).filter((r) => !builders[r].empty).map((role) => {
    const mesh = builders[role].build();
    for (let i = 2; i < mesh.position.length; i += 3) depth = Math.max(depth, mesh.position[i]);
    return { role, mesh };
  });
  return { parts, depth };
}
