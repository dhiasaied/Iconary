import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LibraryStore } from '../core/library.store';
import { Scroller } from '../core/scroller';

@Component({
  selector: 'app-header',
  template: `
    <div class="band">
      <div class="wrap">
        <a class="tab" href="#top" (click)="scroll.to($event, 'top')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="10" width="9" height="12.5" rx="2.4" fill="var(--ink)" /><circle cx="12" cy="5" r="3.6" fill="var(--coral)" /></svg>
          Iconary
        </a>
      </div>
    </div>
    <nav class="wrap" aria-label="Main">
      <a href="#packs" (click)="scroll.to($event, 'packs')">Packs</a>
      <a href="#library" (click)="scroll.to($event, 'library')">Library</a>
      <a href="#draw" (click)="scroll.to($event, 'draw')">Draw</a>
      <a class="kit" href="#kit" (click)="scroll.to($event, 'kit')">Your kit <span class="count">{{ store.kit().length }}</span></a>
    </nav>
  `,
  styles: `
    :host { display: block; }
    .band { background: var(--band); padding-top: 14px; }
    .tab {
      position: relative; display: inline-flex; align-items: center; gap: 10px; margin-left: -14px;
      padding: 14px 26px 14px 20px; border-radius: 10px 10px 0 0; background: var(--page);
      font-weight: 700; font-size: 1.1rem; text-decoration: none;
    }
    .tab svg { width: 26px; height: 26px; }
    nav { display: flex; align-items: center; gap: clamp(16px, 3vw, 36px); padding-block: 18px 6px; }
    nav a { padding: 8px 2px; text-decoration: none; color: var(--soft); font-weight: 500; }
    nav a:hover { color: var(--ink); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
    .kit { margin-left: auto; white-space: nowrap; }
    .count { display: inline-block; min-width: 1.7em; margin-left: 4px; padding: 1px 6px; border-radius: 99px; background: var(--ink); color: #fff; font-size: 0.85em; text-align: center; font-variant-numeric: tabular-nums; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly store = inject(LibraryStore);
  protected readonly scroll = inject(Scroller);
}
