import { Injectable } from '@angular/core';
import { BufferAttribute, BufferGeometry } from 'three';
import type { Role } from './forge';
import type { CustomDrawing, ForgeReply, ForgeRequest } from './forge.worker';
import type { PackId } from './packs';

export interface MadeIcon {
  parts: { role: Role; geometry: BufferGeometry }[];
  depth: number;
}
export interface IconPaths {
  main: string;
  accent?: string;
}
interface Entry {
  promise: Promise<MadeIcon>;
  made?: MadeIcon;
  users: number;
}

const KEEP = 150;

/** Asks the worker for geometry and keeps the results that are still useful. */
@Injectable({ providedIn: 'root' })
export class ForgeService {
  /** Two workers on machines that have the cores for it. An icon always goes to the same one. */
  private readonly workers = Array.from({ length: navigator.hardwareConcurrency > 4 ? 2 : 1 }, () =>
    new Worker(new URL('./forge.worker.ts', import.meta.url), { type: 'module' }));
  private readonly waiting = new Map<string, { done: (r: ForgeReply) => void; fail: (e: Error) => void }>();
  private readonly cache = new Map<string, Entry>();
  private readonly paths = new Map<string, Promise<IconPaths>>();

  constructor() {
    for (const worker of this.workers) {
      worker.onmessage = ({ data }: MessageEvent<ForgeReply>) => {
        const w = this.waiting.get(data.key);
        this.waiting.delete(data.key);
        if (data.error) w?.fail(new Error(data.error));
        else w?.done(data);
      };
      worker.onerror = (e) => {
        for (const w of this.waiting.values()) w.fail(new Error(e.message || 'The icon maker stopped.'));
        this.waiting.clear();
      };
    }
  }

  private workerFor(icon: string | CustomDrawing): Worker {
    let sum = 0;
    for (const c of this.keyOf(icon)) sum += c.charCodeAt(0);
    return this.workers[sum % this.workers.length];
  }

  private ask(request: ForgeRequest): Promise<ForgeReply> {
    return new Promise((done, fail) => {
      this.waiting.set(request.key, { done, fail });
      this.workerFor(request.icon).postMessage(request);
    });
  }

  /** Prepares drawings one at a time while nothing else is being made. */
  warm(icons: (string | CustomDrawing)[]): void {
    const queue = [...icons];
    const next = () => {
      if (!queue.length) return;
      if (!this.waiting.size) {
        const icon = queue.shift()!;
        this.workerFor(icon).postMessage({ key: '', icon, warm: true } satisfies ForgeRequest);
      }
      setTimeout(next, 30);
    };
    next();
  }

  private keyOf(icon: string | CustomDrawing): string {
    return typeof icon === 'string' ? icon : icon.id;
  }

  /** Flat outlines as SVG path data. */
  outline(icon: string | CustomDrawing): Promise<IconPaths> {
    const id = this.keyOf(icon);
    let p = this.paths.get(id);
    if (!p) {
      p = this.ask({ key: `path:${id}`, icon }).then((r) => r.paths!);
      p.catch(() => this.paths.delete(id));
      this.paths.set(id, p);
    }
    return p;
  }

  /** Borrow geometry. Call `release` with the same arguments when it is no longer shown. */
  acquire(icon: string | CustomDrawing, pack: PackId): Promise<MadeIcon> {
    const key = `${pack}:${this.keyOf(icon)}`;
    let entry = this.cache.get(key);
    if (!entry) {
      const fresh: Entry = {
        users: 0,
        promise: this.ask({ key, icon, pack }).then(({ forged }) => {
          fresh.made = {
            depth: forged!.depth,
            parts: forged!.parts.map(({ role, mesh }) => {
              const geometry = new BufferGeometry();
              geometry.setAttribute('position', new BufferAttribute(mesh.position, 3));
              geometry.setAttribute('normal', new BufferAttribute(mesh.normal, 3));
              geometry.setAttribute('color', new BufferAttribute(mesh.color, 3));
              geometry.setIndex(new BufferAttribute(mesh.index, 1));
              geometry.computeBoundingSphere();
              return { role, geometry };
            }),
          };
          return fresh.made;
        }),
      };
      fresh.promise.catch(() => this.cache.delete(key));
      entry = fresh;
    }
    // Moving the entry to the end keeps the map ordered by last use.
    this.cache.delete(key);
    this.cache.set(key, entry);
    entry.users++;
    return entry.promise;
  }

  release(icon: string | CustomDrawing, pack: PackId): void {
    const entry = this.cache.get(`${pack}:${this.keyOf(icon)}`);
    if (entry) entry.users--;
    if (this.cache.size <= KEEP) return;
    for (const [key, e] of this.cache) {
      if (this.cache.size <= KEEP) break;
      if (e.users > 0 || !e.made) continue;
      e.made.parts.forEach((p) => p.geometry.dispose());
      this.cache.delete(key);
    }
  }
}
