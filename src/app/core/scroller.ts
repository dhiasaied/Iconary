import { Injectable, effect, inject } from '@angular/core';
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { StageService } from '../stage/stage.service';

/** Smooth scrolling, driven by the same clock as the animations. */
@Injectable({ providedIn: 'root' })
export class Scroller {
  private readonly stage = inject(StageService);
  private readonly lenis = this.stage.calm ? null : new Lenis({ autoRaf: false, lerp: 0.12 });

  constructor() {
    if (this.lenis) {
      gsap.ticker.add((t) => this.lenis!.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    effect(() => (this.stage.paused() ? this.lenis?.stop() : this.lenis?.start()));
  }

  to(event: Event | null, id: string): void {
    event?.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    const y = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 24;
    if (this.lenis) this.lenis.scrollTo(y, { duration: 1.1, force: true });
    else window.scrollTo(0, y);
    if (event) {
      history.replaceState(null, '', id === 'top' ? location.pathname + location.search : `#${id}`);
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  }
}
