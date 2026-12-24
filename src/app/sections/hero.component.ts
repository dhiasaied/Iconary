import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { Scroller } from '../core/scroller';
import { PACKS } from '../forge/packs';
import { CATEGORIES, ICONS } from '../icons/library';
import { Word } from '../ui/word.component';

@Component({
  selector: 'app-hero',
  imports: [Word],
  template: `
    <h1>
      <span class="sr-only">Iconary</span>
      <app-word text="Iconary" class="mark" />
      <span class="line">Every icon drawn once, then made eight ways.</span>
    </h1>
    <form role="search" (submit)="search($event)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.3 4.3a1.2 1.2 0 0 0 1.7-1.7l-4.3-4.3A7.5 7.5 0 0 0 10.5 3m0 2.6a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8" /></svg>
      <input #box type="search" name="q" autocomplete="off" aria-label="Search icons" [placeholder]="'Search ' + icons + ' icons'"
        [value]="store.query()" (input)="store.query.set(box.value)" />
      <button type="submit">Search</button>
    </form>
    <ul>
      <li><a href="#library" (click)="scroll.to($event, 'library')">{{ icons }} icons</a></li>
      <li><a href="#packs" (click)="scroll.to($event, 'packs')">{{ packs }} packs</a></li>
      <li><a href="#categories" (click)="scroll.to($event, 'categories')">{{ categories }} categories</a></li>
      <li><a href="#draw" (click)="scroll.to($event, 'draw')">Draw your own</a></li>
    </ul>
  `,
  styles: `
    :host { display: block; text-align: center; }
    h1 { margin: 0; font-weight: 500; }
    .mark { font-size: min(21.4vw, 250px); padding-top: 0.12em; height: 1.16em; }
    .line { display: block; font-size: clamp(1.15rem, 2.4vw, 1.6rem); text-wrap: balance; }
    form {
      position: relative; display: flex; align-items: center; gap: 12px; max-width: 800px; margin: 26px auto 0; padding: 7px 8px 7px 24px;
      border: 2px solid var(--ink); border-radius: 99px; background: #fff;
    }
    form:focus-within { outline: 4px solid var(--sky); outline-offset: 1px; }
    form svg { flex: none; width: 24px; fill: var(--ink); }
    input { flex: 1; min-width: 0; height: 46px; border: 0; outline: 0; background: none; font: inherit; font-size: 1.05rem; color: inherit; }
    input::placeholder { color: var(--soft); opacity: 1; }
    button { height: 44px; padding: 0 24px; border: 0; border-radius: 99px; background: var(--ink); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
    button:hover { background: var(--ink-2); }
    ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px clamp(20px, 4vw, 48px); margin: 22px 0 0; padding: 0; list-style: none; }
    li a { display: inline-block; padding: 6px 0; color: var(--link); text-underline-offset: 4px; }
    @media (max-width: 480px) { form { padding-left: 16px; } button { padding: 0 16px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hero {
  protected readonly store = inject(LibraryStore);
  protected readonly scroll = inject(Scroller);
  protected readonly icons = ICONS.length;
  protected readonly packs = PACKS.length;
  protected readonly categories = CATEGORIES.length;

  protected search(e: Event): void {
    e.preventDefault();
    this.store.category.set('all');
    this.scroll.to(null, 'library');
  }
}
