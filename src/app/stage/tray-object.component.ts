import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, untracked, viewChild } from '@angular/core';
import { beforeRender } from 'angular-three';
import { ExtrudeGeometry, MathUtils, MeshBasicMaterial, MeshStandardMaterial, ShadowMaterial, Shape, ShapeGeometry } from 'three';
import type { Group } from 'three';
import { SLANT, StageService, TRAY_DEPTH } from './stage.service';
import type { TrayItem } from './stage.service';

const shadowOnTray = new ShadowMaterial({ color: '#0a1433', opacity: 0.25 });

function roundedRect(w: number, h: number, r: number): Shape {
  const s = new Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Coloured slab under a card. It rises when pointed at and sinks when pressed. */
@Component({
  selector: 'app-tray-object',
  template: `
    <ngt-group #root [dispose]="null">
      <ngt-mesh [geometry]="shape().slab" [material]="paint" [castShadow]="true" [position]="[0, 0, -depth]" />
      <ngt-mesh [geometry]="shape().top" [material]="shadow" [receiveShadow]="true" [position]="[0, 0, 0.4]" />
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrayObject {
  readonly item = input.required<TrayItem>();
  protected readonly depth = TRAY_DEPTH;
  protected readonly shadow = shadowOnTray;
  private readonly root = viewChild.required<ElementRef<Group>>('root');
  private readonly stage = inject(StageService);

  private readonly size = computed(() => {
    this.stage.layout();
    const { w, h, el } = this.item();
    return { w: Math.round(w), h: Math.round(h), r: untracked(() => parseFloat(getComputedStyle(el).borderTopLeftRadius)) || 16 };
  }, { equal: (a, b) => a.w === b.w && a.h === b.h && a.r === b.r });

  protected readonly shape = computed(() => {
    const { w, h, r } = this.size();
    const outline = roundedRect(Math.max(w, 2 * r), Math.max(h, 2 * r), r);
    return {
      slab: new ExtrudeGeometry(outline, { depth: TRAY_DEPTH - 1.5, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelOffset: -1.5, bevelSegments: 2, curveSegments: 10 }),
      top: new ShapeGeometry(outline, 10),
    };
  });
  /** The top keeps the exact CSS colour; only the sides are lit. */
  private readonly top = new MeshBasicMaterial({ toneMapped: false });
  private readonly side = new MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.7 });
  protected readonly paint = [this.top, this.side];

  constructor() {
    effect((clean) => {
      const { slab, top } = this.shape();
      clean(() => { slab.dispose(); top.dispose(); });
    });
    effect(() => {
      this.top.color.set(this.item().color());
      this.side.color.set(this.item().edge());
    });
    inject(DestroyRef).onDestroy(() => { this.top.dispose(); this.side.dispose(); });

    let shown = -1;
    beforeRender(({ delta }) => {
      const g = this.root().nativeElement;
      const t = untracked(this.item);
      g.visible = untracked(t.near);
      if (!g.visible) return;
      const goal = !untracked(t.lifts) || this.stage.calm ? 0 : untracked(t.pressed) ? -8 : untracked(t.hover) ? 16 : 0;
      t.lift = MathUtils.damp(t.lift, goal, 14, Math.min(delta, 0.05));
      g.position.set(t.x, -t.y, t.lift);
      const rounded = Math.round(t.lift * SLANT * 10) / 10;
      if (rounded !== shown) {
        shown = rounded;
        t.el.style.transform = rounded ? `translateY(${-rounded}px)` : '';
      }
    });
  }
}
