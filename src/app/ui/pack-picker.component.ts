import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { PACKS } from '../forge/packs';
import type { PackId } from '../forge/packs';

let count = 0;

/** Row of radio buttons, one for each pack. */
@Component({
  selector: 'app-pack-picker',
  template: `
    <fieldset>
      <legend class="sr-only">{{ label() }}</legend>
      @for (p of packs; track p.id) {
        <label [style.--c]="p.id === 'wire' ? '#ff9a5c' : p.tray">
          <input type="radio" [name]="name" [value]="p.id" [checked]="pack() === p.id" (change)="pack.set(p.id)" />
          <span>{{ p.name }}</span>
        </label>
      }
    </fieldset>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    fieldset { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; margin: 0; padding: 0; border: 0; }
    label { position: relative; flex: none; }
    input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    span { display: block; padding: 9px 14px; border-radius: 9px; background: var(--ink-2); color: #fff; font-weight: 600; font-size: 0.95rem; line-height: 1.3; }
    input:hover + span { background: #31466f; }
    input:checked + span { background: var(--c); color: var(--ink); box-shadow: 0 0 0 2px var(--ink), inset 0 0 0 2px #ffffff90; }
    input:focus-visible + span { outline: 3px solid #fff; outline-offset: -5px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PackPicker {
  readonly pack = model.required<PackId>();
  readonly label = input('Pack');
  protected readonly packs = PACKS;
  protected readonly name = `pack-${count++}`;
}
