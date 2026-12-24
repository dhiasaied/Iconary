import type { IconPaths } from '../forge/forge.service';
import type { Design } from './library.store';

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fileName = (name: string) => name.toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '') || 'icon';

const shapes = ({ main, accent }: Pick<Design, 'main' | 'accent'>, p: IconPaths) =>
  `<path fill="${main}" fill-rule="evenodd" d="${p.main}"/>` + (p.accent ? `<path fill="${accent}" fill-rule="evenodd" d="${p.accent}"/>` : '');

export const svgOf = (design: Pick<Design, 'name' | 'main' | 'accent'>, paths: IconPaths): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img"><title>${escape(design.name)}</title>${shapes(design, paths)}</svg>`;

/** One SVG file with a symbol for each icon. Repeated names get a number. */
export function spriteOf(items: { design: Design; paths: IconPaths }[]): string {
  const used = new Map<string, number>();
  const symbols = items.map(({ design, paths }) => {
    const base = fileName(design.name);
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return `  <symbol id="${n > 1 ? `${base}-${n}` : base}" viewBox="0 0 24 24"><title>${escape(design.name)}</title>${shapes(design, paths)}</symbol>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`;
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
