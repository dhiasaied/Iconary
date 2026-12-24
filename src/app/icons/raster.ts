import type { CustomDrawing } from '../forge/forge.worker';
import type { Point } from './sdf';
import { ORIGIN, SPAN, simplify, trace } from './contour';

const N = 181;
const STEP = SPAN / (N - 1);
/** Imported and drawn icons keep this margin inside the 24-unit box. */
const MARGIN = 2;

const outlines = (data: Float32Array): Point[][] => trace({ n: N, step: STEP, data }).map((l) => simplify(l, 0.02));
const drawingId = () => `own-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const PIXELS = 16;
/** 0 is empty, 1 the main colour, 2 the second colour. */
export type Pixel = 0 | 1 | 2;

/** Outlines of a pixel drawing, with square or soft corners. */
export function drawingFromPixels(cells: readonly Pixel[], soft: boolean, name: string): CustomDrawing | null {
  const size = (24 - MARGIN * 2) / PIXELS;
  const layer = (value: Pixel) => {
    let data = new Float32Array(N * N).fill(1);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const x = Math.floor((ORIGIN + i * STEP - MARGIN) / size);
        const y = Math.floor((ORIGIN + j * STEP - MARGIN) / size);
        if (x >= 0 && y >= 0 && x < PIXELS && y < PIXELS && cells[y * PIXELS + x] === value) data[j * N + i] = -1;
      }
    }
    if (soft) data = blur(blur(blur(data, 3), 3), 3);
    return outlines(data);
  };
  const main = layer(1);
  const accent = layer(2);
  if (!main.length && !accent.length) return null;
  return main.length
    ? { id: drawingId(), name, main, accent: accent.length ? accent : undefined }
    : { id: drawingId(), name, main: accent };
}

function blur(src: Float32Array, r: number): Float32Array<ArrayBuffer> {
  const pass = (from: Float32Array, dx: number, dy: number) => {
    const out = new Float32Array(N * N).fill(1);
    for (let j = r; j < N - r; j++) {
      for (let i = r; i < N - r; i++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += from[(j + k * dy) * N + i + k * dx];
        out[j * N + i] = s / (2 * r + 1);
      }
    }
    return out;
  };
  return pass(pass(src, 1, 0), 0, 1);
}

const MAX_BYTES = 1_000_000;

/**
 * Reads an SVG or a transparent PNG. The file is only ever drawn as an image,
 * so scripts inside an SVG never run. The most common colour becomes the main layer.
 */
export async function drawingFromFile(file: File): Promise<CustomDrawing> {
  if (!/^image\/(svg\+xml|png)$/.test(file.type)) throw new Error('Choose an SVG or a PNG file.');
  if (file.size > MAX_BYTES) throw new Error('That file is larger than 1 MB. Choose a smaller one.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => { throw new Error('This file could not be read as an image.'); });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = N;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const box = (24 - MARGIN * 2) / STEP;
    const ratio = (image.naturalWidth || 1) / (image.naturalHeight || 1);
    const w = ratio >= 1 ? box : box * ratio;
    const h = ratio >= 1 ? box / ratio : box;
    c.drawImage(image, (N - w) / 2, (N - h) / 2, w, h);
    const px = c.getImageData(0, 0, N, N).data;

    const counts = new Map<number, number>();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 200) continue;
      const key = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (top === undefined) throw new Error('This image looks empty. Use one with a solid shape on a transparent background.');
    const [r, g, b] = [((top >> 6) & 7) * 32 + 16, ((top >> 3) & 7) * 32 + 16, (top & 7) * 32 + 16];
    const main = new Float32Array(N * N);
    const accent = new Float32Array(N * N);
    for (let i = 0; i < main.length; i++) {
      const alpha = px[i * 4 + 3] / 255;
      const far = Math.min(1, Math.hypot(px[i * 4] - r, px[i * 4 + 1] - g, px[i * 4 + 2] - b) / 150);
      main[i] = 0.5 - alpha * (1 - far);
      accent[i] = 0.5 - alpha * far;
    }
    const name = file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').slice(0, 24) || 'My icon';
    const loops = outlines(main);
    const second = outlines(accent).filter((l) => l.length > 5);
    if (!loops.length) throw new Error('No shape was found in this image.');
    return { id: drawingId(), name, main: loops, accent: second.length ? second : undefined };
  } finally {
    URL.revokeObjectURL(url);
  }
}
