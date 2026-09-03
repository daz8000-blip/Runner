export interface ChibiAvatarConfig {
  skinTone: string; // Hex color code
  skinToneId: string;
  faceShape: 'chibi_round' | 'chibi_oval' | 'chibi_cute';
  eyeStyle: 'happy' | 'determined' | 'focused' | 'wink' | 'cool_shades' | 'sparkle' | 'zen';
  eyeColor: string;
  hairStyle: 'spiky' | 'crop' | 'ponytail' | 'bob' | 'afro' | 'curly_bun' | 'flowing' | 'crew_cut' | 'headband_curls' | 'bald' | 'fade';
  hairColor: string;
  facialHair?: 'none' | 'stubble' | 'short_beard' | 'beard' | 'mustache';
  facialHairColor?: string;
  eyewear?: 'none' | 'glasses' | 'sunglasses' | 'retro_aviators' | 'visor';
  eyewearColor?: string;
  outerwear?: 'none' | 'hydration_vest' | 'windbreaker';
  outerwearColor?: string;
  topType: 'singlet' | 'tech_tee' | 'windbreaker' | 'retro_tank' | 'finisher_jersey' | 'crop_top' | 'hoodie';
  topColor: string;
  topAccentColor: string;
  bottomType: 'split_shorts' | 'tights' | 'track_shorts' | 'spats_2in1' | 'retro_shorties';
  bottomColor: string;
  shoeType: 'carbon_racer' | 'daily_trainer' | 'trail_shoes' | 'gold_spikes' | 'cyber_kicks';
  shoeColor: string;
  shoeAccentColor: string;
  accessoryType: 'none' | 'sunglasses' | 'visor' | 'cap' | 'backward_cap' | 'beanie' | 'headband' | 'halo_crown' | 'headphones';
  accessoryColor: string;
  hasGpsWatch: boolean;
  gpsWatchColor: string;
  hasFinisherBib: boolean;
  bibNumber: string;
  activeMedalId: string | null; // ID of race medal hanging on neck
}

export type RaceDistanceType = '5K' | '10K' | 'Half' | 'Marathon' | 'Ultra' | 'Casual';

export interface RaceSplit {
  km: number;
  splitTime: string;
  pace: string;
  heartRate?: number;
}

export interface RaceMedal {
  id: string;
  raceName: string;
  raceDate: string;
  distanceKm: number;
  distanceType: RaceDistanceType;
  finishTimeSeconds: number; // e.g. 13620 for 3h 47m 00s
  paceMinKm: string; // e.g. "5:23 /km"
  elevationGainM?: number;
  originalPhotoUrl?: string; // High-res medal photo or sample photo
  pixelSpriteUrl: string; // Converted 32-bit/64-bit pixel art sprite
  ribbonColors: string[]; // e.g. ['#ef4444', '#3b82f6', '#ffffff']
  medalShape: 'round' | 'star' | 'shield' | 'hex' | 'heart' | 'octa' | 'custom';
  metalFinish: 'gold' | 'silver' | 'bronze' | 'rose_gold' | 'neon_obsidian' | 'platinum';
  customIcon: 'runner' | 'flame' | 'mountain' | 'city' | 'star' | 'trophy' | 'wings' | 'sakura' | 'heart';
  notes?: string;
  location?: string;
  splits?: RaceSplit[];
  weather?: string;
  shoeUsed?: string;
  caloriesBurned?: number;
  roomSlotIndex: number; // 0-15 position on trophy pegboard
  aiReview?: string; // AI Coach analysis & praise
  levelUnlockedReward?: string;
}

export interface RunActivity {
  id: string;
  title: string;
  date: string;
  distanceKm: number;
  durationSeconds: number;
  paceMinKm: string;
  type?: 'easy' | 'tempo' | 'intervals' | 'long_run' | 'trail' | 'race';
  heartRateAvg?: number;
  cadenceAvg?: number;
  caloriesBurned?: number;
  elevationGainM?: number;
  medalId?: string;
  feeling?: 'awesome' | 'strong' | 'steady' | 'tired' | 'dead' | 'great';
  notes?: string;
  splits?: RaceSplit[];
  hrZones?: {
    z1Percent: number; // Active recovery (<68% HRmax)
    z2Percent: number; // Aerobic base (69-78% HRmax)
    z3Percent: number; // Tempo (79-87% HRmax)
    z4Percent: number; // Threshold (88-93% HRmax)
    z5Percent: number; // Anaerobic / VO2 Max (>94% HRmax)
  };
  sourceFile?: string;
}

export interface TargetRaceGoal {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  distanceKm: number;
  distanceType: RaceDistanceType;
  targetTimeString: string; // e.g. "03:45:00"
  targetPace: string;
  notes?: string;
  checklist: { id: string; label: string; done: boolean }[];
}

export interface TrophyWallConfig {
  layoutMode: 'grid' | 'shelves';
  sortBy: 'date_desc' | 'date_asc' | 'distance_desc' | 'pace_asc' | 'custom';
  wallMaterial: 'classic_wood' | 'black_carbon' | 'retro_brick' | 'cork_studio';
  showPinnedBibs: boolean;
}

export interface TrophyRoomTheme {
  id: string;
  name: string;
  wallBgClass: string;
  pegboardClass: string;
  shelfTexture: string;
  lightingEffect: string;
  accentColor: string;
}

export interface TrophyRoomDecorItem {
  id: string;
  type: 'trophy_cup' | 'bib' | 'plant' | 'hydration' | 'podium' | 'banner' | 'foam_roller';
  title: string;
  x: number;
  y: number;
  unlockedAtKm: number;
  isUnlocked: boolean;
  customText?: string;
}

export interface MilestoneReward {
  id: string;
  title: string;
  category: 'shoe' | 'accessory' | 'top' | 'room_theme' | 'medal_skin';
  targetKm: number;
  targetDescription: string;
  iconName: string;
  isUnlocked: boolean;
}

export interface RacePrediction {
  distance: string;
  predictedTime: string;
  targetPace: string;
  confidence: 'High' | 'Medium' | 'Estimated';
  strategyTip: string;
}

export interface TrainingWorkoutRecommendation {
  day: string;
  type: 'Recovery' | 'Intervals' | 'Tempo' | 'Long Run' | 'Cross-Training';
  distanceKm: number;
  targetPace: string;
  description: string;
  focus: string;
}

export interface PerformanceInsight {
  category: 'pace' | 'volume' | 'heart_rate' | 'cadence' | 'recovery';
  title: string;
  description: string;
  status: 'positive' | 'warning' | 'tip';
}

export interface PerformanceAnalysisResult {
  overallScore: number; // 0-100
  fitnessCategory: string;
  runnerProfileSummary: string;
  strengths: string[];
  areasForImprovement: string[];
  insights: PerformanceInsight[];
  racePredictions: RacePrediction[];
  weeklyPlan: TrainingWorkoutRecommendation[];
  recoveryAdvice: string;
  coachMotto: string;
}

export interface CoachChatMessage {
  id: string;
  sender: 'user' | 'coach';
  text: string;
  timestamp: string;
}

