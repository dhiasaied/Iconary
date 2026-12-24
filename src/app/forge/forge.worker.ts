import { ICONS } from '../icons/library.ts';
import { makeIcon } from '../icons/icon.ts';
import type { Icon } from '../icons/icon.ts';
import type { Point } from '../icons/sdf.ts';
import { forge } from './forge.ts';
import type { Forged } from './forge.ts';
import type { PackId } from './packs.ts';

/** A drawing made or imported by the visitor travels to the worker as plain outlines. */
export interface CustomDrawing {
  id: string;
  name: string;
  main: Point[][];
  accent?: Point[][];
}
export interface ForgeRequest {
  key: string;
  icon: string | CustomDrawing;
  /** Leave out to get only the flat outlines. */
  pack?: PackId;
  /** Prepares the drawing for later without sending anything back. */
  warm?: boolean;
}
export interface ForgeReply {
  key: string;
  paths?: { main: string; accent?: string };
  forged?: Forged;
  error?: string;
}

const cache = new Map<string, Icon>();

function iconFor(source: string | CustomDrawing): Icon {
  const id = typeof source === 'string' ? source : source.id;
  let icon = cache.get(id);
  if (!icon) {
    if (typeof source === 'string') {
      const def = ICONS.find((i) => i.id === source);
      if (!def) throw new Error(`There is no icon called "${source}".`);
      icon = makeIcon(def);
    } else {
      icon = makeIcon(source);
    }
    cache.set(id, icon);
  }
  return icon;
}

addEventListener('message', ({ data }: MessageEvent<ForgeRequest>) => {
  try {
    const icon = iconFor(data.icon);
    if (data.warm) return;
    if (!data.pack) {
      postMessage({ key: data.key, paths: { main: icon.main.path, accent: icon.accent?.path } } satisfies ForgeReply);
      return;
    }
    const forged = forge(icon, data.pack);
    const buffers = forged.parts.flatMap((p) => Object.values(p.mesh).map((a) => a.buffer as ArrayBuffer));
    postMessage({ key: data.key, forged } satisfies ForgeReply, { transfer: buffers });
  } catch (e) {
    postMessage({ key: data.key, error: e instanceof Error ? e.message : String(e) } satisfies ForgeReply);
  }
});
