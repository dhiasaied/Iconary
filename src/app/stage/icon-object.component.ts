import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { beforeRender } from 'angular-three';
import { gsap } from 'gsap';
import { MathUtils } from 'three';
import type { Group } from 'three';
import { ForgeService } from '../forge/forge.service';
import type { MadeIcon } from '../forge/forge.service';
import type { CustomDrawing } from '../forge/forge.worker';
import type { PackId } from '../forge/packs';
import { materialFor } from './materials';
import { StageService, TRAY_DEPTH } from './stage.service';
import type { IconItem } from './stage.service';

interface Shown {
  icon: string | CustomDrawing;
  pack: PackId;
  made: MadeIcon;
}

/** One icon lying on the page. Changing its pack turns it over and brings back the new version. */
@Component({
  selector: 'app-icon-object',
  template: `
    <ngt-group #root [dispose]="null">
      <ngt-group #body>
        @for (p of parts(); track p.role) {
          <ngt-mesh [geometry]="p.geometry" [material]="p.material" [castShadow]="true" [receiveShadow]="true" />
        }
      </ngt-group>
    </ngt-group>
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconObject {
  readonly item = input.required<IconItem>();
  private readonly root = viewChild.required<ElementRef<Group>>('root');
  private readonly body = viewChild.required<ElementRef<Group>>('body');
  private readonly stage = inject(StageService);
  private readonly forge = inject(ForgeService);

  private readonly shown = signal<Shown | null>(null);
  /** Colours change together with the shape, so the old version never shows the new pack's colours. */
  private readonly colors = linkedSignal<{ now: ReturnType<IconItem['colors']>; settled: boolean }, ReturnType<IconItem['colors']>>({
    source: () => ({ now: this.item().colors(), settled: this.shown()?.pack === this.item().pack() }),
    computation: ({ now, settled }, before) => (settled || !before ? now : before.value),
  });
  protected readonly parts = computed(() => {
    const s = this.shown();
    if (!s) return [];
    const colors = this.colors();
    return s.made.parts.map((p) => ({ role: p.role, geometry: p.geometry, material: materialFor(s.pack, p.role, colors[p.role]) }));
  });
  /** Values GSAP plays with. */
  private readonly act = { grow: 0, flip: 0, hop: 0 };

  constructor() {
    effect((clean) => {
      const item = this.item();
      const icon = item.icon();
      const pack = item.pack();
      if (!item.near()) return;
      const now = untracked(this.shown);
      if (now && now.pack === pack && now.icon === icon) return;
      let live = true;
      clean(() => (live = false));
      this.forge.acquire(icon, pack).then(
        (made) => (live ? this.swap({ icon, pack, made }) : this.forge.release(icon, pack)),
        (e) => { this.forge.release(icon, pack); if (live) console.error(e); },
      );
    });
    effect(() => { this.parts(); this.item().depth(); this.stage.wake(); });

    inject(DestroyRef).onDestroy(() => {
      gsap.killTweensOf(this.act);
      const s = untracked(this.shown);
      if (s) this.forge.release(s.icon, s.pack);
    });

    let placed = false;
    let lean = 0, tip = 0, raise = 0;
    const seed = Math.random() * 6;
    beforeRender(({ delta, clock }) => {
      const item = untracked(this.item);
      const g = this.root().nativeElement;
      const s = untracked(this.shown);
      g.visible = untracked(item.near) && !!s && this.act.grow > 0.001;
      if (!g.visible || !s) { if (!untracked(item.near)) placed = false; return; }
      const dt = Math.min(delta, 0.05);
      const { touch, calm, pointer } = this.stage;
      const size = Math.min(item.w, item.h) * untracked(item.fill);
      const scale = size / 24;
      const hover = untracked(item.hover) && !calm;
      const press = untracked(item.pressed);
      raise = MathUtils.damp(raise, press ? 0 : hover ? 0.3 : 0, 12, dt);
      const sway = untracked(item.sway) && !calm ? 1 : 0;
      const t = clock.elapsedTime + seed;
      const px = MathUtils.clamp((pointer.x - item.x) / 420, -1, 1);
      const py = MathUtils.clamp((pointer.y - (item.y - window.scrollY)) / 420, -1, 1);
      const follow = pointer.active && !touch && !calm ? (sway ? 0.34 : 0.14) : 0;
      lean = MathUtils.damp(lean, px * follow + (hover ? 0.42 : 0) + sway * Math.sin(t * 0.8) * 0.1, 7, dt);
      tip = MathUtils.damp(tip, py * follow + (hover ? -0.1 : 0) + sway * Math.cos(t * 0.65) * 0.07, 7, dt);

      const deep = scale * untracked(item.depth);
      const height = s.made.depth * deep;
      const floor = (item.tray ? item.tray.lift : -TRAY_DEPTH) + height / 2 + 1;
      const x = item.x, y = -item.y;
      // Icons glide to their new place when the grid is filtered.
      if (!placed) { g.position.set(x, y, floor); placed = true; }
      g.position.x = MathUtils.damp(g.position.x, x, 9, dt);
      g.position.y = MathUtils.damp(g.position.y, y, 9, dt);
      const edge = Math.abs(Math.sin(this.act.flip)) * size * 0.45;
      g.position.z = floor + (raise + this.act.hop) * size + edge + Math.abs(lean) * size * 0.3;
      g.rotation.set(tip, lean + this.act.flip, 0);
      g.scale.set(scale, scale, deep).multiplyScalar(this.act.grow);
      this.body().nativeElement.position.z = -s.made.depth / 2;
      if (sway || Math.abs(g.position.x - x) + Math.abs(g.position.y - y) > 0.3) this.stage.wake(200);
    });
  }

  private swap(next: Shown): void {
    const before = untracked(this.shown);
    const put = () => {
      const old = untracked(this.shown);
      this.shown.set(next);
      if (old) this.forge.release(old.icon, old.pack);
    };
    const { act, stage } = this;
    gsap.killTweensOf(act);
    if (stage.calm) {
      put();
      Object.assign(act, { grow: 1, flip: 0, hop: 0 });
      stage.wake();
      return;
    }
    const delay = Math.min(untracked(this.item().order), 40) * 0.022;
    stage.wake((delay + 1.4) * 1000);
    if (!before) {
      put();
      gsap.fromTo(act, { grow: 0, flip: -1.4, hop: 0.5 }, { grow: 1, flip: 0, hop: 0, duration: 0.85, delay, ease: 'back.out(1.6)' });
      return;
    }
    gsap.timeline({ delay })
      .to(act, { flip: Math.PI / 2, grow: 1, hop: 0.25, duration: 0.2, ease: 'power2.in' })
      .add(() => { put(); act.flip = -Math.PI / 2; })
      .to(act, { flip: 0, hop: 0, duration: 0.55, ease: 'back.out(1.7)' });
  }
}
