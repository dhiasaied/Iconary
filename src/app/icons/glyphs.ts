import type { CustomDrawing } from '../forge/forge.worker';
import { ORIGIN, SPAN, simplify, trace } from './contour';

const cache = new Map<string, CustomDrawing>();
const N = 181;

/**
 * Turns a letter of the site's typeface into a drawing, so that words can be made in any pack.
 * The letter fills the 24-unit box by its cap height and sits in the middle.
 */
export function glyph(char: string): CustomDrawing {
  const found = cache.get(char);
  if (found) return found;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const px = N / SPAN;
  c.fillStyle = '#fff';
  c.font = `800 ${24 * px}px "Rubik Variable", sans-serif`;
  c.textAlign = 'center';
  c.fillText(char, N / 2, (17.6 - ORIGIN) * px);
  const image = c.getImageData(0, 0, N, N).data;
  const data = new Float32Array(N * N);
  for (let i = 0; i < data.length; i++) data[i] = 0.5 - image[i * 4 + 3] / 255;
  const main = trace({ n: N, step: SPAN / (N - 1), data }).map((l) => simplify(l, 0.03));
  const drawing = { id: `glyph-${char}`, name: char, main };
  cache.set(char, drawing);
  return drawing;
}
