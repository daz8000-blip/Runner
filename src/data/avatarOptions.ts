/**
 * Single source of truth for everything the avatar creator can offer.
 *
 * Keeping the catalogue here (rather than inline in the creator's JSX) means
 * the UI, the randomiser, the presets and the unlock gating all agree on which
 * variants actually exist — and every entry maps to a shape ChibiAvatar draws.
 */

import { ChibiAvatarConfig } from '../types';

export interface AvatarOption<T extends string> {
  id: T;
  label: string;
  /** One-line explanation shown under the label on wide tiles. */
  desc?: string;
  /** Lifetime kilometres needed before the option can be selected. */
  unlockKm?: number;
}

export interface Swatch {
  label: string;
  hex: string;
}

/* ------------------------------------------------------------------ body */

export const SKIN_TONES: (Swatch & { id: string })[] = [
  { id: 'porcelain', label: 'Porcelain', hex: '#ffe0c2' },
  { id: 'fair', label: 'Alabaster', hex: '#fed7aa' },
  { id: 'peach', label: 'Warm Peach', hex: '#fcd34d' },
  { id: 'caramel', label: 'Caramel', hex: '#fb923c' },
  { id: 'tan', label: 'Sun-kissed', hex: '#d97706' },
  { id: 'bronze', label: 'Bronze', hex: '#b45309' },
  { id: 'umber', label: 'Rich Umber', hex: '#92400e' },
  { id: 'deep', label: 'Deep Espresso', hex: '#78350f' },
  { id: 'cyber', label: 'Retro Cyan', hex: '#38bdf8' },
  { id: 'mint', label: 'Synthwave Mint', hex: '#5eead4' },
];

export const FACE_SHAPES: AvatarOption<ChibiAvatarConfig['faceShape']>[] = [
  { id: 'chibi_round', label: 'Round', desc: 'Classic wide chibi head' },
  { id: 'chibi_oval', label: 'Oval', desc: 'Slightly narrower jaw' },
  { id: 'chibi_cute', label: 'Soft', desc: 'Tapered chin, big cheeks' },
];

export const EYE_STYLES: AvatarOption<ChibiAvatarConfig['eyeStyle']>[] = [
  { id: 'determined', label: 'Determined', desc: 'Angled brows, race face' },
  { id: 'happy', label: 'Joyful', desc: 'Curved finish-line smile eyes' },
  { id: 'focused', label: 'Focused', desc: 'Narrowed threshold stare' },
  { id: 'wink', label: 'Wink', desc: 'One eye closed, playful' },
  { id: 'sparkle', label: 'Sparkle', desc: 'Wide eyes with twin glints' },
  { id: 'zen', label: 'Zen', desc: 'Closed, easy-run calm' },
  { id: 'cool_shades', label: 'Shaded', desc: 'Eyes hidden behind visor glare' },
];

export const EYE_COLORS: Swatch[] = [
  { label: 'Midnight', hex: '#0f172a' },
  { label: 'Espresso', hex: '#4b2e1e' },
  { label: 'Hazel', hex: '#b45309' },
  { label: 'Forest', hex: '#15803d' },
  { label: 'Ocean', hex: '#0284c7' },
  { label: 'Violet', hex: '#7c3aed' },
];

/* ------------------------------------------------------------------ hair */

export const HAIR_STYLES: AvatarOption<ChibiAvatarConfig['hairStyle']>[] = [
  { id: 'crop', label: 'Runner Crop', desc: 'Tidy all-rounder' },
  { id: 'crew_cut', label: 'Aero Crew', desc: 'Close-shorn, low drag' },
  { id: 'fade', label: 'Taper Fade', desc: 'Sharp sides, volume on top' },
  { id: 'spiky', label: 'Speed Spikes', desc: 'Three-point anime spikes' },
  { id: 'bob', label: 'Classic Bob', desc: 'Chin-length, blunt fringe' },
  { id: 'ponytail', label: 'Ponytail', desc: 'Swinging tail with hair tie' },
  { id: 'flowing', label: 'Flowing', desc: 'Long hair caught in the wind' },
  { id: 'curly_bun', label: 'Curly Bun', desc: 'Coiled top-knot' },
  { id: 'afro', label: 'Chibi Afro', desc: 'Full rounded halo' },
  { id: 'headband_curls', label: 'Headband Curls', desc: 'Curls held back by a band' },
  { id: 'bald', label: 'Shaved', desc: 'No hair at all' },
];

