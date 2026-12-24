import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { Scroller } from '../core/scroller';
import { PACKS } from '../forge/packs';
import type { Pack } from '../forge/packs';
import { ICONS } from '../icons/library';
import { IconSlot } from '../stage/slot.component';
import { TrayDirective } from '../stage/tray.directive';
import { Word } from '../ui/word.component';

/** Colours used on the coloured trays, where a pack's own colours could disappear. */
const ON_TRAY: Partial<Record<Pack['id'], { word: string; main: string; accent: string; trim?: string }>> = {
  block: { word: '#14264a', main: '#14264a', accent: '#ffffff' },
  cube: { word: '#1c7a4a', main: '#1c7a4a', accent: '#ffffff' },
  paper: { word: '#2f5fe0', main: '#2f5fe0', accent: '#ffcf3f' },
  mosaic: { word: '#c4283c', main: '#c4283c', accent: '#14264a' },
  balloon: { word: '#ff5d9e', main: '#5b3df0', accent: '#ffd65c' },
  wire: { word: '#ff9a5c', main: '#ff9a5c', accent: '#ffe1a8' },
  stitch: { word: '#fff4dc', main: '#e8443f', accent: '#fff4dc' },
  enamel: { word: '#4b2bb8', main: '#4b2bb8', accent: '#ff8474' },
};

@Component({
  selector: 'app-pack-gallery',
  imports: [TrayDirective, IconSlot, Word],
  template: `
    <h2 id="packs">Eight packs, one set of drawings</h2>
    <p class="intro">A pack is a way of making things. Pick one and the whole library changes with it.</p>
    <ul>
      @for (p of packs; track p.id) {
        <li>
          <button type="button" [appTray]="p.tray" [lifts]="true" [class.dark]="p.id === 'wire'" (click)="choose(p)">
            <span class="sr-only">{{ p.name }}</span>
            <span class="row">@for (i of p.top; track i) { <app-icon-slot [icon]="i" [pack]="p.id" [main]="p.look.main" [accent]="p.look.accent" [order]="$index" /> }</span>
            <app-word [text]="p.name" [pack]="p.id" [main]="p.look.word" />
            <span class="row">@for (i of p.bottom; track i) { <app-icon-slot [icon]="i" [pack]="p.id" [main]="p.look.main" [accent]="p.look.accent" [order]="$index + 4" /> }</span>
            <span class="line">{{ p.line }}</span>
          </button>
        </li>
      }
      <li class="next">
        <p>Missing a shape? <a href="#draw" (click)="scroll.to($event, 'draw')">Draw it yourself</a> and all eight packs will make it.</p>
      </li>
    </ul>
  `,
  styles: `
    :host { display: block; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 30px 22px; margin: 34px 0 0; padding: 0; list-style: none; }
    button { container-type: inline-size; display: block; width: 100%; padding: 20px 14px 16px; border: 0; font: inherit; color: var(--ink); cursor: pointer; }
    .dark { color: #fff; }
    .row { display: flex; justify-content: space-between; padding: 0 4cqw; }
    .row app-icon-slot { width: 13.5cqw; height: 13.5cqw; }
    app-word { margin: 15px 0 5px; font-size: 18.5cqw; }
    .line { display: block; margin-top: 14px; font-size: 0.98rem; }
    .next { display: grid; place-content: center; min-height: 190px; padding: 24px; border: 2px dashed #a9b3c6; border-radius: 16px; text-align: center; }
    .next p { max-width: 24ch; margin: 0; line-height: 1.5; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PackGallery {
  private readonly store = inject(LibraryStore);
  protected readonly scroll = inject(Scroller);
  /** Eight different icons on every tray. */
  protected readonly packs = PACKS.map((p, i) => {
    const pick = Array.from({ length: 8 }, (_, k) => ICONS[(k * 8 + ((i * 3 + k * 5) % 8)) % ICONS.length].id);
    return { ...p, look: ON_TRAY[p.id]!, top: pick.slice(0, 4), bottom: pick.slice(4) };
  });

  protected choose(p: Pack): void {
    this.store.pack.set(p.id);
    this.scroll.to(null, 'library');
  }
}
