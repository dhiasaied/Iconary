import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, ElementRef, inject, input, untracked, viewChild } from '@angular/core';
import { beforeRender } from 'angular-three';
import { BufferGeometry, CatmullRomCurve3, CylinderGeometry, MathUtils, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Group, Mesh } from 'three';
import { StageService } from '../stage.service';
import type { PropItem } from '../stage.service';
import { brass, grain, madeIcon, matt, placeProp, steel, turned } from './parts';

/** Embroidery hoop with a stitched bird, a needle at work and its spool of thread. */
@Component({
  selector: 'app-hoop-prop',
  template: `
    <ngt-group #root [dispose]="null">
      <ngt-group #hoop [position]="[-22, 4, 0]">
        <ngt-mesh [geometry]="cloth" [material]="linen" [rotation]="[halfPi, 0, 0]" [position]="[0, 0, 11]" [castShadow]="true" [receiveShadow]="true" />
        <ngt-mesh [geometry]="outer" [material]="wood" [position]="[0, 0, 12]" [castShadow]="true" [receiveShadow]="true" />
        <ngt-mesh [geometry]="inner" [material]="wood" [position]="[0, 0, 14]" [castShadow]="true" [receiveShadow]="true" />
        <ngt-group [position]="[0, 95, 13]">
          <ngt-mesh [geometry]="bracket" [material]="brass" [position]="[-9, 0, 0]" [rotation]="[0, 0, halfPi]" [castShadow]="true" />
          <ngt-mesh [geometry]="bracket" [material]="brass" [position]="[9, 0, 0]" [rotation]="[0, 0, halfPi]" [castShadow]="true" />
          <ngt-mesh [geometry]="screw" [material]="brass" [rotation]="[0, 0, halfPi]" [castShadow]="true" />
          <ngt-mesh [geometry]="knob" [material]="brass" [position]="[25, 0, 0]" [rotation]="[0, 0, halfPi]" [castShadow]="true" />
        </ngt-group>
        <ngt-group [position]="[0, 0, 15]" [scale]="[5.2, 5.2, 4]">
          @for (p of bird()?.parts ?? []; track p.role) {
            @if (p.role !== 'trim') {
              <ngt-mesh [geometry]="p.geometry" [material]="p.material" [position]="[0, 0, -0.75]" [castShadow]="true" [receiveShadow]="true" />
            }
          }
        </ngt-group>
      </ngt-group>
      <ngt-group [position]="[118, -52, 26]" [rotation]="[1.32, 0.1, 0.3]">
        <ngt-mesh [geometry]="spool" [material]="wood" [castShadow]="true" [receiveShadow]="true" />
        <ngt-mesh [geometry]="wound" [material]="red" [castShadow]="true" [receiveShadow]="true" />
      </ngt-group>
      <ngt-group #needle>
        <ngt-mesh [geometry]="shaft" [material]="steel" [castShadow]="true" />
        <ngt-mesh [geometry]="eye" [material]="steel" [position]="[0, 47, 0]" [scale]="[1, 2, 1]" [castShadow]="true" />
      </ngt-group>
      <ngt-mesh #thread [material]="red" [castShadow]="true" />
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HoopProp {
  readonly item = input.required<PropItem>();
  private readonly root = viewChild.required<ElementRef<Group>>('root');
  private readonly hoop = viewChild.required<ElementRef<Group>>('hoop');
  private readonly needle = viewChild.required<ElementRef<Group>>('needle');
  private readonly thread = viewChild.required<ElementRef<Mesh>>('thread');
  private readonly stage = inject(StageService);

  protected readonly halfPi = Math.PI / 2;
  protected readonly brass = brass;
  protected readonly steel = steel;
  protected readonly wood = matt('#ffffff', { vertexColors: true, roughness: 0.55 });
  protected readonly linen = matt('#fff7e8', { roughness: 1 });
  protected readonly red = matt('#e8443f', { roughness: 0.6 });
  protected readonly bird = madeIcon('bird', 'stitch', { accent: '#2f5fe0' });
  protected readonly cloth = new CylinderGeometry(78, 78, 2, 72);
  protected readonly outer = grain(new TorusGeometry(86, 6, 14, 96), '#e9b979', '#b97b3d');
  protected readonly inner = grain(new TorusGeometry(77, 4, 12, 96), '#f3cf98', '#c98f50');
  protected readonly bracket = new CylinderGeometry(7, 7, 5, 6);
  protected readonly screw = new CylinderGeometry(2.4, 2.4, 44, 12);
  protected readonly knob = new CylinderGeometry(7, 7, 8, 14);
  protected readonly spool = grain(turned([[0, -30], [20, -30], [21, -28], [21, -25], [12, -21], [9, -18], [9, 18], [12, 21], [21, 25], [21, 28], [20, 30], [6, 30], [5, 24]]), '#e9b979', '#b97b3d', 0.3);
  protected readonly wound = turned(Array.from({ length: 73 }, (_, i): [number, number] => [15.5 + Math.abs(Math.sin((i * Math.PI) / 4)) * 1.6, -20 + (i * 40) / 72]));
  protected readonly shaft = turned([[0, -54], [0.9, -44], [1.9, -10], [2.1, 38], [1.9, 44]], 12);
  protected readonly eye = new TorusGeometry(2.6, 1, 8, 20);

  constructor() {
    let swing = 0;
    let last: BufferGeometry | undefined;
    let drawn = -1;
    beforeRender(({ clock, delta }) => {
      const item = untracked(this.item);
      if (!placeProp(this.root().nativeElement, item, this.stage)) return;
      const hover = untracked(item.tray?.hover ?? item.hover);
      swing = MathUtils.damp(swing, hover ? 1 : 0, 5, Math.min(delta, 0.05));
      const t = this.stage.calm ? 0.6 : clock.elapsedTime * 1.5;
      const beat = Math.sin(t) * 0.5 + 0.5;
      this.hoop().nativeElement.rotation.set(-0.05 * swing, 0.1 * swing + Math.sin(t * 0.4) * 0.02, 0.04 * swing);
      const needle = this.needle().nativeElement;
      needle.position.set(62 + beat * 12, 34 + beat * 10, 62 + beat * (16 + swing * 26));
      needle.rotation.set(0.95, 0, -0.75 - beat * 0.08);
      needle.updateMatrix();
      // The thread is redrawn a little less often than the needle moves.
      if (last && Math.abs(beat - drawn) < 0.02 && !hover) return;
      drawn = beat;
      const tail = new Vector3(0, 48, 0).applyMatrix4(needle.matrix);
      const curve = new CatmullRomCurve3([
        new Vector3(112, -30, 40), new Vector3(128, 6, 26), new Vector3(tail.x + 18, tail.y - 26, tail.z * 0.6), tail,
        new Vector3(tail.x - 24, tail.y + 8, tail.z * 0.9), new Vector3(20, 58, 34), new Vector3(8, 40, 18),
      ]);
      const geometry = new TubeGeometry(curve, 60, 1.15, 6);
      this.thread().nativeElement.geometry = geometry;
      last?.dispose();
      last = geometry;
    });
  }
}
