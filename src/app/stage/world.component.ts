import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, viewChild } from '@angular/core';
import { beforeRender, extend, injectStore } from 'angular-three';
import { AmbientLight, DirectionalLight, Group, Mesh, Object3D, PlaneGeometry, ShadowMaterial } from 'three';
import type { WebGLRenderer } from 'three';
import { IconObject } from './icon-object.component';
import { PageCamera } from './page-camera';
import { HoopProp } from './props/hoop.component';
import { KnifeProp } from './props/knife.component';
import { PumpProp } from './props/pump.component';
import { StageService, TRAY_DEPTH } from './stage.service';
import { makeStudio } from './studio';
import { TrayObject } from './tray-object.component';

extend({ AmbientLight, DirectionalLight, Group, Mesh, Object3D, PlaneGeometry, ShadowMaterial });

/** Everything on the table: light, shadows, trays, icons and models. */
@Component({
  selector: 'app-world',
  imports: [TrayObject, IconObject, HoopProp, PumpProp, KnifeProp],
  template: `
    <ngt-ambient-light [intensity]="0.55" />
    <ngt-directional-light #sun [intensity]="2.5" color="#fff6e8" [castShadow]="true" />
    <ngt-object3D #aim />
    <ngt-mesh #table [receiveShadow]="true">
      <ngt-plane-geometry />
      <ngt-shadow-material color="#0a1433" [opacity]="0.22" />
    </ngt-mesh>
    @for (t of stage.trays(); track t.id) {
      <app-tray-object [item]="t" />
    }
    @for (i of stage.icons(); track i.id) {
      <app-icon-object [item]="i" />
    }
    @for (p of stage.props(); track p.id) {
      @switch (p.prop) {
        @case ('hoop') { <app-hoop-prop [item]="p" /> }
        @case ('pump') { <app-pump-prop [item]="p" /> }
        @case ('knife') { <app-knife-prop [item]="p" /> }
      }
    }
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class World {
  protected readonly stage = inject(StageService);
  private readonly store = injectStore();
  private readonly sun = viewChild.required<ElementRef<DirectionalLight>>('sun');
  private readonly aim = viewChild.required<ElementRef<Object3D>>('aim');
  private readonly table = viewChild.required<ElementRef<Mesh>>('table');

  constructor() {
    const { gl, scene, camera, invalidate } = this.store.snapshot;
    const studio = makeStudio(gl as unknown as WebGLRenderer);
    scene.environment = studio.texture;
    this.stage.connect(() => invalidate());
    inject(DestroyRef).onDestroy(() => studio.dispose());

    // Light, shadow area and camera follow the window.
    effect(() => {
      const { width, height } = this.store.size();
      if (!width || !height) return;
      (camera as unknown as PageCamera).fit(width, height);
      this.table().nativeElement.scale.set(width * 1.2, height * 1.2, 1);
      const sun = this.sun().nativeElement;
      sun.target = this.aim().nativeElement;
      const { shadow } = sun;
      const half = Math.max(width, height) / 2 + 60;
      Object.assign(shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 200, far: 2400 });
      shadow.camera.updateProjectionMatrix();
      const map = this.stage.touch ? 1024 : 2048;
      shadow.mapSize.set(map, map);
      shadow.map?.dispose();
      shadow.map = null;
      shadow.radius = this.stage.touch ? 1.4 : 2;
      shadow.bias = -0.0006;
      shadow.normalBias = 0.8;
      this.stage.wake();
    });

    let frames = 0;
    let last = -1;
    beforeRender(({ camera: cam, size, invalidate: again }) => {
      const y = window.scrollY;
      if (y !== last) {
        last = y;
        this.stage.updateNear();
      }
      const host = this.stage.host;
      if (host) host.style.transform = `translate3d(0, ${y - this.stage.overscan}px, 0)`;
      const cx = size.width / 2;
      const cy = -(y - this.stage.overscan + size.height / 2);
      cam.position.set(cx, cy, PageCamera.distance);
      cam.rotation.set(0, 0, 0);
      cam.updateMatrixWorld();
      this.aim().nativeElement.position.set(cx, cy, 0);
      this.sun().nativeElement.position.set(cx - 420, cy + 620, 1000);
      this.table().nativeElement.position.set(cx, cy, -TRAY_DEPTH);
      if (++frames === 3) this.stage.ready.set(true);
      if (this.stage.awake || frames < 4) again();
    }, { priority: -1 });
  }
}
