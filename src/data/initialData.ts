import { ChibiAvatarConfig, RaceMedal, RunActivity, MilestoneReward, TrophyRoomDecorItem, TrophyRoomTheme } from '../types';
import { generateProceduralPixelMedal, SAMPLE_RACE_MEDALS } from '../utils/pixelEngine';

export const DEFAULT_AVATAR_CONFIG: ChibiAvatarConfig = {
  skinTone: '#fcd34d', // Warm peach skin
  skinToneId: 'peach',
  faceShape: 'chibi_round',
  eyeStyle: 'determined',
  eyeColor: '#0f172a',
  hairStyle: 'crop',
  hairColor: '#582f0e', // Chestnut brown
  facialHair: 'beard', // Full trimmed beard/goatee
  facialHairColor: '#6e4a3b',
  eyewear: 'glasses', // Black square pixel frames with glint
  eyewearColor: '#0f172a',
  outerwear: 'hydration_vest', // Dark running hydration pack with chest strap & flask tabs
  outerwearColor: '#27272a',
  topType: 'tech_tee',
  topColor: '#8233b8', // Royal purple shirt
  topAccentColor: '#6b21a8',
  bottomType: 'split_shorts',
  bottomColor: '#8233b8', // Royal purple shorts
  shoeType: 'trail_shoes',
  shoeColor: '#78350f', // Brown trail running boots/shoes
  shoeAccentColor: '#18181b', // Dark tread lugged outsole
  accessoryType: 'cap', // Purple baseball cap
  accessoryColor: '#8233b8',
  hasGpsWatch: true,
  gpsWatchColor: '#22c55e', // Glowing smartwatch LED
  hasFinisherBib: false,
  bibNumber: '4028',
  activeMedalId: 'sample-boston',
};

// Aliased export
export const DEFAULT_AVATAR = DEFAULT_AVATAR_CONFIG;

// Generate pixel sprite data URLs for sample race medals
export const INITIAL_MEDALS: RaceMedal[] = SAMPLE_RACE_MEDALS.map((sample, idx) => {
  const pixelSpriteUrl = generateProceduralPixelMedal({
    metalFinish: sample.metalFinish,
    medalShape: sample.medalShape,
    ribbonColors: sample.ribbonColors,
    distanceType: sample.distanceType,
    customIcon: sample.customIcon,
  });

  return {
    ...sample,
    pixelSpriteUrl,
    roomSlotIndex: idx,
  };
});

export const INITIAL_ACTIVITIES: RunActivity[] = [
  {
    id: 'run-1',
    title: 'Boston Historic Marathon',
    date: '2025-04-21',
    distanceKm: 42.195,
    durationSeconds: 12420,
    paceMinKm: '4:54 /km',
    heartRateAvg: 164,
    cadenceAvg: 182,
    caloriesBurned: 2890,
    elevationGainM: 380,
    medalId: 'sample-boston',
    type: 'race',
    feeling: 'awesome',
    notes: 'Historic race down Boylston Street to the finish banner!',
  },
  {
    id: 'run-2',
    title: 'Tokyo Sakura Half Marathon',
    date: '2025-03-02',
    distanceKm: 21.0975,
    durationSeconds: 5880,
    paceMinKm: '4:38 /km',
    heartRateAvg: 168,
    cadenceAvg: 186,
    caloriesBurned: 1420,
    elevationGainM: 95,
    medalId: 'sample-tokyo',
    type: 'race',
    feeling: 'strong',
    notes: 'Ran past cherry blossoms under clear blue skies.',
  },
  {
    id: 'run-3',
    title: 'Alpine Peak 50K Skyrun',
    date: '2025-08-15',
    distanceKm: 50.0,
    durationSeconds: 20520,
    paceMinKm: '6:50 /km',
    heartRateAvg: 152,
    cadenceAvg: 172,
    caloriesBurned: 3950,
    elevationGainM: 2450,
    medalId: 'sample-utmb',
    type: 'trail',
    feeling: 'tired',
    notes: 'Grueling mountain climb with steep technical descents.',
  },
  {
    id: 'run-4',
    title: 'Midnight City Lights 10K',
    date: '2025-06-28',
    distanceKm: 10.0,
    durationSeconds: 2580,
    paceMinKm: '4:18 /km',
    heartRateAvg: 172,
    cadenceAvg: 190,
    caloriesBurned: 740,
    elevationGainM: 40,
    medalId: 'sample-city-10k',
    type: 'race',
    feeling: 'awesome',
    notes: 'Speedy flat course through city skyline.',
  },
  {
    id: 'run-5',
    title: 'Morning Aerobic Base Builder',
    date: '2025-08-25',
    distanceKm: 12.5,
    durationSeconds: 3750,
    paceMinKm: '5:00 /km',
    heartRateAvg: 144,
    cadenceAvg: 178,
    caloriesBurned: 820,
    elevationGainM: 85,
    type: 'easy',
    feeling: 'steady',
    notes: 'Smooth, conversational recovery pace.',
  },
  {
    id: 'run-6',
    title: 'Track Interval Session (8x800m)',
    date: '2025-08-27',
    distanceKm: 9.2,
    durationSeconds: 2340,
    paceMinKm: '4:14 /km',
    heartRateAvg: 169,
    cadenceAvg: 192,
    caloriesBurned: 680,
    elevationGainM: 10,
    type: 'intervals',
    feeling: 'strong',
    notes: '800m repeats at 3:15 per rep with 90s recovery jog.',
  },
];

