import { gridAt } from '../icons/contour.ts';
import type { Layer } from '../icons/icon.ts';
import type { MeshBuilder } from './mesh-builder.ts';

/**
 * Blows a flat outline up like a foil balloon.
 * Solving a membrane under even pressure gives a smooth height without ridges.
 */
export function inflate(m: MeshBuilder, layer: Layer, z: number, fullness: number): void {
  const { n, step, data } = layer.grid;
  const u = new Float32Array(n * n);
  const inside: number[] = [];
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) if (data[j * n + i] < 0) inside.push(j * n + i);
  const around = [-1, 1, -n, n];
  // Neighbours outside the outline are mirrored so that the height is exactly zero on the outline.
  const ghost = (k: number, o: number) => {
    const t = Math.max(0.15, data[k] / (data[k] - data[o]));
    return (1 - t) / t;
  };
  const weight = new Float32Array(n * n);
  for (const k of inside) weight[k] = around.reduce((s, d) => s + (data[k + d] < 0 ? 1 : 1 + ghost(k, k + d)), 0);
  for (let pass = 0; pass < 110; pass++) {
    for (const k of inside) {
      const next = (u[k - 1] + u[k + 1] + u[k - n] + u[k + n] + step * step) / weight[k];
      u[k] += 1.88 * (next - u[k]);
    }
  }
  const height = (v: number) => fullness * Math.sqrt(Math.max(0, 2 * v));
  const x = (i: number) => -1.5 + i * step;

  const wrinkle = (px: number, py: number, ox: number, oy: number): [number, number] => {
    const near = layer.nearest(px, py);
    const a = 0.3 * Math.exp(-near.distance / 0.8) * Math.sin(near.along * 6.4);
    return [-oy * a, ox * a];
  };
  const outward = (px: number, py: number): [number, number] => {
    const gx = gridAt(layer.grid, px + 0.15, py) - gridAt(layer.grid, px - 0.15, py);
    const gy = gridAt(layer.grid, px, py + 0.15) - gridAt(layer.grid, px, py - 0.15);
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  };

  for (const side of [1, -1]) {
    const nodes = new Map<number, number>();
    const node = (k: number) => {
      let id = nodes.get(k);
      if (id === undefined) {
        const val = (d: number) => (data[k + d] < 0 ? u[k + d] : -u[k] * ghost(k, k + d));
        const gx = (val(1) - val(-1)) / (2 * step);
        const gy = (val(n) - val(-n)) / (2 * step);
        const px = x(k % n), py = x((k / n) | 0);
        const h = height(u[k]);
        const [ox, oy] = outward(px, py);
        const [wx, wy] = wrinkle(px, py, ox, oy);
        const steep = fullness * fullness;
        const l = Math.hypot(gx * steep, gy * steep, h) || 1;
        id = m.vertex(px, py, z + side * h, (-gx * steep) / l + wx, (-gy * steep) / l + wy, (side * h) / l);
        nodes.set(k, id);
      }
      return id;
    };
    const edges = new Map<number, number>();
    const edge = (a: number, b: number) => {
      const key = a * 2 + (b - a === 1 ? 0 : 1);
      let id = edges.get(key);
      if (id === undefined) {
        const t = data[a] / (data[a] - data[b]);
        const px = x(a % n) + (b - a === 1 ? t * step : 0);
        const py = x((a / n) | 0) + (b - a === 1 ? 0 : t * step);
        const [ox, oy] = outward(px, py);
        const [wx, wy] = wrinkle(px, py, ox, oy);
        id = m.vertex(px, py, z, ox + wx, oy + wy, side * 0.12);
        edges.set(key, id);
      }
      return id;
    };
    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const k = j * n + i;
        const q = [k, k + 1, k + n + 1, k + n];
        const poly: number[] = [];
        for (let s = 0; s < 4; s++) {
          const a = q[s], b = q[(s + 1) % 4];
          if (data[a] < 0) poly.push(node(a));
          if (data[a] < 0 !== data[b] < 0) poly.push(edge(Math.min(a, b), Math.max(a, b)));
        }
        for (let s = 1; s < poly.length - 1; s++) m.tri(poly[0], poly[s], poly[s + 1]);
      }
    }
  }
}
