import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { CATEGORIES, ICONS } from '../icons/library';
import type { IconDrawing } from '../icons/library';
import { IconSlot } from '../stage/slot.component';
import { StageService } from '../stage/stage.service';
import { TrayDirective } from '../stage/tray.directive';
import { PackPicker } from '../ui/pack-picker.component';

@Component({
  selector: 'app-library',
  imports: [TrayDirective, IconSlot, PackPicker],
  template: `
    <h2 id="library">The library</h2>
    <div class="tools" id="categories">
      <input #box type="search" aria-label="Filter icons" placeholder="Filter by name or subject" autocomplete="off" [value]="store.query()" (input)="store.query.set(box.value)" />
      <fieldset>
        <legend class="sr-only">Category</legend>
        <label><input type="radio" name="category" [checked]="store.category() === 'all'" (change)="store.category.set('all')" /><span>All</span></label>
        @for (c of categories; track c.id) {
          <label><input type="radio" name="category" [checked]="store.category() === c.id" (change)="store.category.set(c.id)" /><span>{{ c.name }}</span></label>
        }
      </fieldset>
    </div>
    <div class="bar">
      <app-pack-picker label="Pack used for the library" [(pack)]="store.pack" />
      <p aria-live="polite">{{ store.results().length }} of {{ total }}</p>
    </div>
    <div class="sheet" appTray="#ffffff">
      @if (store.results().length) {
        <ul>
          @for (icon of store.results(); track icon.id) {
            <li>
              <button type="button" (click)="open(icon)">
                <app-icon-slot [icon]="icon.id" [pack]="store.pack()" [order]="$index % 40" />
                {{ icon.name }}
              </button>
            </li>
          }
        </ul>
      } @else {
        <div class="empty">
          <app-icon-slot icon="search" [pack]="store.pack()" />
          <p>Nothing matches {{ store.query() ? '“' + store.query() + '”' : 'this filter' }}. Try a simpler word, or look through everything.</p>
          <button type="button" class="btn" (click)="reset()">Show all {{ total }} icons</button>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .tools { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-top: 24px; scroll-margin-top: 20px; }
    .tools > input { flex: 0 1 280px; height: 46px; padding: 0 20px; border: 2px solid var(--ink); border-radius: 99px; background: #fff; color: inherit; font: inherit; }
    .tools > input::placeholder { color: var(--soft); opacity: 1; }
    .tools > input:focus-visible { outline: 4px solid var(--sky); outline-offset: 1px; }
    fieldset { display: flex; flex-wrap: wrap; gap: 2px; margin: 0; padding: 0; border: 0; }
    label { position: relative; }
    label input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    label span { display: block; padding: 9px 13px; border-radius: 99px; font-weight: 500; color: var(--soft); }
    label input:hover + span { color: var(--ink); }
    label input:checked + span { background: #fff; color: var(--ink); box-shadow: inset 0 0 0 2px var(--ink); }
    label input:focus-visible + span { outline: 3px solid var(--sky); }
    .bar { position: sticky; top: 10px; z-index: 5; display: flex; align-items: center; gap: 16px; margin: 18px 0 20px; padding: 8px 18px 8px 8px; border-radius: 16px; background: var(--ink); color: #fff; }
    .bar app-pack-picker { flex: 1; }
    .bar p { margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); margin: 0; padding: 0; list-style: none; overflow: hidden; border-radius: 16px; }
    li { margin: 0 -1px -1px 0; border: solid #e3e8f0; border-width: 0 1px 1px 0; }
    li button { display: flex; flex-direction: column; align-items: center; gap: 16px; width: 100%; padding: 26px 6px 16px; border: 0; border-radius: 12px; background: none; font: inherit; font-size: 0.95rem; color: var(--soft); cursor: pointer; }
    li button:hover { color: var(--ink); }
    li button:focus-visible { outline: 3px solid var(--link); outline-offset: -6px; }
    li app-icon-slot { width: 66px; height: 66px; }
    .empty { display: grid; justify-items: center; gap: 18px; padding: 56px 24px; text-align: center; }
    .empty app-icon-slot { width: 96px; height: 96px; }
    .empty p { max-width: 40ch; margin: 0; line-height: 1.5; }
    @media (max-width: 700px) {
      .tools > input { flex: 1 1 100%; }
      fieldset { flex-wrap: nowrap; overflow-x: auto; margin-inline: calc(var(--gutter) * -1); padding: 3px var(--gutter); scrollbar-width: none; }
      .bar { margin-inline: calc(var(--gutter) * -1 + 8px); padding-right: 14px; }
      .bar app-pack-picker { overflow-x: auto; scrollbar-width: none; border-radius: 9px; }
      .bar app-pack-picker ::ng-deep fieldset { flex-wrap: nowrap; }
      ul { grid-template-columns: repeat(3, 1fr); }
      li app-icon-slot { width: 58px; height: 58px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Library {
  protected readonly store = inject(LibraryStore);
  private readonly stage = inject(StageService);
  protected readonly categories = CATEGORIES;
  protected readonly total = ICONS.length;

  constructor() {
    // Filtering moves the cells, so their icons need new positions.
    effect(() => {
      this.store.results();
      untracked(() => this.stage.remeasure());
    });
  }

  protected open(icon: IconDrawing): void {
    this.store.open.set(this.store.designFor(icon.id, icon.name));
  }

  protected reset(): void {
    this.store.query.set('');
    this.store.category.set('all');
  }
}
