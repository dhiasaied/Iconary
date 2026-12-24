import { Injectable, signal, untracked } from '@angular/core';
import type { Signal, WritableSignal } from '@angular/core';
import type { CustomDrawing } from '../forge/forge.worker';
import type { PackId } from '../forge/packs';

export type PropKind = 'hoop' | 'pump' | 'knife';

interface BaseItem {
  id: number;
  el: HTMLElement;
  /** Centre and size in page pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  near: WritableSignal<boolean>;
  hover: WritableSignal<boolean>;
  pressed: WritableSignal<boolean>;
  /** Tray that carries this item. */
  tray?: TrayItem;
}
export interface TrayItem extends BaseItem {
  kind: 'tray';
  color: Signal<string>;
  edge: Signal<string>;
  lifts: Signal<boolean>;
  /** Current height above the resting position, in pixels. */
  lift: number;
}
export interface IconItem extends BaseItem {
  kind: 'icon';
  icon: Signal<string | CustomDrawing>;
  pack: Signal<PackId>;
  colors: Signal<{ main: string; accent: string; trim: string }>;
  depth: Signal<number>;
  order: Signal<number>;
  sway: Signal<boolean>;
  fill: Signal<number>;
}
export interface PropItem extends BaseItem {
  kind: 'prop';
  prop: PropKind;
}
export type StageItem = TrayItem | IconItem | PropItem;
/** What a directive provides; the stage fills in the rest. */
export type NewItem<T extends StageItem> = Omit<T, 'id' | 'x' | 'y' | 'w' | 'h' | 'near' | 'hover' | 'pressed'>;

/** Distance between a tray's top and the table, in pixels. */
export const TRAY_DEPTH = 14;
/** How far a raised point moves up the screen, per pixel of height. */
export const SLANT = 0.34;

/**
 * Links the page to the 3D scene. HTML elements register here,
 * and the scene places its objects at the measured positions.
 */
@Injectable({ providedIn: 'root' })
export class StageService {
  readonly trays = signal<TrayItem[]>([]);
  readonly icons = signal<IconItem[]>([]);
  readonly props = signal<PropItem[]>([]);
  /** Goes up whenever positions were measured again. */
  readonly layout = signal(0);
  readonly ready = signal(false);
  /** Set when WebGL is missing or its context was lost. */
  readonly flat = signal(false);
  readonly paused = signal(false);
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly touch = matchMedia('(pointer: coarse)').matches;
  readonly pointer = { x: -9999, y: -9999, active: false };

  /** Extra canvas above and below the window, so fast touch scrolling never shows its edge. */
  readonly overscan = this.touch ? 140 : 60;
  host: HTMLElement | null = null;

  private nextId = 1;
  private pendingMeasure = 0;
  private activeUntil = 0;
  private kick: () => void = () => undefined;

  add<T extends StageItem>(given: NewItem<T>): T {
    const item = { ...given, id: this.nextId++, x: 0, y: 0, w: 0, h: 0, near: signal(false), hover: signal(false), pressed: signal(false) } as unknown as T;
    this.listFor(item).update((l) => [...l, item]);
    this.remeasure();
    return item;
  }

  drop(item: StageItem): void {
    this.listFor(item).update((l) => l.filter((i) => i !== item));
    this.remeasure();
  }

  private listFor(item: StageItem): WritableSignal<StageItem[]> {
    return { tray: this.trays, icon: this.icons, prop: this.props }[item.kind] as unknown as WritableSignal<StageItem[]>;
  }

  remeasure(): void {
    cancelAnimationFrame(this.pendingMeasure);
    this.pendingMeasure = requestAnimationFrame(() => this.measure());
  }

  private measure(): void {
    const top = window.scrollY;
    for (const item of [...this.trays(), ...this.icons(), ...this.props()]) {
      const r = item.el.getBoundingClientRect();
      const lift = item.kind === 'tray' ? item.lift : (item.tray?.lift ?? 0);
      item.w = r.width;
      item.h = r.height;
      item.x = r.left + r.width / 2;
      item.y = r.top + top + r.height / 2 + lift * SLANT;
    }
    this.layout.update((n) => n + 1);
    this.updateNear();
    this.wake(900);
  }

  /** Marks the items that are close enough to the window to be worth drawing. */
  updateNear(): void {
    const margin = innerHeight * 0.35;
    const from = window.scrollY - margin;
    const to = window.scrollY + innerHeight + margin;
    for (const list of untracked(() => [this.trays(), this.icons(), this.props()] as StageItem[][])) {
      for (const i of list) i.near.set(i.w > 0 && i.y + i.h / 2 > from && i.y - i.h / 2 < to);
    }
  }

  /** Keeps the scene drawing for a while. It rests when nothing moves. */
  wake(ms = 1200): void {
    this.activeUntil = Math.max(this.activeUntil, performance.now() + ms);
    this.kick();
  }

  connect(kick: () => void): void {
    this.kick = kick;
    this.wake(3000);
  }

  get awake(): boolean {
    return !untracked(this.paused) && performance.now() < this.activeUntil;
  }
}
