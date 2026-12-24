import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { CustomDrawing } from '../forge/forge.worker';
import type { PackId } from '../forge/packs';
import { glyph } from '../icons/glyphs';
import { IconSlot } from '../stage/slot.component';

const FONT = '800 100px "Rubik Variable"';
let ready: Promise<unknown> | undefined;

/** A word built letter by letter as 3D objects. Without a pack, every letter uses a different one. */
@Component({
  selector: 'app-word',
  imports: [IconSlot],
  template: `
    @for (l of letters(); track $index) {
      <span class="letter" data-react [style.width.em]="l.width">
        <app-icon-slot [icon]="l.icon" [pack]="l.pack" [main]="l.main" [accent]="l.main" [trim]="trim()" [order]="$index * 2 + order()" [sway]="!pack()" />
      </span>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host { display: flex; justify-content: center; height: 1em; line-height: 1; }
    .letter { position: relative; flex: none; height: 1em; }
    app-icon-slot { position: absolute; top: 0; left: 50%; width: 1em; height: 1em; margin-left: -0.5em; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Word {
  readonly text = input.required<string>();
  readonly pack = input<PackId>();
  readonly main = input<string>();
  readonly trim = input<string>();
  readonly order = input(0);
  private readonly fontReady = signal(false);

  protected readonly letters = computed(() => {
    if (!this.fontReady()) return [];
    const c = document.createElement('canvas').getContext('2d')!;
    c.font = FONT;
    return [...this.text()].map((char, i): { icon: CustomDrawing; width: number; pack: PackId; main?: string } => {
      const pack = this.pack() ?? HERO_PACKS[i % HERO_PACKS.length].pack;
      return {
        icon: glyph(char),
        width: c.measureText(char).width / 100 + 0.045,
        pack,
        main: this.main() ?? (this.pack() ? undefined : HERO_PACKS[i % HERO_PACKS.length].main),
      };
    });
  });

  constructor() {
    ready ??= document.fonts.load(FONT, 'Iconary');
    ready.finally(() => this.fontReady.set(true));
  }
}

const HERO_PACKS: { pack: PackId; main: string }[] = [
  { pack: 'block', main: '#14264a' },
  { pack: 'balloon', main: '#ff5d6e' },
  { pack: 'cube', main: '#23a866' },
  { pack: 'stitch', main: '#ffcf3f' },
  { pack: 'mosaic', main: '#2f6fe8' },
  { pack: 'paper', main: '#ff7b54' },
  { pack: 'enamel', main: '#5b35c9' },
];
