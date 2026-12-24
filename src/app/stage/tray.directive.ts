import { DestroyRef, Directive, ElementRef, computed, effect, inject, input } from '@angular/core';
import { shade } from '../core/color';
import { StageService } from './stage.service';
import type { TrayItem } from './stage.service';

/** Gives an element a coloured 3D tray. Without WebGL it stays a flat CSS card. */
@Directive({
  selector: '[appTray]',
  host: {
    class: 'tray',
    '[style.--tray]': 'color()',
    '[style.--edge]': 'edge()',
    '(pointerenter)': 'hover(true)',
    '(pointerleave)': 'hover(false)',
    '(pointerdown)': 'press(true)',
    '(pointerup)': 'press(false)',
    '(pointercancel)': 'press(false)',
    '(focusin)': 'hover(true)',
    '(focusout)': 'hover(false)',
  },
})
export class TrayDirective {
  readonly color = input.required<string>({ alias: 'appTray' });
  readonly lifts = input(false);
  protected readonly edge = computed(() => shade(this.color(), -0.2));

  private readonly stage = inject(StageService);
  readonly item: TrayItem = this.stage.add<TrayItem>({
    kind: 'tray',
    el: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    color: this.color,
    edge: this.edge,
    lifts: this.lifts,
    lift: 0,
  });

  constructor() {
    const watcher = new ResizeObserver(() => this.stage.remeasure());
    watcher.observe(this.item.el);
    inject(DestroyRef).onDestroy(() => {
      watcher.disconnect();
      this.stage.drop(this.item);
    });
    effect(() => {
      this.color();
      this.stage.wake();
    });
  }

  protected hover(on: boolean): void {
    this.item.hover.set(on);
    if (!on) this.item.pressed.set(false);
    this.stage.wake();
  }

  protected press(on: boolean): void {
    this.item.pressed.set(on);
    this.stage.wake();
  }
}
