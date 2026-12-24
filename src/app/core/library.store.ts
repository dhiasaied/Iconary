import { Injectable, computed, effect, signal } from '@angular/core';
import type { CustomDrawing } from '../forge/forge.worker';
import { PACKS, packById } from '../forge/packs';
import type { PackId } from '../forge/packs';
import { ICONS } from '../icons/library';
import type { CategoryId } from '../icons/library';

/** What the workshop needs to show and export one icon. */
export interface Design {
  icon: string | CustomDrawing;
  name: string;
  pack: PackId;
  main: string;
  accent: string;
  trim: string;
  /** Thickness of the object, 1 is the pack's own depth. */
  depth: number;
}
export interface SavedDesign extends Design {
  key: string;
}

const STORE_KEY = 'iconary.kit';
const KIT_LIMIT = 24;

const isSaved = (d: Partial<SavedDesign> | null): d is SavedDesign =>
  !!d && typeof d.key === 'string' && typeof d.name === 'string' && PACKS.some((p) => p.id === d.pack) &&
  [d.main, d.accent, d.trim].every((c) => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c)) &&
  typeof d.depth === 'number' &&
  (typeof d.icon === 'string' ? ICONS.some((i) => i.id === d.icon) : Array.isArray(d.icon?.main));

function readKit(): SavedDesign[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter(isSaved).slice(0, KIT_LIMIT) : [];
  } catch {
    return [];
  }
}

@Injectable({ providedIn: 'root' })
export class LibraryStore {
  readonly query = signal('');
  readonly category = signal<CategoryId | 'all'>('all');
  readonly pack = signal<PackId>('block');
  readonly open = signal<Design | null>(null);
  readonly kit = signal<SavedDesign[]>(readKit());
  readonly kitFull = computed(() => this.kit().length >= KIT_LIMIT);
  readonly notice = signal('');
  private noticeTimer = 0;

  readonly results = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    const category = this.category();
    return ICONS.filter(
      (i) =>
        (category === 'all' || i.category === category) &&
        words.every((w) => i.name.toLowerCase().includes(w) || i.category.startsWith(w) || i.tags.some((t) => t.startsWith(w))),
    );
  });

  constructor() {
    effect(() => {
      const kit = JSON.stringify(this.kit());
      try {
        localStorage.setItem(STORE_KEY, kit);
      } catch {
        this.say('This browser does not allow saving, so your kit lasts until you close the page.');
      }
    });
  }

  designFor(icon: string | CustomDrawing, name: string, pack = this.pack()): Design {
    const { main, accent, trim } = packById(pack);
    return { icon, name, pack, main, accent, trim, depth: 1 };
  }

  save(design: Design): void {
    if (this.kitFull()) {
      this.say(`Your kit holds ${KIT_LIMIT} icons. Remove one to make room.`);
      return;
    }
    const key = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    this.kit.update((k) => [...k, { ...design, key }]);
    this.say(`${design.name} is in your kit.`);
  }

  remove(key: string): void {
    this.kit.update((k) => k.filter((d) => d.key !== key));
  }

  say(text: string): void {
    this.notice.set(text);
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.notice.set(''), 3600);
  }
}
