/**
 * Paper-doll sprite compositor.
 *
 * The avatar is assembled from small indexed PNGs — one per slot variant —
 * rather than one image per combination. With ~58 parts this covers the tens
 * of millions of configurations the editor can produce, and every part is
 * recoloured at composite time from the ramp key documented in
 * docs/sprite-pipeline.md.
 *
 * Everything here degrades to `null` rather than throwing: if the manifest is
 * missing, a part 404s, or the browser has no canvas, ChibiAvatar falls back to
 * the vector renderer.
 */

import { ChibiAvatarConfig, RaceMedal } from '../types';
import { buildRamp, hexToRgb, Ramp } from './palette';

const MANIFEST_URL = '/sprites/manifest.json';
const PART_BASE = '/sprites/';
const COMPOSITE_CACHE_LIMIT = 120;

/** Colour roles a slot can ask for. Each maps to one field of the config. */
export type PaletteRole =
  | 'skin'
  | 'hair'
  | 'facialHair'
  | 'top'
  | 'topAccent'
  | 'bottom'
  | 'shoe'
  | 'shoeAccent'
  | 'outerwear'
  | 'accessory'
  | 'eyewear'
  | 'eye'
  | 'watch';

export interface SpriteSlot {
  id: string;
  z: number;
  /** Field of ChibiAvatarConfig that picks the variant for this slot. */
  configKey: keyof ChibiAvatarConfig;
  palette: PaletteRole;
  accent?: PaletteRole;
  /** Variant to use when the config value has no art of its own. */
  fallback?: string;
}

export interface SpriteManifest {
  version: number;
  placeholders?: boolean;
  canvas: { width: number; height: number };
  rampKey: { ink: string; primary: string[]; accent: string[] };
  slots: SpriteSlot[];
  /** slot id → variant id → file path, relative to /sprites/. */
  parts: Record<string, Record<string, string>>;
}

/* -------------------------------------------------------------- manifest */

let manifestPromise: Promise<SpriteManifest | null> | null = null;

export function loadSpriteManifest(): Promise<SpriteManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch(MANIFEST_URL)
      .then((res) => (res.ok ? (res.json() as Promise<SpriteManifest>) : null))
      .catch(() => null);
  }
  return manifestPromise;
}

/** Drop the cached manifest — used by the dev-time asset reload. */
export function resetSpriteManifest(): void {
  manifestPromise = null;
  partCache.clear();
  compositeCache.clear();
}

/* ------------------------------------------------------------ part images */

const partCache = new Map<string, Promise<ImageData | null>>();

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function loadPart(file: string, width: number, height: number): Promise<ImageData | null> {
  const cached = partCache.get(file);
  if (cached) return cached;

  const pending = new Promise<ImageData | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = makeCanvas(width, height);
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });
      if (!ctx) return resolve(null);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      try {
        resolve(ctx.getImageData(0, 0, width, height));
      } catch {
        resolve(null); // Tainted canvas — treat as missing art.
      }
    };
    img.onerror = () => resolve(null);
    img.src = PART_BASE + file;
  });

  partCache.set(file, pending);
  return pending;
}

/* -------------------------------------------------------------- recolour */

type ColorTable = Map<number, [number, number, number]>;

const packRgb = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;

function buildColorTable(manifest: SpriteManifest, primary: Ramp, accent: Ramp, ink: string): ColorTable {
  const table: ColorTable = new Map();
  const add = (from: string, to: string) => {
    const f = hexToRgb(from);
    const t = hexToRgb(to);
    table.set(packRgb(f.r, f.g, f.b), [t.r, t.g, t.b]);
  };
  manifest.rampKey.primary.forEach((key, i) => add(key, primary[i]));
  manifest.rampKey.accent.forEach((key, i) => add(key, accent[i]));
  add(manifest.rampKey.ink, ink);
  return table;
}

