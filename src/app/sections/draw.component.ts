import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import type { CustomDrawing } from '../forge/forge.worker';
import { packById } from '../forge/packs';
import type { PackId } from '../forge/packs';
import { PIXELS, drawingFromFile, drawingFromPixels } from '../icons/raster';
import type { Pixel } from '../icons/raster';
import { IconSlot } from '../stage/slot.component';
import { TrayDirective } from '../stage/tray.directive';
import { PackPicker } from '../ui/pack-picker.component';

const START = `
................
................
...11......11...
..1111....1111..
.111111..111111.
.11111111111111.
.11111111111111.
.11122111122111.
.11122111122111.
.11111111111111.
.11111122111111.
..111111111111..
...1111111111...
................
................
................`;

@Component({
  selector: 'app-draw',
  imports: [TrayDirective, IconSlot, PackPicker],
  template: `
    <h2 id="draw">Draw your own</h2>
    <p class="intro">Fill in the grid and watch it being made. Or bring an SVG or a transparent PNG.</p>
    <div class="sheet" appTray="#a99bff">
      <div class="pad">
        <div class="grid" role="grid" aria-label="Drawing grid" [attr.aria-rowcount]="size" [attr.aria-colcount]="size"
          (pointerdown)="start($event)" (pointermove)="move($event)" (pointerup)="stop()" (pointercancel)="stop()" (keydown)="key($event)">
          @for (row of rows; track row) {
            <div role="row">
              @for (col of rows; track col) {
                <span role="gridcell" [tabindex]="cursor() === row * size + col ? 0 : -1" [attr.data-i]="row * size + col" [class]="'p' + pixels()[row * size + col]"
                  [attr.aria-label]="'Row ' + (row + 1) + ', column ' + (col + 1) + ', ' + names[pixels()[row * size + col]]"></span>
              }
            </div>
          }
        </div>
        <div class="controls">
          <fieldset>
            <legend class="sr-only">Brush</legend>
            @for (b of brushes; track b.value) {
              <label><input type="radio" name="brush" [checked]="brush() === b.value" (change)="brush.set(b.value)" /><span><i [class]="'p' + b.value"></i>{{ b.name }}</span></label>
            }
          </fieldset>
          <label class="check"><input type="checkbox" [checked]="soft()" (change)="soft.set(!soft()); update()" /> Round the corners</label>
          <div class="actions">
            <button type="button" class="btn quiet" (click)="clear()">Clear</button>
            <label class="btn quiet file"><input type="file" accept="image/svg+xml,image/png" (change)="load($event)" />Open a file</label>
          </div>
          @if (problem()) { <p class="problem" role="alert">{{ problem() }}</p> }
        </div>
      </div>
      <div class="result">
        @if (drawing(); as d) {
          <app-icon-slot [icon]="d" [pack]="pack()" [main]="look().main" [accent]="look().accent" [sway]="true" />
        } @else {
          <p>Your icon will appear here.</p>
        }
        <app-pack-picker label="Pack used for your drawing" [(pack)]="pack" />
        <button type="button" class="btn" [disabled]="!drawing()" (click)="open()">Finish it in the workshop</button>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .sheet { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; margin-top: 34px; padding: clamp(18px, 3.4vw, 44px); }
    .grid { width: 100%; max-width: 480px; aspect-ratio: 1; padding: 8px; border-radius: 14px; background: #fff; touch-action: none; cursor: crosshair; user-select: none; display: grid; }
    .grid [role='row'] { display: grid; grid-template-columns: repeat(16, 1fr); }
    .grid span { margin: 1px; border-radius: 3px; background: #edf0f6; }
    .grid span:hover { box-shadow: inset 0 0 0 2px #a99bff; }
    .grid span:focus-visible { outline: 3px solid var(--coral); outline-offset: 0; }
    .grid .p1, i.p1 { background: var(--ink); }
    .grid .p2, i.p2 { background: var(--coral); }
    .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 20px; max-width: 480px; margin-top: 18px; }
    fieldset { display: flex; gap: 6px; margin: 0; padding: 0; border: 0; }
    fieldset label { position: relative; }
    fieldset input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    fieldset span { display: flex; align-items: center; gap: 8px; padding: 9px 13px; border-radius: 10px; background: #ffffff70; font-weight: 500; }
    fieldset input:checked + span { background: #fff; box-shadow: inset 0 0 0 2px var(--ink); }
    fieldset input:focus-visible + span { outline: 3px solid var(--ink); outline-offset: 2px; }
    i { width: 16px; height: 16px; border-radius: 4px; background: #fff; box-shadow: inset 0 0 0 2px #8b95ab; }
    i.p1, i.p2 { box-shadow: none; }
    .check { display: flex; align-items: center; gap: 9px; font-weight: 500; cursor: pointer; }
    .check input { width: 20px; height: 20px; accent-color: var(--ink); }
    .actions { display: flex; gap: 10px; }
    .file { position: relative; overflow: hidden; }
    .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; font-size: 0; }
    .file:focus-within { outline: 3px solid var(--ink); outline-offset: 2px; }
    .problem { flex-basis: 100%; margin: 0; padding: 10px 14px; border-radius: 10px; background: #fff; }
    .result { display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 20px; text-align: center; }
    .result app-icon-slot, .result > p { width: min(100%, 330px); aspect-ratio: 1; margin: auto; }
    .result > p { display: grid; place-content: center; }
    .result app-pack-picker ::ng-deep fieldset { justify-content: center; }
    @media (max-width: 800px) {
      .sheet { grid-template-columns: minmax(0, 1fr); gap: 28px; }
      .grid, .controls { margin-inline: auto; }
      .result app-icon-slot { width: min(78%, 280px); }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Draw {
  private readonly store = inject(LibraryStore);
  protected readonly size = PIXELS;
  protected readonly rows = Array.from({ length: PIXELS }, (_, i) => i);
  protected readonly names = ['empty', 'main colour', 'second colour'];
  protected readonly brushes: { value: Pixel; name: string }[] = [
    { value: 1, name: 'Main' }, { value: 2, name: 'Second' }, { value: 0, name: 'Erase' },
  ];
  protected readonly pixels = signal<Pixel[]>([...START.replace(/\s/g, '')].map((c) => (c === '.' ? 0 : Number(c)) as Pixel));
  protected readonly brush = signal<Pixel>(1);
  protected readonly soft = signal(true);
  protected readonly cursor = signal(0);
  protected readonly pack = signal<PackId>('balloon');
  protected readonly look = computed(() => (this.pack() === 'balloon' ? { main: '#ffcf3f', accent: '#14264a' } : packById(this.pack())));
  protected readonly problem = signal('');
  protected readonly drawing = signal<CustomDrawing | null>(null);
  private drawingNow = false;
  private timer = 0;

  constructor() {
    this.build();
  }

  protected start(e: PointerEvent): void {
    this.drawingNow = true;
    this.paint(e);
  }

  protected move(e: PointerEvent): void {
    if (this.drawingNow) this.paint(e);
  }

  protected stop(): void {
    this.drawingNow = false;
  }

  private paint(e: PointerEvent): void {
    if (!e.buttons) return this.stop();
    const i = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset['i'];
    if (i !== undefined) this.set(Number(i));
  }

  protected key(e: KeyboardEvent): void {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -PIXELS, ArrowDown: PIXELS } as Record<string, number>)[e.key];
    const at = this.cursor();
    if (step) {
      const to = at + step;
      const wraps = Math.abs(step) === 1 && Math.floor(to / PIXELS) !== Math.floor(at / PIXELS);
      if (to >= 0 && to < PIXELS ** 2 && !wraps) {
        this.cursor.set(to);
        (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-i="${to}"]`)?.focus();
      }
      e.preventDefault();
    } else if (e.key === ' ' || e.key === 'Enter') {
      this.set(at);
      e.preventDefault();
    }
  }

  private set(i: number): void {
    const value = this.brush();
    this.cursor.set(i);
    if (this.pixels()[i] === value) return;
    this.pixels.update((p) => p.map((v, k) => (k === i ? value : v)));
    this.update();
  }

  protected clear(): void {
    this.pixels.set(Array<Pixel>(PIXELS ** 2).fill(0));
    this.update();
  }

  /** Rebuilds the 3D version shortly after the last change. */
  protected update(): void {
    this.problem.set('');
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.build(), 220);
  }

  private build(): void {
    this.drawing.set(drawingFromPixels(this.pixels(), this.soft(), 'My icon'));
  }

  protected async load(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.problem.set('');
    clearTimeout(this.timer);
    try {
      this.drawing.set(await drawingFromFile(file));
    } catch (error) {
      this.problem.set(error instanceof Error ? error.message : 'This file could not be opened.');
    }
  }

  protected open(): void {
    const d = this.drawing();
    if (d) this.store.open.set({ ...this.store.designFor(d, d.name, this.pack()), ...pickColors(this.look()) });
  }
}

const pickColors = ({ main, accent }: { main: string; accent: string }) => ({ main, accent });
