import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, untracked, viewChild } from '@angular/core';
import { beforeRender } from 'angular-three';
import { gsap } from 'gsap';
import { CatmullRomCurve3, CylinderGeometry, MathUtils, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Group } from 'three';
import { StageService } from '../stage.service';
import type { PropItem } from '../stage.service';
import { glossy, madeIcon, matt, placeProp, steel, turned } from './parts';

/** Hand pump that fills a foil whale. Pointing at the card pumps it up further. */
@Component({
  selector: 'app-pump-prop',
  template: `
    <ngt-group #root [dispose]="null">
      <ngt-group #big [position]="[34, 12, 48]">
        <ngt-group [scale]="6.6">
          @for (p of whale()?.parts ?? []; track p.role) {
            <ngt-mesh [geometry]="p.geometry" [material]="p.material" [position]="[0, 0, -(whale()?.depth ?? 0) / 2]" [castShadow]="true" [receiveShadow]="true" />
          }
        </ngt-group>
      </ngt-group>
      <ngt-group #small [position]="[-104, 62, 40]" [scale]="2.7">
        @for (p of star()?.parts ?? []; track p.role) {
          <ngt-mesh [geometry]="p.geometry" [material]="p.material" [castShadow]="true" />
        }
      </ngt-group>
      <ngt-group [position]="[-88, -30, 24]" [rotation]="[0, 0, -0.42]">
        <ngt-mesh [geometry]="barrel" [material]="navy" [castShadow]="true" [receiveShadow]="true" />
        <ngt-mesh [geometry]="collar" [material]="yellow" [position]="[0, 32, 0]" [castShadow]="true" />
        <ngt-mesh [geometry]="collar" [material]="yellow" [position]="[0, -36, 0]" [castShadow]="true" />
        <ngt-mesh [geometry]="nozzle" [material]="yellow" [position]="[0, -42, 0]" [castShadow]="true" />
        <ngt-group #plunger>
          <ngt-mesh [geometry]="rod" [material]="steel" [position]="[0, 46, 0]" [castShadow]="true" />
          <ngt-mesh [geometry]="grip" [material]="yellow" [position]="[0, 74, 0]" [rotation]="[0, 0, halfPi]" [castShadow]="true" [receiveShadow]="true" />
        </ngt-group>
      </ngt-group>
      <ngt-mesh [geometry]="hose" [material]="white" [castShadow]="true" [receiveShadow]="true" />
      <ngt-mesh [geometry]="tie" [material]="white" [position]="[19, -47, 45]" [rotation]="[halfPi, 0.3, 0]" [castShadow]="true" />
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PumpProp {
  readonly item = input.required<PropItem>();
  private readonly root = viewChild.required<ElementRef<Group>>('root');
  private readonly big = viewChild.required<ElementRef<Group>>('big');
  private readonly small = viewChild.required<ElementRef<Group>>('small');
  private readonly plunger = viewChild.required<ElementRef<Group>>('plunger');
  private readonly stage = inject(StageService);

  protected readonly halfPi = Math.PI / 2;
  protected readonly steel = steel;
  protected readonly navy = glossy('#14264a');
  protected readonly yellow = glossy('#ffcf3f');
  protected readonly white = matt('#fff4ec', { roughness: 0.5 });
  protected readonly whale = madeIcon('whale', 'balloon', { main: '#3f9dff', accent: '#8fd3ff' });
  protected readonly star = madeIcon('star', 'balloon', { main: '#ffd65c', accent: '#ffd65c' });
  protected readonly barrel = turned([[0, -38], [17, -38], [18, -36], [18, 32], [17, 34], [5, 34]]);
  protected readonly collar = turned([[17, -5], [20.5, -4], [21.5, 0], [20.5, 4], [17, 5]]);
  protected readonly nozzle = turned([[0, -16], [4.5, -16], [5.5, -8], [11, -2], [12, 4]]);
  protected readonly rod = new CylinderGeometry(3.4, 3.4, 60, 16);
  protected readonly grip = turned([[0, -27], [6, -27], [8.5, -24], [8.5, -14], [7, -8], [7.4, 0], [7, 8], [8.5, 14], [8.5, 24], [6, 27], [0, 27]]);
  protected readonly tie = new TorusGeometry(5, 2, 10, 24);
  protected readonly hose = new TubeGeometry(new CatmullRomCurve3([
    new Vector3(-109, -84, 24), new Vector3(-106, -96, 16), new Vector3(-74, -98, 9), new Vector3(-26, -88, 9), new Vector3(6, -72, 22), new Vector3(24, -34, 50),
  ]), 60, 4.2, 12);

  private readonly act = { push: 0, air: 0 };

  constructor() {
    effect((clean) => {
      const item = this.item();
      const on = (item.tray?.hover ?? item.hover)();
      if (this.stage.calm || !on) return;
      const pump = gsap.timeline({ repeat: 2, repeatDelay: 0.08 })
        .to(this.act, { push: 1, duration: 0.22, ease: 'power2.in' })
        .to(this.act, { air: '+=0.34', duration: 0.4, ease: 'elastic.out(1, 0.5)' }, '<0.1')
        .to(this.act, { push: 0, duration: 0.34, ease: 'power1.out' }, '<0.12');
      clean(() => {
        pump.kill();
        gsap.to(this.act, { push: 0, air: 0, duration: 1.6, ease: 'power2.out' });
      });
    });
    beforeRender(({ clock }) => {
      if (!placeProp(this.root().nativeElement, untracked(this.item), this.stage)) return;
      const t = this.stage.calm ? 0 : clock.elapsedTime;
      const { push, air } = this.act;
      this.plunger().nativeElement.position.y = 14 - push * 26;
      const big = this.big().nativeElement;
      const k = 1 + air * 0.1;
      big.scale.set(k, k, 0.8 + air * 0.42);
      big.rotation.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.7) * 0.14, Math.sin(t * 0.5) * 0.04);
      big.position.z = 52 + air * 14 + Math.sin(t) * 3;
      const small = this.small().nativeElement;
      small.rotation.set(Math.sin(t * 1.1 + 1) * 0.2, Math.sin(t * 0.8) * 0.34, 0.2 + Math.sin(t * 0.6) * 0.08);
      small.position.z = 44 + MathUtils.pingpong(t * 4, 8);
    });
  }
}