/** Recolour one part into a scratch canvas, ready to be drawn onto the stack. */
function recolour(source: ImageData, table: ColorTable, width: number, height: number): HTMLCanvasElement | null {
  const canvas = makeCanvas(width, height);
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return null;

  const out = ctx.createImageData(width, height);
  const src = source.data;
  const dst = out.data;
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    if (a === 0) continue;
    const swap = table.get(packRgb(src[i], src[i + 1], src[i + 2]));
    if (swap) {
      dst[i] = swap[0];
      dst[i + 1] = swap[1];
      dst[i + 2] = swap[2];
    } else {
      // Not part of a ramp — a fixed colour the artist wants kept as drawn.
      dst[i] = src[i];
      dst[i + 1] = src[i + 1];
      dst[i + 2] = src[i + 2];
    }
    dst[i + 3] = a;
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------- compositing */

const PALETTE_SOURCE: Record<PaletteRole, (c: ChibiAvatarConfig) => string> = {
  skin: (c) => c.skinTone || '#fcd34d',
  hair: (c) => c.hairColor || '#582f0e',
  facialHair: (c) => c.facialHairColor || c.hairColor || '#6e4a3b',
  top: (c) => c.topColor || '#8233b8',
  topAccent: (c) => c.topAccentColor || '#f8fafc',
  bottom: (c) => c.bottomColor || '#8233b8',
  shoe: (c) => c.shoeColor || '#78350f',
  shoeAccent: (c) => c.shoeAccentColor || '#18181b',
  outerwear: (c) => c.outerwearColor || '#27272a',
  accessory: (c) => c.accessoryColor || '#8233b8',
  eyewear: (c) => c.eyewearColor || '#0f172a',
  eye: (c) => c.eyeColor || '#0f172a',
  watch: (c) => c.gpsWatchColor || '#22c55e',
};

/** Resolve the variant a slot should draw, or null when it draws nothing. */
function variantFor(slot: SpriteSlot, config: ChibiAvatarConfig, available: Record<string, string>): string | null {
  const raw = config[slot.configKey];
  // Booleans (the GPS watch) are on/off rather than a variant name.
  const key = typeof raw === 'boolean' ? (raw ? 'on' : 'none') : String(raw ?? 'none');
  if (key === 'none' || key === 'null' || key === 'undefined') return null;
  if (available[key]) return key;
  if (slot.fallback && available[slot.fallback]) return slot.fallback;
  return null;
}

/** The medal is procedural: it varies by finish and ribbon, not by an asset. */
function drawMedal(ctx: CanvasRenderingContext2D, medal: RaceMedal): void {
  const metals: Record<string, [string, string, string]> = {
    silver: ['#e2e8f0', '#94a3b8', '#ffffff'],
    bronze: ['#b45309', '#78350f', '#fcd34d'],
    rose_gold: ['#fb7185', '#be123c', '#ffe4e6'],
    neon_obsidian: ['#27272a', '#09090b', '#a855f7'],
    platinum: ['#f1f5f9', '#94a3b8', '#38bdf8'],
    gold: ['#eab308', '#854d0e', '#fef08a'],
  };
  const [base, shadow, highlight] = metals[medal.metalFinish] || metals.gold;
  const ribbon = medal.ribbonColors?.[0] || '#3b82f6';
  const ribbon2 = medal.ribbonColors?.[1] || ribbon;

  ctx.fillStyle = ribbon;
  ctx.fillRect(13, 27, 2, 6);
  ctx.fillStyle = ribbon2;
  ctx.fillRect(17, 27, 2, 6);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(13, 33, 6, 6);
  ctx.fillStyle = base;
  ctx.fillRect(14, 34, 4, 4);
  ctx.fillStyle = shadow;
  ctx.fillRect(16, 36, 2, 2);
  ctx.fillStyle = highlight;
  ctx.fillRect(14, 34, 1, 1);
}

/** Stable key for the composite cache: only the fields that affect pixels. */
export function spriteCacheKey(config: ChibiAvatarConfig, medal?: RaceMedal | null): string {
  return JSON.stringify([
    config.faceShape,
    config.skinTone,
    config.eyeStyle,
    config.eyeColor,
    config.hairStyle,
    config.hairColor,
    config.facialHair,
    config.facialHairColor,
    config.eyewear,
    config.eyewearColor,
    config.topType,
    config.topColor,
    config.topAccentColor,
    config.outerwear,
    config.outerwearColor,
    config.bottomType,
    config.bottomColor,
    config.shoeType,
    config.shoeColor,
    config.shoeAccentColor,
    config.accessoryType,
    config.accessoryColor,
    config.hasGpsWatch,
    config.gpsWatchColor,
    medal ? [medal.metalFinish, medal.ribbonColors] : null,
  ]);
}

const compositeCache = new Map<string, string>();

/**
 * Composite one avatar and return a PNG data URL at the manifest's native
 * resolution. Callers scale it up with CSS and `image-rendering: pixelated`.
 * Returns null whenever the sprite path cannot produce a full avatar, which is
 * the signal to fall back to the vector renderer.
 */
export async function renderAvatarSprite(
  config: ChibiAvatarConfig,
  medal?: RaceMedal | null,
): Promise<string | null> {
  const key = spriteCacheKey(config, medal);
  const hit = compositeCache.get(key);
  if (hit) return hit;

  const manifest = await loadSpriteManifest();
  if (!manifest) return null;

  const { width, height } = manifest.canvas;
  const canvas = makeCanvas(width, height);
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const slots = [...manifest.slots].sort((a, b) => a.z - b.z);
  let drewBody = false;
  let drewMedal = false;

  for (const slot of slots) {
    const available = manifest.parts[slot.id] || {};
    const variant = variantFor(slot, config, available);
    if (!variant) continue;

    const data = await loadPart(available[variant], width, height);
    if (!data) continue;

    const table = buildColorTable(
      manifest,
      buildRamp(PALETTE_SOURCE[slot.palette](config)),
      buildRamp(PALETTE_SOURCE[slot.accent || slot.palette](config)),
      '#18181b',
    );
    const layer = recolour(data, table, width, height);
    if (!layer) continue;

    ctx.drawImage(layer, 0, 0);
    if (slot.id === 'body') drewBody = true;

    // The medal hangs over the torso, after the last body-layer slot.
    if (slot.id === 'outerwear' && medal) {
      drawMedal(ctx, medal);
      drewMedal = true;
    }
  }

  // A sprite without a body is a broken asset set, not a valid avatar.
  if (!drewBody) return null;
  // Nothing was worn over the top, so the medal still needs drawing.
  if (medal && !drewMedal) drawMedal(ctx, medal);

  const url = canvas.toDataURL('image/png');
  if (compositeCache.size >= COMPOSITE_CACHE_LIMIT) {
    const oldest = compositeCache.keys().next().value;
    if (oldest) compositeCache.delete(oldest);
  }
  compositeCache.set(key, url);
  return url;
}