export const HAIR_COLORS: Swatch[] = [
  { label: 'Chestnut', hex: '#582f0e' },
  { label: 'Jet Black', hex: '#0f172a' },
  { label: 'Slate', hex: '#334155' },
  { label: 'Auburn', hex: '#b45309' },
  { label: 'Golden', hex: '#fbbf24' },
  { label: 'Sandy', hex: '#e7c99a' },
  { label: 'Silver', hex: '#cbd5e1' },
  { label: 'Violet', hex: '#8233b8' },
  { label: 'Electric', hex: '#06b6d4' },
  { label: 'Lime', hex: '#84cc16' },
  { label: 'Rose', hex: '#f43f5e' },
];

export const FACIAL_HAIR: AvatarOption<NonNullable<ChibiAvatarConfig['facialHair']>>[] = [
  { id: 'none', label: 'Clean Shaven' },
  { id: 'stubble', label: 'Stubble', desc: 'Five o’clock shadow' },
  { id: 'mustache', label: 'Mustache', desc: 'Retro marathon ’stache' },
  { id: 'short_beard', label: 'Goatee', desc: 'Chin beard and mustache' },
  { id: 'beard', label: 'Full Beard', desc: 'Trimmed jawline beard' },
];

/* --------------------------------------------------------------- eyewear */

export const EYEWEAR: AvatarOption<NonNullable<ChibiAvatarConfig['eyewear']>>[] = [
  { id: 'none', label: 'None', desc: 'Nothing on the face' },
  { id: 'glasses', label: 'Spectacles', desc: 'Square frames with a glint' },
  { id: 'sunglasses', label: 'Speed Shades', desc: 'Wraparound racing lens' },
  { id: 'retro_aviators', label: 'Aviators', desc: 'Teardrop gold frames' },
  { id: 'visor', label: 'Eye Shield', desc: 'Single-piece tinted shield' },
];

export const EYEWEAR_COLORS: Swatch[] = [
  { label: 'Obsidian', hex: '#0f172a' },
  { label: 'Gunmetal', hex: '#475569' },
  { label: 'Gold', hex: '#eab308' },
  { label: 'Sunset', hex: '#f97316' },
  { label: 'Ice', hex: '#38bdf8' },
  { label: 'Rose', hex: '#fb7185' },
];

/* ------------------------------------------------------------------ tops */

export const TOP_TYPES: AvatarOption<ChibiAvatarConfig['topType']>[] = [
  { id: 'tech_tee', label: 'Technical Tee', desc: 'Short sleeves, everyday' },
  { id: 'singlet', label: 'Racing Singlet', desc: 'Cutaway club vest' },
  { id: 'retro_tank', label: '80s Tank', desc: 'Chest stripe throwback' },
  { id: 'crop_top', label: 'Crop Top', desc: 'Cropped summer cut' },
  { id: 'finisher_jersey', label: 'Finisher Jersey', desc: 'Sleeve bands and chest panel', unlockKm: 250 },
  { id: 'hoodie', label: 'Warm-up Hoodie', desc: 'Hood and kangaroo pocket' },
  { id: 'windbreaker', label: 'Windbreaker', desc: 'Zipped shell with collar' },
];

export const OUTERWEAR: AvatarOption<NonNullable<ChibiAvatarConfig['outerwear']>>[] = [
  { id: 'none', label: 'None', desc: 'Just the top layer' },
  { id: 'hydration_vest', label: 'Hydration Vest', desc: 'Twin chest flasks and clips' },
  { id: 'windbreaker', label: 'Shell Jacket', desc: 'Open jacket over the top' },
];

