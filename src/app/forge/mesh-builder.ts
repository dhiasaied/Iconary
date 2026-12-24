import earcut from 'earcut';
import type { Region } from '../icons/contour.ts';
import type { Point } from '../icons/sdf.ts';

export interface MeshData {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  index: Uint32Array;
}
type V3 = [number, number, number];

/** Collects triangles. Input is in icon space (y down); output is centred on the origin with y up. */
export class MeshBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];

  get empty(): boolean {
    return this.idx.length === 0;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, shade = 1): number {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.pos.push(x - 12, 12 - y, z);
    this.nor.push(nx / l, -ny / l, nz / l);
    this.col.push(shade, shade, shade);
    return this.pos.length / 3 - 1;
  }

  /** Adds a triangle, turning it so that it faces the way its normals point. */
  tri(a: number, b: number, c: number): void {
    const p = this.pos;
    const n = this.nor;
    const [ax, ay, az] = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]];
    const ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az;
    const vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az;
    const facing =
      (uy * vz - uz * vy) * (n[a * 3] + n[b * 3] + n[c * 3]) +
      (uz * vx - ux * vz) * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) +
      (ux * vy - uy * vx) * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
    if (facing >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  /** Flat polygon with holes, facing up or down. */
  cap(loops: Point[][], z: number, up: boolean, shade = 1): void {
    const flat: number[] = [];
    const holes: number[] = [];
    const ids: number[] = [];
    loops.forEach((l, k) => {
      if (k) holes.push(flat.length / 2);
      for (const [x, y] of l) {
        flat.push(x, y);
        ids.push(this.vertex(x, y, z, 0, 0, up ? 1 : -1, shade));
      }
    });
    const t = earcut(flat, holes);
    for (let i = 0; i < t.length; i += 3) this.tri(ids[t[i]], ids[t[i + 1]], ids[t[i + 2]]);
  }

  /** Solid slab with a rounded front edge and, when asked, a rounded back edge. */
  solid(regions: Region[], z0: number, z1: number, o: { bevel?: number; back?: boolean; steps?: number; shade?: number } = {}): void {
    const { bevel = 0, back = false, steps = 3, shade = 1 } = o;
    // Profile from back to front: inset, height and normal direction.
    const profile: { inset: number; z: number; out: number; up: number }[] = [];
    if (back && bevel) {
      for (let s = 0; s < steps; s++) {
        const a = ((s / steps) * Math.PI) / 2;
        profile.push({ inset: bevel * (1 - Math.sin(a)), z: z0 + bevel * (1 - Math.cos(a)), out: Math.sin(a), up: -Math.cos(a) });
      }
      profile.push({ inset: 0, z: z0 + bevel, out: 1, up: 0 });
    } else profile.push({ inset: 0, z: z0, out: 1, up: 0 });
    profile.push({ inset: 0, z: z1 - bevel, out: 1, up: 0 });
    if (bevel) {
      for (let s = 1; s <= steps; s++) {
        const a = ((s / steps) * Math.PI) / 2;
        profile.push({ inset: bevel * (1 - Math.cos(a)), z: z1 - bevel + bevel * Math.sin(a), out: Math.cos(a), up: Math.sin(a) });
      }
    }
    for (const region of regions) {
      const front: Point[][] = [];
      const rear: Point[][] = [];
      for (const loop of [region.outer, ...region.holes]) {
        const n = loop.length;
        const normals = loop.map((p, i): Point => {
          const q = loop[(i + 1) % n];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
        });
        const corners = loop.map((_, i) => {
          const a = normals[(i + n - 1) % n];
          const b = normals[i];
          const c = a[0] * b[0] + a[1] * b[1];
          const k = 1 / Math.max(0.35, 1 + c);
          const miter: Point = [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
          return { miter, smooth: c > 0.62 };
        });
        const inset = (i: number, d: number): Point => [loop[i][0] - corners[i].miter[0] * d, loop[i][1] - corners[i].miter[1] * d];
        const side = (i: number, normal: Point) =>
          profile.map((s) => {
            const p = inset(i, s.inset);
            return this.vertex(p[0], p[1], s.z, normal[0] * s.out, normal[1] * s.out, s.up, shade);
          });
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const a = side(i, corners[i].smooth ? corners[i].miter : normals[i]);
          const b = side(j, corners[j].smooth ? corners[j].miter : normals[i]);
          for (let s = 0; s < profile.length - 1; s++) this.quad(a[s], b[s], b[s + 1], a[s + 1]);
        }
        front.push(loop.map((_, i) => inset(i, bevel)));
        rear.push(loop.map((_, i) => inset(i, back ? bevel : 0)));
      }
      this.cap(front, z1, true, shade);
      this.cap(rear, z0, false, shade);
    }
  }

  /** Small convex piece with a chamfered top, used for cubes and tiles. */
  piece(poly: Point[], z0: number, z1: number, chamfer: number, shade: number, tilt: V3 = [0, 0, 1]): void {
    const n = poly.length;
    const cx = poly.reduce((s, p) => s + p[0], 0) / n;
    const cy = poly.reduce((s, p) => s + p[1], 0) / n;
    const top = poly.map(([x, y]): Point => {
      const l = Math.hypot(x - cx, y - cy) || 1;
      const k = Math.max(0.2, 1 - (chamfer * 1.4) / l);
      return [cx + (x - cx) * k, cy + (y - cy) * k];
    });
    const ids = top.map((p) => this.vertex(p[0], p[1], z1, tilt[0], tilt[1], tilt[2], shade));
    for (let i = 1; i < n - 1; i++) this.tri(ids[0], ids[i], ids[i + 1]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      let nx = poly[j][1] - poly[i][1];
      let ny = poly[i][0] - poly[j][0];
      const l = Math.hypot(nx, ny);
      if (l < 1e-4) continue;
      if (nx * (poly[i][0] - cx) + ny * (poly[i][1] - cy) < 0) { nx = -nx; ny = -ny; }
      nx /= l;
      ny /= l;
      const strip = (p: Point, q: Point, za: number, r: Point, s: Point, zb: number, up: number) => {
        const v = [
          this.vertex(p[0], p[1], za, nx, ny, up, shade), this.vertex(q[0], q[1], za, nx, ny, up, shade),
          this.vertex(s[0], s[1], zb, nx, ny, up, shade), this.vertex(r[0], r[1], zb, nx, ny, up, shade),
        ];
        this.quad(v[0], v[1], v[2], v[3]);
      };
      strip(poly[i], poly[j], z0, poly[i], poly[j], z1 - chamfer, 0);
      strip(poly[i], poly[j], z1 - chamfer, top[i], top[j], z1, 0.9);
    }
    const under = poly.map((p) => this.vertex(p[0], p[1], z0, 0, 0, -1, shade));
    for (let i = 1; i < n - 1; i++) this.tri(under[0], under[i], under[i + 1]);
  }

  /** Raised thread lying on a surface. */
  thread(x1: number, y1: number, x2: number, y2: number, r: number, z: number, arch: number, shade: number): void {
    const l = Math.hypot(x2 - x1, y2 - y1);
    if (l < 1e-3) return;
    const tx = (x2 - x1) / l, ty = (y2 - y1) / l;
    const LONG = 4, ROUND = 3;
    const rows: number[][] = [];
    for (let i = 0; i <= LONG; i++) {
      const t = i / LONG;
      const bow = Math.sin(t * Math.PI);
      const lean = Math.cos(t * Math.PI) * 0.7;
      const rr = r * (0.55 + 0.45 * Math.sqrt(bow));
      const row: number[] = [];
      for (let k = 0; k <= ROUND; k++) {
        const a = (k / ROUND) * Math.PI;
        const s = Math.cos(a), c = Math.sin(a);
        row.push(this.vertex(
          x1 + (x2 - x1) * t - ty * s * rr, y1 + (y2 - y1) * t + tx * s * rr, z + bow * arch + c * rr,
          -ty * s - tx * lean * c, tx * s - ty * lean * c, c + 0.05, shade * (0.82 + 0.18 * bow)));
      }
      rows.push(row);
    }
    for (let i = 0; i < LONG; i++) for (let k = 0; k < ROUND; k++) this.quad(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]);
  }

  /** Closed round wire following a loop. */
  tube(loop: Point[], r: number, z: number, radial = 9): void {
    const n = loop.length;
    const rings = loop.map((p, i) => {
      const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l;
      return Array.from({ length: radial }, (_, k) => {
        const t = (k / radial) * Math.PI * 2;
        const c = Math.cos(t), s = Math.sin(t);
        return this.vertex(p[0] + nx * c * r, p[1] + ny * c * r, z + s * r, nx * c, ny * c, s);
      });
    });
    for (let i = 0; i < n; i++) {
      const a = rings[i], b = rings[(i + 1) % n];
      for (let k = 0; k < radial; k++) this.quad(a[k], b[k], b[(k + 1) % radial], a[(k + 1) % radial]);
    }
  }

  build(): MeshData {
    return {
      position: new Float32Array(this.pos),
      normal: new Float32Array(this.nor),
      color: new Float32Array(this.col),
      index: new Uint32Array(this.idx),
    };
  }
}
