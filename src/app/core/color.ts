/** Lightens (positive) or darkens (negative) a hex colour. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const mix = (v: number) => Math.round(v + (to - v) * k).toString(16).padStart(2, '0');
  return `#${mix((n >> 16) & 255)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
}

export const SWATCHES = ['#14264a', '#2f5fe0', '#70bff8', '#1c7a4a', '#5fe0b5', '#b7e84a', '#ffcf3f', '#ff9a5c', '#ff8474', '#e8443f', '#ff5d9e', '#e29bf2', '#4b2bb8', '#ffffff'];