export const APPAREL_COLORS: Swatch[] = [
  { label: 'Royal Purple', hex: '#8233b8' },
  { label: 'Charcoal', hex: '#27272a' },
  { label: 'Sky Blue', hex: '#0284c7' },
  { label: 'Neon Mint', hex: '#10b981' },
  { label: 'Hyper Pink', hex: '#f43f5e' },
  { label: 'Solar Amber', hex: '#f59e0b' },
  { label: 'Obsidian', hex: '#0f172a' },
  { label: 'Trail Brown', hex: '#78350f' },
  { label: 'Crimson', hex: '#dc2626' },
  { label: 'Pure White', hex: '#f8fafc' },
  { label: 'Champion Gold', hex: '#eab308' },
  { label: 'Deep Teal', hex: '#0f766e' },
];

/* --------------------------------------------------------------- bottoms */

export const BOTTOM_TYPES: AvatarOption<ChibiAvatarConfig['bottomType']>[] = [
  { id: 'split_shorts', label: 'Split Shorts', desc: 'Racing cut with side splits' },
  { id: 'track_shorts', label: 'Track Shorts', desc: 'Straight hem, mid length' },
  { id: 'retro_shorties', label: 'Retro Shorties', desc: 'Short shorts with piping' },
  { id: 'spats_2in1', label: '2-in-1 Spats', desc: 'Shorts over compression liner' },
  { id: 'tights', label: 'Full Tights', desc: 'Ankle-length compression' },
];

/* ----------------------------------------------------------------- shoes */

export const SHOE_TYPES: AvatarOption<ChibiAvatarConfig['shoeType']>[] = [
  { id: 'daily_trainer', label: 'Daily Trainer', desc: 'Max cushion, everyday miles' },
  { id: 'trail_shoes', label: 'Trail Shoes', desc: 'Lugged outsole, rock plate' },
  { id: 'carbon_racer', label: 'Carbon Racer', desc: 'Stacked foam and a plate' },
  { id: 'cyber_kicks', label: 'Cyber Kicks', desc: 'Glowing sole strip', unlockKm: 500 },
  { id: 'gold_spikes', label: 'Golden Spikes', desc: 'Track spikes in solid gold', unlockKm: 1000 },
];

/* ----------------------------------------------------------- accessories */

export const ACCESSORY_TYPES: AvatarOption<ChibiAvatarConfig['accessoryType']>[] = [
  { id: 'none', label: 'None', desc: 'Hair on show' },
  { id: 'cap', label: 'Runner Cap', desc: 'Curved brim, five panel' },
  { id: 'backward_cap', label: 'Backward Cap', desc: 'Brim flipped, strap forward' },
  { id: 'visor', label: 'Sun Visor', desc: 'Open-top aero visor' },
  { id: 'headband', label: 'Headband', desc: 'Terrycloth sweatband' },
  { id: 'beanie', label: 'Winter Beanie', desc: 'Folded brim with bobble' },
  { id: 'headphones', label: 'Headphones', desc: 'Over-ear cans with LED' },
  { id: 'sunglasses', label: 'Shades Only', desc: 'Nothing on the head' },
  { id: 'halo_crown', label: 'Halo Crown', desc: 'Legendary distance crown', unlockKm: 1000 },
];

export const WATCH_COLORS: Swatch[] = [
  { label: 'GPS Green', hex: '#22c55e' },
  { label: 'Ice Blue', hex: '#38bdf8' },
  { label: 'Amber', hex: '#f59e0b' },
  { label: 'Hot Pink', hex: '#f472b6' },
];

/* --------------------------------------------------------------- presets */

export interface AvatarPreset {
  id: string;
  name: string;
  tagline: string;
  config: Omit<ChibiAvatarConfig, 'activeMedalId' | 'bibNumber'>;
}

