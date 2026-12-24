import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { NgtArgs, beforeRender, extend, injectStore } from 'angular-three';
import { gsap } from 'gsap';
import { AmbientLight, DirectionalLight, Group, Mesh, MeshStandardMaterial, ShadowMaterial, PlaneGeometry, Vector2 } from 'three';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { shade } from '../core/color';
import type { Design } from '../core/library.store';
import { ForgeService } from '../forge/forge.service';
import type { MadeIcon } from '../forge/forge.service';
import { packById } from '../forge/packs';
import { materialFor } from '../stage/materials';
import { turned } from '../stage/props/parts';
import { StageService } from '../stage/stage.service';
import { makeStudio } from '../stage/studio';

extend({ AmbientLight, DirectionalLight, Group, Mesh, PlaneGeometry, ShadowMaterial });

/** Turntable that shows one icon close up. */
@Component({
  selector: 'app-bench',
  template: `
    <ngt-ambient-light [intensity]="0.5" />
    <ngt-directional-light #sun [position]="[-14, 24, 22]" [intensity]="2.6" color="#fff6e8" [castShadow]="true" />
    <ngt-group #podium [position]="[0, -12.4, 0]" [dispose]="null">
      <ngt-mesh [geometry]="disc" [material]="discPaint" [receiveShadow]="true" [castShadow]="true" />
      <ngt-mesh [rotation]="[-1.5708, 0, 0]" [position]="[0, -2.6, 0]" [receiveShadow]="true">
        <ngt-plane-geometry *args="[160, 160]" />
        <ngt-shadow-material color="#0a1433" [opacity]="0.2" />
      </ngt-mesh>
    </ngt-group>
    <ngt-group #turn [dispose]="null">
      <ngt-group #body>
        @for (p of parts(); track p.role) {
          <ngt-mesh [geometry]="p.geometry" [material]="p.material" [castShadow]="true" [receiveShadow]="true" [name]="p.role" />
        }
      </ngt-group>
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [NgtArgs],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Bench {
  readonly design = input.required<Design>();
  private readonly sun = viewChild.required<ElementRef<DirectionalLight>>('sun');
  private readonly podium = viewChild.required<ElementRef<Group>>('podium');
  private readonly turn = viewChild.required<ElementRef<Group>>('turn');
  private readonly body = viewChild.required<ElementRef<Group>>('body');
  private readonly store = injectStore();
  private readonly forge = inject(ForgeService);
  private readonly calm = inject(StageService).calm;

  private readonly source = computed(() => ({ icon: this.design().icon, pack: this.design().pack }), { equal: (a, b) => a.icon === b.icon && a.pack === b.pack });
  private readonly made = signal<(MadeIcon & { pack: Design['pack'] }) | null>(null);
  protected readonly parts = computed(() => {
    const made = this.made();
    const d = this.design();
    return made ? made.parts.map((p) => ({ ...p, material: materialFor(made.pack, p.role, d[p.role]) })) : [];
  });
  /** Lowest point of the icon, so that it stands on the podium. */
  private readonly foot = computed(() => Math.min(0, ...(this.made()?.parts ?? []).map(({ geometry }) => {
    geometry.computeBoundingBox();
    return geometry.boundingBox!.min.y;
  })));
  protected readonly disc = turned([[0, -2.6], [15.6, -2.6], [16, -2.2], [16, -0.4], [15.6, 0], [0, 0]], 80);
  protected readonly discPaint = new MeshStandardMaterial({ roughness: 0.55 });
  private readonly act = { spin: 0, size: 0 };

  constructor() {
    const { gl, scene, camera } = this.store.snapshot;
    const studio = makeStudio(gl as unknown as WebGLRenderer);
    scene.environment = studio.texture;
    const controls = new OrbitControls(camera as PerspectiveCamera, gl.domElement as HTMLCanvasElement);
    Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 42, maxDistance: 84, minPolarAngle: 0.5, maxPolarAngle: 1.72, autoRotateSpeed: 1.6 });
    controls.target.set(0, -3.6, 0);
    controls.autoRotate = false;
    let touched = false;
    controls.addEventListener('start', () => (touched = true));

    effect((clean) => {
      const { icon, pack } = this.source();
      let live = true;
      let mine = false;
      this.forge.acquire(icon, pack).then((m) => {
        mine = true;
        if (live) this.show({ ...m, pack });
        else this.forge.release(icon, pack);
      }, console.error);
      clean(() => {
        live = false;
        if (mine) this.forge.release(icon, pack);
      });
    });
    effect(() => this.discPaint.color.set(shade(packById(this.design().pack).tray, this.design().pack === 'wire' ? 0.14 : -0.06)));
    effect(() => {
      const sun = this.sun().nativeElement;
      sun.shadow.mapSize.copy(new Vector2(2048, 2048));
      Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 5, far: 80 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = 0.04;
      sun.shadow.bias = -0.0008;
      sun.shadow.radius = 4;
    });
    inject(DestroyRef).onDestroy(() => {
      gsap.killTweensOf(this.act);
      controls.dispose();
      studio.dispose();
      this.disc.dispose();
      this.discPaint.dispose();
    });

    let depth = 1;
    beforeRender(({ clock, delta }) => {
      controls.update();
      const turn = this.turn().nativeElement;
      depth += (untracked(this.design).depth - depth) * Math.min(1, delta * 10);
      const idle = touched || this.calm ? 0 : Math.sin(clock.elapsedTime * 0.7) * 0.5;
      turn.rotation.y += (idle + this.act.spin - turn.rotation.y) * Math.min(1, delta * 9);
      turn.scale.set(1, 1, depth).multiplyScalar(this.act.size);
      turn.position.y = -12.4 - untracked(this.foot) * this.act.size;
      this.body().nativeElement.position.z = -(untracked(this.made)?.depth ?? 0) / 2;
    });
  }

  private show(next: MadeIcon & { pack: Design['pack'] }): void {
    const first = !untracked(this.made);
    gsap.killTweensOf(this.act);
    if (this.calm) {
      this.made.set(next);
      this.act.size = 1;
      return;
    }
    const tl = gsap.timeline();
    if (!first) tl.to(this.act, { size: 0.5, spin: `+=${Math.PI}`, duration: 0.2, ease: 'power2.in' });
    tl.add(() => this.made.set(next))
      .to(this.act, { size: 1, spin: `+=${first ? 0 : Math.PI}`, duration: 0.7, ease: 'back.out(1.5)' });
  }

  /** Picture of the icon alone, on a transparent background. */
  picture(size = 1024): Promise<Blob> {
    const { gl, scene, camera } = this.store.snapshot;
    const renderer = gl as unknown as WebGLRenderer;
    const cam = camera as PerspectiveCamera;
    const before = { size: renderer.getSize(new Vector2()), ratio: renderer.getPixelRatio(), aspect: cam.aspect };
    const podium = this.podium().nativeElement;
    podium.visible = false;
    renderer.setPixelRatio(1);
    renderer.setSize(size, size, false);
    cam.aspect = 1;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    const done = new Promise<Blob>((resolve, reject) =>
      renderer.domElement.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be saved.'))), 'image/png'));
    return done.finally(() => {
      podium.visible = true;
      renderer.setPixelRatio(before.ratio);
      renderer.setSize(before.size.x, before.size.y, false);
      cam.aspect = before.aspect;
      cam.updateProjectionMatrix();
    });
  }

  /** The icon as a binary glTF file, one metre tall. */
  async model(): Promise<Blob> {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const d = untracked(this.design);
    const group = new Group();
    group.name = d.name;
    for (const p of untracked(this.parts)) {
      const mesh = new Mesh(p.geometry, p.material);
      mesh.name = `${d.name} ${p.role}`;
      group.add(mesh);
    }
    group.scale.set(1 / 24, 1 / 24, d.depth / 24);
    const data = await new GLTFExporter().parseAsync(group, { binary: true });
    return new Blob([data as ArrayBuffer], { type: 'model/gltf-binary' });
  }
}
