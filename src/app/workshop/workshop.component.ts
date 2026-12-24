import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { NgtCanvas } from 'angular-three/dom';
import { NeutralToneMapping } from 'three';
import { SWATCHES } from '../core/color';
import { download, fileName, svgOf } from '../core/export';
import { LibraryStore } from '../core/library.store';
import type { Design } from '../core/library.store';
import { ForgeService } from '../forge/forge.service';
import { packById } from '../forge/packs';
import type { PackId } from '../forge/packs';
import { IconSlot } from '../stage/slot.component';
import { StageService } from '../stage/stage.service';
import { PackPicker } from '../ui/pack-picker.component';
import { Bench } from './bench.component';

type ColorRole = 'main' | 'accent' | 'trim';
const TRIM_NAME: Partial<Record<PackId, string>> = { paper: 'Backing card', mosaic: 'Grout', stitch: 'Felt', enamel: 'Rim' };

/** Dialog where one icon is recoloured, reshaped and downloaded. */
@Component({
  selector: 'app-workshop',
  imports: [NgtCanvas, Bench, PackPicker, IconSlot],
  template: `
    <dialog #dialog aria-labelledby="workshop-title" (close)="closed()" (click)="backdrop($event)">
      <div class="view" [style.background]="tray()">
        @if (stage.flat()) {
          <app-icon-slot class="flat" [icon]="design().icon" [pack]="design().pack" [main]="design().main" [accent]="design().accent" />
        } @else if (live()) {
          <ngt-canvas [camera]="{ position: [15, 8, 60], fov: 34, near: 1, far: 300 }" [gl]="gl" [dpr]="[1, 2]" shadows="percentage">
            <app-bench *canvasContent [design]="design()" />
          </ngt-canvas>
          <p class="hint" [class.dark]="design().pack === 'wire'">Drag to turn it</p>
        }
      </div>
      <div class="panel">
        <div class="options">
        <header>
          <h2 id="workshop-title">{{ design().name }}</h2>
          <button type="button" class="close" (click)="dialog.close()" aria-label="Close the workshop">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg>
          </button>
        </header>
        <section>
          <h3>Pack</h3>
          <app-pack-picker label="Pack" [pack]="design().pack" (packChange)="setPack($event)" />
        </section>
        @for (r of roles(); track r.role) {
          <section>
            <h3 [id]="'c-' + r.role">{{ r.name }}</h3>
            <div class="swatches" role="group" [attr.aria-labelledby]="'c-' + r.role">
              @for (c of swatches; track c) {
                <button type="button" [style.background]="c" [attr.aria-label]="c" [attr.aria-pressed]="design()[r.role] === c" (click)="setColor(r.role, c)"></button>
              }
              <input #own type="color" [value]="design()[r.role]" (input)="setColor(r.role, own.value)" [attr.aria-label]="'Custom colour for ' + r.name" />
            </div>
          </section>
        }
        <section>
          <h3><label for="depth">Thickness</label></h3>
          <input #range id="depth" type="range" min="0.4" max="2.4" step="0.05" [value]="design().depth" (input)="patch({ depth: +range.value })" [attr.aria-valuetext]="percent() + ' percent'" />
        </section>
        </div>
        <footer>
          <button type="button" class="btn" (click)="save()" [disabled]="store.kitFull()">Save to your kit</button>
          <div class="files" role="group" aria-label="Download">
            <button type="button" class="btn quiet" (click)="saveSvg()">SVG</button>
            <button type="button" class="btn quiet" [disabled]="stage.flat() || busy()" (click)="savePng()">PNG</button>
            <button type="button" class="btn quiet" [disabled]="stage.flat() || busy()" (click)="saveGlb()">3D model</button>
            <button type="button" class="btn quiet" (click)="copy()">Copy SVG</button>
          </div>
          <p role="status">{{ store.notice() }}</p>
        </footer>
      </div>
    </dialog>
  `,
  styleUrl: './workshop.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Workshop {
  readonly start = input.required<Design>();
  protected readonly store = inject(LibraryStore);
  protected readonly stage = inject(StageService);
  private readonly forge = inject(ForgeService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly bench = viewChild(Bench);

  protected readonly design = linkedSignal(() => this.start());
  protected readonly live = signal(false);
  protected readonly busy = signal(false);
  protected readonly swatches = SWATCHES;
  protected readonly tray = computed(() => packById(this.design().pack).tray);
  protected readonly percent = computed(() => Math.round(this.design().depth * 100));
  protected readonly gl = { antialias: true, alpha: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.05 };
  private readonly hasAccent = signal(false);
  protected readonly roles = computed(() => {
    const trim = TRIM_NAME[this.design().pack];
    return [
      { role: 'main' as ColorRole, name: 'Main colour' },
      ...(this.hasAccent() ? [{ role: 'accent' as ColorRole, name: 'Second colour' }] : []),
      ...(trim ? [{ role: 'trim' as ColorRole, name: trim }] : []),
    ];
  });

  constructor() {
    this.stage.paused.set(true);
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      this.live.set(true);
      this.forge.outline(this.design().icon).then((p) => this.hasAccent.set(!!p.accent), console.error);
    });
  }

  protected patch(change: Partial<Design>): void {
    this.design.update((d) => ({ ...d, ...change }));
  }

  protected setColor(role: ColorRole, color: string): void {
    this.patch({ [role]: color });
  }

  /** Colours follow the pack until the visitor picks their own. */
  protected setPack(pack: PackId): void {
    const d = this.design();
    const from = packById(d.pack);
    const to = packById(pack);
    const next = (r: ColorRole) => (d[r] === from[r] ? to[r] : d[r]);
    this.patch({ pack, main: next('main'), accent: next('accent'), trim: to.trim });
  }

  protected backdrop(e: MouseEvent): void {
    if (e.target === this.dialog().nativeElement) this.dialog().nativeElement.close();
  }

  protected closed(): void {
    this.stage.paused.set(false);
    this.store.open.set(null);
    this.stage.wake(1500);
  }

  protected save(): void {
    const { icon, name, pack, main, accent, trim, depth } = this.design();
    this.store.save({ icon, name, pack, main, accent, trim, depth });
  }

  private async svg(): Promise<string> {
    return svgOf(this.design(), await this.forge.outline(this.design().icon));
  }

  protected async saveSvg(): Promise<void> {
    download(new Blob([await this.svg()], { type: 'image/svg+xml' }), `${fileName(this.design().name)}.svg`);
    this.store.say('The SVG was downloaded. It is the flat drawing in your colours.');
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(await this.svg());
      this.store.say('The SVG code is on your clipboard.');
    } catch {
      this.store.say('The browser blocked copying. Download the SVG instead.');
    }
  }

  protected savePng = () => this.export('png', (b) => b.picture());
  protected saveGlb = () => this.export('glb', (b) => b.model());

  private async export(type: 'png' | 'glb', make: (b: Bench) => Promise<Blob>): Promise<void> {
    const bench = this.bench();
    if (!bench || this.busy()) return;
    this.busy.set(true);
    try {
      const file = `${fileName(this.design().name)}-${this.design().pack}.${type}`;
      download(await make(bench), file);
      this.store.say(`${file} was downloaded.`);
    } catch (e) {
      console.error(e);
      this.store.say('The file could not be made. Try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
