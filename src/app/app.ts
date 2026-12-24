import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { LibraryStore } from './core/library.store';
import { ForgeService } from './forge/forge.service';
import { PACKS } from './forge/packs';
import { glyph } from './icons/glyphs';
import { ICONS } from './icons/library';
import { Draw } from './sections/draw.component';
import { Features } from './sections/features.component';
import { Header } from './sections/header.component';
import { Hero } from './sections/hero.component';
import { Kit } from './sections/kit.component';
import { Library } from './sections/library.component';
import { PackGallery } from './sections/pack-gallery.component';
import { Stage } from './stage/stage.component';
import { StageService } from './stage/stage.service';
import { Workshop } from './workshop/workshop.component';

function hasWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

@Component({
  selector: 'app-root',
  imports: [Stage, Header, Hero, Features, PackGallery, Library, Draw, Kit, Workshop],
  template: `
    <a class="skip" href="#library">Skip to the library</a>
    @if (!stage.flat()) {
      @defer (on idle) { <app-stage /> }
    }
    <div class="page">
      <app-header />
      <main class="wrap" id="top">
        <app-hero />
        <app-features />
        <app-pack-gallery />
        <app-library />
        <app-draw />
        <app-kit />
      </main>
      <footer>
        <div class="wrap">
          <p><strong>Iconary</strong> is designed and built by Dhia Eddine Saied.</p>
          <ul>
            <li><a href="https://github.com/dhiasaied">GitHub</a></li>
            <li><a href="https://www.linkedin.com/in/saied-dhia">LinkedIn</a></li>
            <li><a href="https://www.tiktok.com/@devdhia">TikTok</a></li>
          </ul>
        </div>
      </footer>
    </div>
    @defer (when store.open()) {
      @if (store.open(); as design) { <app-workshop [start]="design" /> }
    }
    @if (store.notice() && !store.open()) { <p class="toast" role="status">{{ store.notice() }}</p> }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(LibraryStore);
  protected readonly stage = inject(StageService);

  constructor() {
    if (!hasWebGL()) this.stage.flat.set(true);
    const forge = inject(ForgeService);
    let warmed = false;
    effect(() => {
      const ready = this.stage.ready();
      document.documentElement.classList.toggle('is-3d', ready);
      if (!ready || warmed) return;
      warmed = true;
      // Get the letters and icons further down the page ready before anyone scrolls there.
      const letters = new Set(PACKS.map((p) => p.name).join(''));
      forge.warm([...[...letters].map(glyph), ...ICONS.map((i) => i.id)]);
    });
  }
}
