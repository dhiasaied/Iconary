import { DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import type { Signal } from '@angular/core';
import { BufferGeometry, Color, Float32BufferAttribute, LatheGeometry, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from 'three';
import type { Group, Material, MeshStandardMaterialParameters } from 'three';
import { ForgeService } from '../../forge/forge.service';
import { packById } from '../../forge/packs';
import type { PackId } from '../../forge/packs';
import { materialFor } from '../materials';
import type { PropItem, StageService } from '../stage.service';

export const steel = new MeshStandardMaterial({ color: '#d5dae4', metalness: 1, roughness: 0.24, envMapIntensity: 1.4 });
export const brass = new MeshStandardMaterial({ color: '#f0bd57', metalness: 1, roughness: 0.26, envMapIntensity: 1.4 });
export const matt = (color: string, extra: MeshStandardMaterialParameters = {}) => new MeshStandardMaterial({ color, roughness: 0.75, ...extra });
export const glossy = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 });

/** Turned shape from [radius, height] pairs. */
export const turned = (profile: [number, number][], segments = 40) =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments);

/** Adds wood grain to a geometry as vertex colours, following its own coordinates. */
export function grain(g: BufferGeometry, light: string, dark: string, scale = 0.14): BufferGeometry {
  const p = g.getAttribute('position');
  const a = new Color(light), b = new Color(dark), c = new Color();
  const out: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const v = Math.sin((p.getX(i) + p.getY(i) * 0.35) * scale + Math.sin(p.getZ(i) * scale * 0.7) * 1.8) * 0.5 + 0.5;
    c.lerpColors(a, b, v * 0.7);
    out.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(out, 3));
  return g;
}

/** Loads an icon made in a given pack for use inside a model. */
export function madeIcon(icon: string, pack: PackId, colors: { main?: string; accent?: string; trim?: string } = {}): Signal<{ depth: number; parts: { role: string; geometry: BufferGeometry; material: Material }[] } | null> {
  const forge = inject(ForgeService);
  const out = signal<{ depth: number; parts: { role: string; geometry: BufferGeometry; material: Material }[] } | null>(null);
  effect(() => {
    forge.acquire(icon, pack).then((m) => {
      const palette = { ...packById(pack), ...colors };
      out.set({ depth: m.depth, parts: m.parts.map((p) => ({ ...p, material: materialFor(pack, p.role, palette[p.role]) })) });
    }, console.error);
  });
  inject(DestroyRef).onDestroy(() => forge.release(icon, pack));
  return out;
}

/** Places a model drawn in a 300 x 200 box on its slot and returns true while it is worth animating. */
export function placeProp(g: Group, item: PropItem, stage: StageService): boolean {
  g.visible = untracked(item.near);
  if (!g.visible) return false;
  const s = MathUtils.clamp(Math.min(item.w / 300, item.h / 200), 0.3, 1.6);
  g.position.set(item.x, -item.y, item.tray?.lift ?? 0);
  g.scale.setScalar(s);
  if (!stage.calm && untracked(item.near)) stage.wake(200);
  return true;
}
