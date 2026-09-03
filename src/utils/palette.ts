/**
 * Colour helpers shared by both avatar renderers.
 *
 * The vector renderer derives its shading from these at draw time; the sprite
 * compositor uses them to turn one indexed part image into any colour the
 * runner picks, which is what keeps the asset library small.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** A four-step ramp: shadow → base → light → highlight. */
export type Ramp = [string, string, string, string];

export function adjustBrightness(hex: string, percent: number): string {
  if (!hex || hex.length < 6) return hex;
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000ff) + Math.round(255 * (percent / 100));
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function hexToRgb(hex: string): Rgb {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

/**
 * Expand a single colour into the ramp the sprite parts are authored against.
 * Deliberately the same curve the vector renderer uses, so a config looks like
 * itself whichever renderer draws it.
 */
export function buildRamp(hex: string): Ramp {
  return [
    adjustBrightness(hex, -26),
    hex,
    adjustBrightness(hex, 18),
    adjustBrightness(hex, 38),
  ];
}
