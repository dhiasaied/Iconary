import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { Scroller } from '../core/scroller';
import { download, spriteOf } from '../core/export';
import { ForgeService } from '../forge/forge.service';
import { IconSlot } from '../stage/slot.component';
import { TrayDirective } from '../stage/tray.directive';

@Component({
  selector: 'app-kit',
  imports: [TrayDirective, IconSlot],
  template: `
    <div class="head">
      <h2 id="kit">Your kit</h2>
      @if (store.kit().length) { <button type="button" class="btn" (click)="sprite()">Download as one SVG</button> }
    </div>
    <div class="sheet" appTray="#5fe0b5">
      @if (store.kit().length) {
        <ul>
          @for (d of store.kit(); track d.key) {
            <li>
              <button type="button" class="open" (click)="store.open.set(d)">
                <app-icon-slot [icon]="d.icon" [pack]="d.pack" [main]="d.main" [accent]="d.accent" [trim]="d.trim" [depth]="d.depth" [order]="$index" />
                {{ d.name }}
              </button>
              <button type="button" class="remove" (click)="store.remove(d.key)" [attr.aria-label]="'Remove ' + d.name + ' from your kit'">Remove</button>
            </li>
          }
        </ul>
      } @else {
        <div class="empty">
          <app-icon-slot icon="bookmark" pack="paper" main="#14264a" accent="#ffcf3f" />
          <p>Icons you save in the workshop are kept here, in this browser.</p>
          <a class="btn" href="#library" (click)="scroll.to($event, 'library')">Choose an icon</a>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .sheet { margin-top: 28px; padding: 26px clamp(12px, 3vw, 32px); }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
    li { display: grid; justify-items: center; }
    li button { font: inherit; color: var(--ink); cursor: pointer; }
    li .open { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%; padding: 14px 4px 6px; border: 0; border-radius: 12px; background: none; font-weight: 500; }
    .open app-icon-slot { width: 82px; height: 82px; }
    li .remove { padding: 6px 10px; border: 0; background: none; font-size: 0.92rem; text-decoration: underline; text-underline-offset: 3px; }
    .empty { display: grid; justify-items: center; gap: 18px; padding: 22px; text-align: center; }
    .empty app-icon-slot { width: 96px; height: 96px; }
    .empty p { max-width: 36ch; margin: 0; line-height: 1.5; }
    @media (max-width: 480px) { ul { grid-template-columns: repeat(2, 1fr); } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Kit {
  protected readonly store = inject(LibraryStore);
  protected readonly scroll = inject(Scroller);
  private readonly forge = inject(ForgeService);

  protected async sprite(): Promise<void> {
    const kit = this.store.kit();
    const paths = await Promise.all(kit.map((d) => this.forge.outline(d.icon)));
    download(new Blob([spriteOf(kit.map((d, i) => ({ design: d, paths: paths[i] })))], { type: 'image/svg+xml' }), 'iconary-kit.svg');
    this.store.say('Your kit was downloaded as an SVG sprite.');
  }
}
