import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { ForgeService } from '../forge/forge.service';
import type { IconPaths } from '../forge/forge.service';
import type { CustomDrawing } from '../forge/forge.worker';
import { packById } from '../forge/packs';
import type { PackId } from '../forge/packs';
import { StageService } from './stage.service';
import type { IconItem, PropItem, PropKind } from './stage.service';
import { TrayDirective } from './tray.directive';

/** Empty box in the page where the scene shows a 3D icon. Falls back to a flat SVG. */
@Component({
  selector: 'app-icon-slot',
  template: `
    @if (paths(); as p) {
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path [attr.d]="p.main" [attr.fill]="palette().main" fill-rule="evenodd" />
        @if (p.accent) {
          <path [attr.d]="p.accent" [attr.fill]="palette().accent" fill-rule="evenodd" />
        }
      </svg>
    }
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconSlot {
  readonly icon = input.required<string | CustomDrawing>();
  readonly pack = input.required<PackId>();
  readonly main = input<string>();
  readonly accent = input<string>();
  readonly trim = input<string>();
  readonly depth = input(1);
  readonly order = input(0);
  /** Gentle idle movement. */
  readonly sway = input(false);
  /** Part of the box the icon fills. */
  readonly fill = input(1);

  protected readonly paths = signal<IconPaths | null>(null);
  protected readonly palette = computed(() => {
    const p = packById(this.pack());
    return { main: this.main() ?? p.main, accent: this.accent() ?? p.accent, trim: this.trim() ?? p.trim };
  });

  private readonly stage = inject(StageService);
  private readonly forge = inject(ForgeService);
  readonly item: IconItem = this.stage.add<IconItem>({
    kind: 'icon',
    el: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    tray: inject(TrayDirective, { optional: true })?.item,
    icon: this.icon,
    pack: this.pack,
    colors: this.palette,
    depth: this.depth,
    order: this.order,
    sway: this.sway,
    fill: this.fill,
  });

  constructor() {
    // The nearest button or link decides when the icon reacts.
    const target = this.item.el.closest<HTMLElement>('button, a, [data-react]') ?? this.item.el;
    const on = () => { this.item.hover.set(true); this.stage.wake(); };
    const off = () => { this.item.hover.set(false); this.stage.wake(); };
    const stop = new AbortController();
    queueMicrotask(() => {
      const el = this.item.el.closest<HTMLElement>('button, a, [data-react]') ?? target;
      for (const type of ['pointerenter', 'focus']) el.addEventListener(type, on, { signal: stop.signal });
      for (const type of ['pointerleave', 'blur']) el.addEventListener(type, off, { signal: stop.signal });
    });
    inject(DestroyRef).onDestroy(() => {
      stop.abort();
      this.stage.drop(this.item);
    });
    effect((clean) => {
      if (!this.stage.flat()) return this.paths.set(null);
      let live = true;
      clean(() => (live = false));
      this.forge.outline(this.icon()).then((p) => live && this.paths.set(p), () => undefined);
    });
  }
}

/** Empty box where the scene shows one of the larger models. */
@Component({ selector: 'app-prop-slot', template: '<ng-content />', styles: ':host { display: block; }', changeDetection: ChangeDetectionStrategy.OnPush })
export class PropSlot {
  readonly prop = input.required<PropKind>();
  private readonly stage = inject(StageService);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tray = inject(TrayDirective, { optional: true })?.item;
    let item: PropItem | undefined;
    effect(() => {
      const prop = this.prop();
      if (item) this.stage.drop(item);
      item = this.stage.add<PropItem>({ kind: 'prop', prop, el, tray });
    });
    inject(DestroyRef).onDestroy(() => item && this.stage.drop(item));
  }
}
