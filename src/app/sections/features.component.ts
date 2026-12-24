import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { Scroller } from '../core/scroller';
import type { PackId } from '../forge/packs';
import { IconSlot, PropSlot } from '../stage/slot.component';
import { StageService } from '../stage/stage.service';
import type { PropKind } from '../stage/stage.service';
import { TrayDirective } from '../stage/tray.directive';

@Component({
  selector: 'app-features',
  imports: [TrayDirective, PropSlot, IconSlot],
  template: `
    <h2 class="sr-only">Highlights</h2>
    @for (f of features; track f.pack) {
      <button type="button" class="big" [appTray]="f.color" [lifts]="true" (click)="show(f.pack)">
        <app-prop-slot [prop]="f.prop">
          @if (stage.flat()) { <app-icon-slot [icon]="f.still" pack="block" accent="#ffffff" /> }
        </app-prop-slot>
        <span class="text">
          <strong>{{ f.title }}</strong>
          <span>{{ f.text }}</span>
        </span>
      </button>
    }
    <button type="button" class="wide" appTray="#e29bf2" [lifts]="true" (click)="openWorkshop()">
      <app-icon-slot icon="gear" pack="enamel" [order]="6" />
      <span class="text">
        <strong>The workshop</strong>
        <span>Change the pack, colours and thickness, then download SVG, PNG or a 3D model.</span>
      </span>
    </button>
    <button type="button" class="wide" appTray="#a99bff" [lifts]="true" (click)="scroll.to(null, 'draw')">
      <app-icon-slot icon="pencil" pack="cube" main="#14264a" accent="#ff8474" [order]="8" />
      <span class="text">
        <strong>Your own icons</strong>
        <span>Draw on a small grid or bring an SVG. It works in all eight packs too.</span>
      </span>
    </button>
  `,
  styles: `
    :host { display: grid; grid-template-columns: repeat(6, 1fr); gap: 26px 20px; }
    button { border: 0; font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
    strong { display: block; font-size: 1.22rem; font-weight: 700; }
    .text > span { display: block; margin-top: 8px; line-height: 1.5; }
    .big { grid-column: span 2; display: flex; flex-direction: column; padding: 0 0 26px; }
    .big app-prop-slot { width: 100%; aspect-ratio: 3 / 2.1; }
    .big app-prop-slot { display: grid; place-content: center; }
    .big app-prop-slot app-icon-slot { width: 150px; height: 150px; }
    .big .text { padding: 4px 28px 0; }
    .wide { grid-column: span 3; display: flex; align-items: center; gap: 24px; padding: 20px 28px; }
    .wide app-icon-slot { flex: none; width: 92px; height: 92px; }
    @media (max-width: 860px) {
      .big { grid-column: 1 / -1; flex-direction: row; align-items: center; padding: 10px 0; }
      .big app-prop-slot { flex: 0 0 48%; }
      .big .text { padding: 0 24px 0 6px; }
      .wide { grid-column: 1 / -1; }
    }
    @media (max-width: 540px) {
      .big { flex-direction: column; align-items: stretch; padding: 0 0 22px; }
      .big app-prop-slot { flex: none; }
      .big .text { padding: 0 22px; }
      .wide { padding: 18px 20px; gap: 18px; }
      .wide app-icon-slot { width: 72px; height: 72px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Features {
  private readonly store = inject(LibraryStore);
  protected readonly scroll = inject(Scroller);
  protected readonly stage = inject(StageService);
  protected readonly features: { pack: PackId; prop: PropKind; still: string; color: string; title: string; text: string }[] = [
    { pack: 'stitch', prop: 'hoop', still: 'bird', color: '#5fe0b5', title: 'Stitch', text: 'Satin thread, row by row, with a neat border sewn around the edge.' },
    { pack: 'balloon', prop: 'pump', still: 'whale', color: '#ff8474', title: 'Balloon', text: 'Foil icons with real curves and creases, pumped up until they are tight.' },
    { pack: 'paper', prop: 'knife', still: 'butterfly', color: '#ffcf3f', title: 'Papercut', text: 'Up to four sheets of card for every shape, stacked with a gap between them.' },
  ];

  protected show(pack: PackId): void {
    this.store.pack.set(pack);
    this.scroll.to(null, 'library');
  }

  protected openWorkshop(): void {
    this.store.open.set(this.store.designFor('rocket', 'Rocket', 'enamel'));
  }
}
