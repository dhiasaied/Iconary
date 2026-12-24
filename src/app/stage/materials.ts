import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Role } from '../forge/forge';
import type { PackId } from '../forge/packs';

const cache = new Map<string, MeshStandardMaterial>();

type Finish = { rough: number; metal?: number; coat?: number; sheen?: number; env?: number };
const FINISH: Record<PackId, Record<Role, Finish>> = {
  block: { main: { rough: 0.45, coat: 0.15, env: 0.45 }, accent: { rough: 0.45, coat: 0.15, env: 0.45 }, trim: { rough: 0.5 } },
  cube: { main: { rough: 0.45, env: 0.5 }, accent: { rough: 0.45, env: 0.5 }, trim: { rough: 0.5 } },
  paper: { main: { rough: 0.95, env: 0.6 }, accent: { rough: 0.95, env: 0.6 }, trim: { rough: 0.95, env: 0.6 } },
  mosaic: { main: { rough: 0.24, coat: 0.7, env: 0.7 }, accent: { rough: 0.24, coat: 0.7, env: 0.7 }, trim: { rough: 0.95, env: 0.6 } },
  balloon: { main: { rough: 0.22, metal: 0.72, env: 1.9 }, accent: { rough: 0.22, metal: 0.72, env: 1.9 }, trim: { rough: 0.3 } },
  wire: { main: { rough: 0.26, metal: 1, env: 1.5 }, accent: { rough: 0.26, metal: 1, env: 1.5 }, trim: { rough: 0.4 } },
  stitch: { main: { rough: 0.62, sheen: 0.5 }, accent: { rough: 0.62, sheen: 0.5 }, trim: { rough: 1, env: 0.5 } },
  enamel: { main: { rough: 0.2, coat: 0.8, env: 0.6 }, accent: { rough: 0.2, coat: 0.8, env: 0.6 }, trim: { rough: 0.22, metal: 1, env: 1.4 } },
};

/** Shared material for one pack, part and colour. */
export function materialFor(pack: PackId, role: Role, color: string): MeshStandardMaterial {
  const key = `${pack}/${role}/${color}`;
  let m = cache.get(key);
  if (!m) {
    const f = FINISH[pack][role];
    const base = { color, vertexColors: true, roughness: f.rough, metalness: f.metal ?? 0, envMapIntensity: f.env ?? 0.9 };
    m = f.coat || f.sheen
      ? new MeshPhysicalMaterial({ ...base, clearcoat: f.coat ?? 0, clearcoatRoughness: 0.12, sheen: f.sheen ?? 0, sheenRoughness: 0.4, sheenColor: color })
      : new MeshStandardMaterial(base);
    cache.set(key, m);
  }
  return m;
}
