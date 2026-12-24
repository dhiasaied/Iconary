import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, ElementRef, inject, input, untracked, viewChild } from '@angular/core';
import { beforeRender } from 'angular-three';
import { BoxGeometry, ExtrudeGeometry, MathUtils, Shape, TorusGeometry } from 'three';
import type { Group } from 'three';
import { StageService } from '../stage.service';
import type { PropItem } from '../stage.service';
import { brass, glossy, madeIcon, matt, placeProp, steel, turned } from './parts';

function bladeShape(): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(-5, 0).lineTo(5, 0).lineTo(5, -14).lineTo(-5, -36).closePath();
  return new ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.5, bevelSegments: 1 });
}

/** Craft knife next to a stacked paper butterfly. Pointing at the card fans the sheets out. */
@Component({
  selector: 'app-knife-prop',
  template: `
    <ngt-group #root [dispose]="null">
      @for (c of cards; track $index) {
        <ngt-mesh [geometry]="sheet" [material]="c.paint" [position]="c.at" [rotation]="[0, 0, c.turn]" [castShadow]="true" [receiveShadow]="true" />
      }
      <ngt-group #stack [position]="[-34, 4, 6]" [rotation]="[0, 0, 0.1]" [scale]="[6.4, 6.4, 6.4]">
        @for (p of butterfly()?.parts ?? []; track p.role) {
          <ngt-mesh [geometry]="p.geometry" [material]="p.material" [castShadow]="true" [receiveShadow]="true" />
        }
      </ngt-group>
      <ngt-group #knife>
        <ngt-mesh [geometry]="blade" [material]="steel" [position]="[0, -58, -0.4]" [castShadow]="true" />
        <ngt-mesh [geometry]="chuck" [material]="brass" [castShadow]="true" />
        <ngt-mesh [geometry]="body" [material]="navy" [castShadow]="true" [receiveShadow]="true" />
        @for (y of rings; track y) {
          <ngt-mesh [geometry]="ring" [material]="brass" [position]="[0, y, 0]" [rotation]="[halfPi, 0, 0]" [castShadow]="true" />
        }
      </ngt-group>
      @for (s of scraps; track $index) {
        <ngt-mesh [geometry]="curl" [material]="s.paint" [position]="s.at" [rotation]="s.turn" [castShadow]="true" />
      }
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnifeProp {
  readonly item = input.required<PropItem>();
  private readonly root = viewChild.required<ElementRef<Group>>('root');
  private readonly stack = viewChild.required<ElementRef<Group>>('stack');
  private readonly knife = viewChild.required<ElementRef<Group>>('knife');
  private readonly stage = inject(StageService);

  protected readonly halfPi = Math.PI / 2;
  protected readonly steel = steel;
  protected readonly brass = brass;
  protected readonly navy = glossy('#14264a');
  private readonly white = matt('#ffffff', { roughness: 0.95 });
  private readonly coral = matt('#ff8474', { roughness: 0.95 });
  private readonly blue = matt('#70bff8', { roughness: 0.95 });
  protected readonly butterfly = madeIcon('butterfly', 'paper', { main: '#ff6a5c', accent: '#14264a' });
  protected readonly sheet = new BoxGeometry(168, 150, 1.4);
  protected readonly cards = [
    { paint: this.blue, at: [-22, -4, 1.2], turn: -0.12 },
    { paint: this.white, at: [-34, 4, 3], turn: 0.1 },
  ];
  protected readonly curl = new TorusGeometry(11, 2.4, 3, 22, 4.2);
  protected readonly scraps = [
    { paint: this.coral, at: [58, -76, 6], turn: [0.5, 0.4, 0.4] },
    { paint: this.white, at: [96, -52, 6], turn: [0.3, -0.5, 2.4] },
    { paint: this.blue, at: [70, 82, 6], turn: [-0.4, 0.5, 4] },
  ];
  protected readonly blade = bladeShape();
  protected readonly chuck = turned([[0, -60], [5, -60], [6.5, -54], [6.5, -48], [9, -42], [9.6, -34], [9.6, -30]]);
  protected readonly body = turned([[9, -30], [10, -28], [10, 66], [9, 72], [5, 75], [0, 75]]);
  protected readonly ring = new TorusGeometry(10, 0.9, 8, 32);
  protected readonly rings = [-26, -22, -18, -14, -10, 60];

  constructor() {
    let open = 0;
    beforeRender(({ clock, delta }) => {
      const item = untracked(this.item);
      if (!placeProp(this.root().nativeElement, item, this.stage)) return;
      const hover = untracked(item.tray?.hover ?? item.hover);
      open = MathUtils.damp(open, hover ? 1 : 0, 6, Math.min(delta, 0.05));
      const t = this.stage.calm ? 0 : clock.elapsedTime * 1.2;
      const stack = this.stack().nativeElement;
      stack.scale.z = 6.4 + open * 11;
      stack.rotation.set(-0.12 * open, 0.2 * open, 0.1);
      const knife = this.knife().nativeElement;
      const cut = Math.sin(t) * 0.5 + 0.5;
      knife.position.set(88 + open * 12, 24 - cut * 20, 44 + open * 12);
      knife.rotation.set(0.5, 0.25, -0.5 + cut * 0.05);
    });
  }
}
