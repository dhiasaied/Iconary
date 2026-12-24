import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { NgtCanvas } from 'angular-three/dom';
import { NeutralToneMapping } from 'three';
import type { NgtState } from 'angular-three';
import { PageCamera } from './page-camera';
import { StageService } from './stage.service';
import { World } from './world.component';

/** The canvas behind the page. */
@Component({
  selector: 'app-stage',
  imports: [NgtCanvas, World],
  template: `
    <ngt-canvas [camera]="$any(camera)" [gl]="gl" [dpr]="dpr" shadows="percentage" frameloop="demand" (created)="created($event)">
      <app-world *canvasContent />
    </ngt-canvas>
  `,
  host: { 'aria-hidden': 'true', '[style.height]': 'height' },
  styles: `
    :host { position: absolute; inset: 0 0 auto; z-index: 0; pointer-events: none; will-change: transform; }
    ngt-canvas { display: block; width: 100%; height: 100%; pointer-events: none !important; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stage {
  private readonly stage = inject(StageService);
  protected readonly camera = new PageCamera();
  protected readonly height = `calc(100lvh + ${this.stage.overscan * 2}px)`;
  protected readonly dpr: [number, number] = [1, this.stage.touch ? 2 : 1.75];
  protected readonly gl = { antialias: true, alpha: true, powerPreference: 'high-performance' as const, toneMapping: NeutralToneMapping, toneMappingExposure: 1.05 };

  constructor() {
    this.stage.host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const stop = new AbortController();
    const on = { signal: stop.signal, passive: true };
    afterNextRender(() => {
      this.stage.remeasure();
      document.fonts.ready.then(() => this.stage.remeasure());
    });
    addEventListener('scroll', () => this.stage.wake(400), on);
    addEventListener('resize', () => this.stage.remeasure(), on);
    addEventListener('pointermove', (e) => {
      Object.assign(this.stage.pointer, { x: e.clientX, y: e.clientY, active: true });
      this.stage.wake(700);
    }, on);
    document.documentElement.addEventListener('pointerleave', () => { this.stage.pointer.active = false; }, on);
    // Any change in page height can move what is below it.
    const watcher = new ResizeObserver(() => this.stage.remeasure());
    watcher.observe(document.body);
    inject(DestroyRef).onDestroy(() => { stop.abort(); watcher.disconnect(); });
  }

  protected created({ gl }: NgtState): void {
    gl.domElement.addEventListener('webglcontextlost', () => {
      this.stage.flat.set(true);
      this.stage.ready.set(false);
    });
  }
}