export const INITIAL_RUNS = INITIAL_ACTIVITIES;

export const MILESTONE_REWARDS: MilestoneReward[] = [
  {
    id: 'reward-1',
    title: 'Neon Aero Sunglasses',
    category: 'accessory',
    targetKm: 25,
    targetDescription: 'Log your first 25 km',
    iconName: 'Glasses',
    isUnlocked: true,
  },
  {
    id: 'reward-2',
    title: 'Championship Finisher Singlet',
    category: 'top',
    targetKm: 50,
    targetDescription: 'Hit 50 km total distance',
    iconName: 'Shirt',
    isUnlocked: true,
  },
  {
    id: 'reward-3',
    title: 'Trail Master Visor',
    category: 'accessory',
    targetKm: 100,
    targetDescription: 'Hit 100 km milestone',
    iconName: 'Crown',
    isUnlocked: true,
  },
  {
    id: 'reward-4',
    title: 'Golden Racing Spikes (500K Club)',
    category: 'shoe',
    targetKm: 500,
    targetDescription: 'Unlock at 500 km lifetime mileage',
    iconName: 'Zap',
    isUnlocked: false,
  },
  {
    id: 'reward-5',
    title: 'Legendary Halo Crown (1000K)',
    category: 'accessory',
    targetKm: 1000,
    targetDescription: 'Conquer 1,000 km of endurance',
    iconName: 'Sparkles',
    isUnlocked: false,
  },
];

export const TROPHY_ROOM_THEMES: TrophyRoomTheme[] = [
  {
    id: 'timber_pegboard',
    name: 'Timber Pegboard Loft',
    wallBgClass: 'bg-[#181512]',
    pegboardClass: 'bg-pegboard',
    shelfTexture: 'border-amber-900/60 bg-amber-950/40',
    lightingEffect: 'from-amber-500/10 via-transparent to-transparent',
    accentColor: '#f59e0b',
  },
  {
    id: 'carbon_gym',
    name: 'Stealth Carbon Clubhouse',
    wallBgClass: 'bg-[#0f1115]',
    pegboardClass: 'bg-pegboard-dark',
    shelfTexture: 'border-cyan-900/40 bg-zinc-900/80',
    lightingEffect: 'from-cyan-500/10 via-transparent to-transparent',
    accentColor: '#06b6d4',
  },
  {
    id: 'retro_arcade',
    name: '16-Bit Pixel Arena',
    wallBgClass: 'bg-[#120826]',
    pegboardClass: 'bg-[#1a0c36]',
    shelfTexture: 'border-fuchsia-900/50 bg-purple-950/50',
    lightingEffect: 'from-fuchsia-500/15 via-transparent to-transparent',
    accentColor: '#d946ef',
  },
];

export const ROOM_THEMES = TROPHY_ROOM_THEMES;

export const INITIAL_DECOR_ITEMS: TrophyRoomDecorItem[] = [
  {
    id: 'decor-trophy-cup',
    type: 'trophy_cup',
    title: '1st Place Age Group Trophy',
    x: 15,
    y: 75,
    unlockedAtKm: 50,
    isUnlocked: true,
    customText: 'Top 5 Finisher',
  },
  {
    id: 'decor-bib-corkboard',
    type: 'bib',
    title: 'Finisher Bib Wall',
    x: 82,
    y: 30,
    unlockedAtKm: 20,
    isUnlocked: true,
    customText: '#4028',
  },
  {
    id: 'decor-plant',
    type: 'plant',
    title: 'Training Plant (Grows with km!)',
    x: 88,
    y: 78,
    unlockedAtKm: 10,
    isUnlocked: true,
  },
  {
    id: 'decor-hydration',
    type: 'hydration',
    title: 'Hydration & Fuel Station',
    x: 6,
    y: 80,
    unlockedAtKm: 75,
    isUnlocked: true,
  },
];