const basePreset = {
  faceShape: 'chibi_round' as const,
  eyeColor: '#0f172a',
  hasFinisherBib: false,
  gpsWatchColor: '#22c55e',
};

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'trail-scout',
    name: 'Trail Scout',
    tagline: 'Vest, cap and lugged shoes for the long climbs',
    config: {
      ...basePreset,
      skinTone: '#fcd34d',
      skinToneId: 'peach',
      eyeStyle: 'determined',
      hairStyle: 'crop',
      hairColor: '#582f0e',
      facialHair: 'beard',
      facialHairColor: '#6e4a3b',
      eyewear: 'glasses',
      eyewearColor: '#0f172a',
      outerwear: 'hydration_vest',
      outerwearColor: '#27272a',
      topType: 'tech_tee',
      topColor: '#8233b8',
      topAccentColor: '#6b21a8',
      bottomType: 'split_shorts',
      bottomColor: '#8233b8',
      shoeType: 'trail_shoes',
      shoeColor: '#78350f',
      shoeAccentColor: '#18181b',
      accessoryType: 'cap',
      accessoryColor: '#8233b8',
      hasGpsWatch: true,
    },
  },
  {
    id: 'track-sprinter',
    name: 'Track Sprinter',
    tagline: 'Singlet, split shorts and shades on the start line',
    config: {
      ...basePreset,
      skinTone: '#b45309',
      skinToneId: 'bronze',
      eyeStyle: 'focused',
      hairStyle: 'fade',
      hairColor: '#0f172a',
      facialHair: 'stubble',
      facialHairColor: '#0f172a',
      eyewear: 'sunglasses',
      eyewearColor: '#0f172a',
      outerwear: 'none',
      outerwearColor: '#27272a',
      topType: 'singlet',
      topColor: '#dc2626',
      topAccentColor: '#f8fafc',
      bottomType: 'retro_shorties',
      bottomColor: '#0f172a',
      shoeType: 'carbon_racer',
      shoeColor: '#f8fafc',
      shoeAccentColor: '#dc2626',
      accessoryType: 'headband',
      accessoryColor: '#dc2626',
      hasGpsWatch: false,
    },
  },
  {
    id: 'parkrun-regular',
    name: 'Parkrun Regular',
    tagline: 'Saturday morning tee, ponytail and daily trainers',
    config: {
      ...basePreset,
      skinTone: '#fed7aa',
      skinToneId: 'fair',
      eyeStyle: 'happy',
      hairStyle: 'ponytail',
      hairColor: '#b45309',
      facialHair: 'none',
      facialHairColor: '#b45309',
      eyewear: 'none',
      eyewearColor: '#0f172a',
      outerwear: 'none',
      outerwearColor: '#27272a',
      topType: 'tech_tee',
      topColor: '#0284c7',
      topAccentColor: '#f8fafc',
      bottomType: 'track_shorts',
      bottomColor: '#27272a',
      shoeType: 'daily_trainer',
      shoeColor: '#10b981',
      shoeAccentColor: '#18181b',
      accessoryType: 'none',
      accessoryColor: '#0284c7',
      hasGpsWatch: true,
    },
  },
  {
    id: 'winter-miles',
    name: 'Winter Miles',
    tagline: 'Beanie, shell jacket and full tights for the dark months',
    config: {
      ...basePreset,
      skinTone: '#ffe0c2',
      skinToneId: 'porcelain',
      eyeStyle: 'determined',
      hairStyle: 'curly_bun',
      hairColor: '#334155',
      facialHair: 'none',
      facialHairColor: '#334155',
      eyewear: 'none',
      eyewearColor: '#0f172a',
      outerwear: 'windbreaker',
      outerwearColor: '#0f766e',
      topType: 'hoodie',
      topColor: '#27272a',
      topAccentColor: '#0f766e',
      bottomType: 'tights',
      bottomColor: '#0f172a',
      shoeType: 'daily_trainer',
      shoeColor: '#0f766e',
      shoeAccentColor: '#f8fafc',
      accessoryType: 'beanie',
      accessoryColor: '#f59e0b',
      hasGpsWatch: true,
    },
  },
  {
    id: 'neon-nightrunner',
    name: 'Neon Night Runner',
    tagline: 'Headphones, crop top and glowing soles after dark',
    config: {
      ...basePreset,
      skinTone: '#78350f',
      skinToneId: 'deep',
      eyeStyle: 'sparkle',
      hairStyle: 'afro',
      hairColor: '#8233b8',
      facialHair: 'none',
      facialHairColor: '#8233b8',
      eyewear: 'none',
      eyewearColor: '#0f172a',
      outerwear: 'none',
      outerwearColor: '#27272a',
      topType: 'crop_top',
      topColor: '#f43f5e',
      topAccentColor: '#38bdf8',
      bottomType: 'spats_2in1',
      bottomColor: '#0f172a',
      shoeType: 'cyber_kicks',
      shoeColor: '#0f172a',
      shoeAccentColor: '#38bdf8',
      accessoryType: 'headphones',
      accessoryColor: '#f43f5e',
      hasGpsWatch: true,
    },
  },
  {
    id: 'zen-easy-day',
    name: 'Zen Easy Day',
    tagline: 'Eyes closed, flowing hair, conversational pace',
    config: {
      ...basePreset,
      skinTone: '#d97706',
      skinToneId: 'tan',
      eyeStyle: 'zen',
      hairStyle: 'flowing',
      hairColor: '#0f172a',
      facialHair: 'none',
      facialHairColor: '#0f172a',
      eyewear: 'none',
      eyewearColor: '#0f172a',
      outerwear: 'none',
      outerwearColor: '#27272a',
      topType: 'retro_tank',
      topColor: '#f8fafc',
      topAccentColor: '#f59e0b',
      bottomType: 'retro_shorties',
      bottomColor: '#f59e0b',
      shoeType: 'daily_trainer',
      shoeColor: '#f8fafc',
      shoeAccentColor: '#f59e0b',
      accessoryType: 'visor',
      accessoryColor: '#f8fafc',
      hasGpsWatch: false,
    },
  },
  {
    id: 'ultra-veteran',
    name: 'Ultra Veteran',
    tagline: 'Aviators, full beard and a vest that has seen things',
    config: {
      ...basePreset,
      skinTone: '#92400e',
      skinToneId: 'umber',
      eyeStyle: 'focused',
      hairStyle: 'headband_curls',
      hairColor: '#cbd5e1',
      facialHair: 'beard',
      facialHairColor: '#cbd5e1',
      eyewear: 'retro_aviators',
      eyewearColor: '#eab308',
      outerwear: 'hydration_vest',
      outerwearColor: '#0f766e',
      topType: 'tech_tee',
      topColor: '#78350f',
      topAccentColor: '#f59e0b',
      bottomType: 'spats_2in1',
      bottomColor: '#27272a',
      shoeType: 'trail_shoes',
      shoeColor: '#f59e0b',
      shoeAccentColor: '#18181b',
      accessoryType: 'headband',
      accessoryColor: '#f8fafc',
      hasGpsWatch: true,
    },
  },
  {
    id: 'club-legend',
    name: 'Club Legend',
    tagline: 'Finisher jersey, gold spikes, nothing left to prove',
    config: {
      ...basePreset,
      skinTone: '#fb923c',
      skinToneId: 'caramel',
      eyeStyle: 'determined',
      hairStyle: 'spiky',
      hairColor: '#eab308',
      facialHair: 'mustache',
      facialHairColor: '#eab308',
      eyewear: 'sunglasses',
      eyewearColor: '#eab308',
      outerwear: 'none',
      outerwearColor: '#27272a',
      topType: 'finisher_jersey',
      topColor: '#0f172a',
      topAccentColor: '#eab308',
      bottomType: 'split_shorts',
      bottomColor: '#eab308',
      shoeType: 'gold_spikes',
      shoeColor: '#eab308',
      shoeAccentColor: '#78350f',
      accessoryType: 'halo_crown',
      accessoryColor: '#eab308',
      hasGpsWatch: true,
    },
  },
];

/* --------------------------------------------------------------- helpers */

/** True when a catalogue entry is available at the runner's lifetime distance. */
export function isOptionUnlocked(option: { unlockKm?: number }, totalDistanceKm: number): boolean {
  return option.unlockKm === undefined || totalDistanceKm >= option.unlockKm;
}

export function optionsUnlockedAt<T extends string>(
  options: AvatarOption<T>[],
  totalDistanceKm: number,
): AvatarOption<T>[] {
  return options.filter((o) => isOptionUnlocked(o, totalDistanceKm));
}
