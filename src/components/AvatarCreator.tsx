import React, { useState } from 'react';
import { ChibiAvatarConfig, RaceMedal, MilestoneReward } from '../types';
import { ChibiAvatar } from './ChibiAvatar';
import { sound } from '../utils/audio';
import {
  Sparkles,
  Shuffle,
  RotateCcw,
  Check,
  Award,
  Crown,
  Lock,
  Play,
  Activity,
  Smile,
  Zap,
  Eye,
  Glasses,
  Shield,
  Layers,
} from 'lucide-react';

interface AvatarCreatorProps {
  avatar: ChibiAvatarConfig;
  onUpdateAvatar: (newConfig: ChibiAvatarConfig) => void;
  medals: RaceMedal[];
  milestones: MilestoneReward[];
  totalDistanceKm: number;
}

const SKIN_TONES = [
  { id: 'peach', label: 'Warm Peach', hex: '#fcd34d' },
  { id: 'fair', label: 'Alabaster', hex: '#fed7aa' },
  { id: 'caramel', label: 'Caramel', hex: '#fb923c' },
  { id: 'tan', label: 'Sun-kissed', hex: '#d97706' },
  { id: 'bronze', label: 'Bronze', hex: '#b45309' },
  { id: 'deep', label: 'Deep Espresso', hex: '#78350f' },
  { id: 'cyber', label: 'Retro Cyan', hex: '#38bdf8' },
];

const HAIR_COLORS = [
  { label: 'Chestnut Brown', hex: '#582f0e' },
  { label: 'Jet Black', hex: '#0f172a' },
  { label: 'Slate Dark', hex: '#334155' },
  { label: 'Warm Auburn', hex: '#b45309' },
  { label: 'Golden Blonde', hex: '#fbbf24' },
  { label: 'Silver Mist', hex: '#cbd5e1' },
  { label: 'Royal Violet', hex: '#8233b8' },
  { label: 'Electric Blue', hex: '#06b6d4' },
  { label: 'Lime Sprinter', hex: '#84cc16' },
];

const APPAREL_COLORS = [
  { label: 'Royal Purple', hex: '#8233b8' },
  { label: 'Dark Charcoal', hex: '#27272a' },
  { label: 'Sky Blue', hex: '#0284c7' },
  { label: 'Electric Neon', hex: '#10b981' },
  { label: 'Hyper Pink', hex: '#f43f5e' },
  { label: 'Solar Amber', hex: '#f59e0b' },
  { label: 'Obsidian Night', hex: '#0f172a' },
  { label: 'Trail Brown', hex: '#78350f' },
  { label: 'Crimson Speed', hex: '#dc2626' },
  { label: 'Pure White', hex: '#f8fafc' },
  { label: 'Gold Champion', hex: '#eab308' },
];

export const AvatarCreator: React.FC<AvatarCreatorProps> = ({
  avatar,
  onUpdateAvatar,
  medals,
  milestones,
  totalDistanceKm,
}) => {
  const [activeTab, setActiveTab] = useState<
    'body' | 'hair' | 'eyewear' | 'top' | 'bottom' | 'shoes' | 'accessories' | 'medals' | 'unlocks'
  >('body');
  const [previewAnim, setPreviewAnim] = useState<'idle' | 'running' | 'stretching' | 'celebrating'>('idle');
  const [savedToast, setSavedToast] = useState(false);

  const activeMedal = medals.find((m) => m.id === avatar.activeMedalId) || null;

  const update = (partial: Partial<ChibiAvatarConfig>) => {
    sound.playBleep(640);
    onUpdateAvatar({ ...avatar, ...partial });
  };

  const handleRandomize = () => {
    sound.playBleep(880);
    const randomSkin = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const randomHairCol = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
    const randomTopCol = APPAREL_COLORS[Math.floor(Math.random() * APPAREL_COLORS.length)];
    const randomBottomCol = APPAREL_COLORS[Math.floor(Math.random() * APPAREL_COLORS.length)];
    const randomShoeCol = APPAREL_COLORS[Math.floor(Math.random() * APPAREL_COLORS.length)];
    const randomCapCol = APPAREL_COLORS[Math.floor(Math.random() * APPAREL_COLORS.length)];
    const hairStyles: ChibiAvatarConfig['hairStyle'][] = ['crop', 'spiky', 'ponytail', 'bob', 'afro', 'crew_cut'];
    const eyeStyles: ChibiAvatarConfig['eyeStyle'][] = ['determined', 'happy', 'focused', 'wink', 'sparkle'];
    const beards: ChibiAvatarConfig['facialHair'][] = ['beard', 'short_beard', 'mustache', 'stubble', 'none'];
    const accessories: ChibiAvatarConfig['accessoryType'][] = ['cap', 'sunglasses', 'visor', 'headband', 'none'];
    const glasses: ChibiAvatarConfig['eyewear'][] = ['glasses', 'sunglasses', 'none'];

    onUpdateAvatar({
      ...avatar,
      skinTone: randomSkin.hex,
      skinToneId: randomSkin.id,
      hairColor: randomHairCol.hex,
      hairStyle: hairStyles[Math.floor(Math.random() * hairStyles.length)],
      eyeStyle: eyeStyles[Math.floor(Math.random() * eyeStyles.length)],
      facialHair: beards[Math.floor(Math.random() * beards.length)],
      facialHairColor: randomHairCol.hex,
      eyewear: glasses[Math.floor(Math.random() * glasses.length)],
      topColor: randomTopCol.hex,
      bottomColor: randomBottomCol.hex,
      shoeColor: randomShoeCol.hex,
      accessoryType: accessories[Math.floor(Math.random() * accessories.length)],
      accessoryColor: randomCapCol.hex,
    });
  };

  const handleSave = () => {
    sound.playFanfare();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 md:p-6 items-start">
      {/* LEFT COLUMN: LIVE PIXEL RUNNER PREVIEW STAGE */}
      <div className="lg:col-span-5 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 flex flex-col items-center justify-between shadow-xl backdrop-blur relative overflow-hidden">
        {/* Stage background grid */}
        <div className="absolute inset-0 bg-pegboard-dark opacity-30 pointer-events-none" />

        {/* Top Header Badge */}
        <div className="w-full flex items-center justify-between z-10 mb-4">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[11px] text-amber-400 tracking-wider">PIXEL RUNNER</span>
            <span className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-mono-runner">
              LVL {Math.max(1, Math.floor(totalDistanceKm / 25) + 1)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-amber-400 bg-neutral-950/80 hover:bg-neutral-800 border border-neutral-700/80 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
            title="Randomize Runner Outfit"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Randomize</span>
          </button>
        </div>

        {/* Live Sprite Canvas */}
        <div className="relative my-4 flex items-center justify-center p-8 bg-neutral-950/70 border border-neutral-800/80 rounded-2xl w-full aspect-square max-w-[280px] shadow-inner">
          <div className="absolute inset-0 bg-scanlines opacity-10 pointer-events-none" />

          {/* Active Medal Glow Aura if equipped */}
          {activeMedal && (
            <div className="absolute w-32 h-32 rounded-full bg-amber-500/15 blur-xl animate-pulse pointer-events-none" />
          )}

          <ChibiAvatar
            config={avatar}
            size={220}
            animationState={previewAnim}
            activeMedal={activeMedal}
            className="z-10"
          />

          {/* Active Equipped Medal Pill Badge */}
          {activeMedal && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-neutral-900/90 border border-amber-500/40 rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 z-20 shadow-md backdrop-blur">
              <div className="flex items-center gap-2 truncate">
                <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span className="text-[11px] font-bold text-amber-200 truncate">{activeMedal.raceName}</span>
              </div>
              <span className="text-[10px] font-mono-runner text-neutral-400 flex-shrink-0">
                {activeMedal.distanceKm} km
              </span>
            </div>
          )}
        </div>

        {/* Animation Control Bar */}
        <div className="w-full z-10 space-y-3">
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            <span>Sprite Animation Pose</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 bg-neutral-950/70 p-1.5 border border-neutral-800 rounded-xl">
            {[
              { id: 'idle', label: 'Idle Stride' },
              { id: 'running', label: 'Sprint' },
              { id: 'stretching', label: 'Stretch' },
              { id: 'celebrating', label: 'Victory' },
            ].map((anim) => (
              <button
                key={anim.id}
                type="button"
                onClick={() => { sound.playBleep(520); setPreviewAnim(anim.id as typeof previewAnim); }}
                className={`py-1.5 px-2 text-[11px] font-medium rounded-lg transition-all cursor-pointer text-center ${
                  previewAnim === anim.id
                    ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                }`}
              >
                {anim.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full mt-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer active:scale-[0.98]"
          >
            {savedToast ? (
              <>
                <Check className="w-4 h-4 text-neutral-950 stroke-[3]" />
                <span>Avatar Saved!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-neutral-950" />
                <span>Save Pixel Runner</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: GEAR & CUSTOMIZATION PALETTES */}
      <div className="lg:col-span-7 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 shadow-xl backdrop-blur flex flex-col">
        {/* CATEGORY TABS */}
        <div className="flex flex-wrap gap-1.5 border-b border-neutral-800 pb-3 mb-6">
          {[
            { id: 'body', label: 'Face & Skin', icon: Smile },
            { id: 'hair', label: 'Hair & Beard', icon: Sparkles },
            { id: 'eyewear', label: 'Glasses & Eyes', icon: Glasses },
            { id: 'top', label: 'Shirt & Vest', icon: Activity },
            { id: 'bottom', label: 'Shorts & Tights', icon: Zap },
            { id: 'shoes', label: 'Trail / Racer Shoes', icon: Zap },
            { id: 'accessories', label: 'Cap & Watch', icon: Crown },
            { id: 'medals', label: 'Equip Medal', icon: Award },
            { id: 'unlocks', label: 'Milestones', icon: Lock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { sound.playBleep(560); setActiveTab(tab.id as typeof activeTab); }}
                className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                    : 'bg-neutral-950/60 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 border border-neutral-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: BODY & FACE */}
        {activeTab === 'body' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Skin Tone Palette
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => update({ skinTone: tone.hex, skinToneId: tone.id })}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.skinTone === tone.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full border border-black/30 shadow-inner" style={{ backgroundColor: tone.hex }} />
                    <span className="text-[10px] text-neutral-300 truncate">{tone.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Eye Expression
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'determined', label: 'Determined Racer' },
                  { id: 'happy', label: 'Joyful Finisher' },
                  { id: 'wink', label: 'Playful Wink' },
                  { id: 'sparkle', label: 'Sparkle Glint' },
                ].map((eye) => (
                  <button
                    key={eye.id}
                    type="button"
                    onClick={() => update({ eyeStyle: eye.id as ChibiAvatarConfig['eyeStyle'] })}
                    className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                      avatar.eyeStyle === eye.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {eye.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HAIR & BEARD */}
        {activeTab === 'hair' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Hairstyle
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'crop', label: 'Classic Runner Crop' },
                  { id: 'spiky', label: 'Speed Spikes' },
                  { id: 'ponytail', label: 'Running Ponytail' },
                  { id: 'bob', label: 'Classic Bob' },
                  { id: 'afro', label: 'Chibi Afro' },
                  { id: 'crew_cut', label: 'Aero Crew Cut' },
                ].map((hair) => (
                  <button
                    key={hair.id}
                    type="button"
                    onClick={() => update({ hairStyle: hair.id as ChibiAvatarConfig['hairStyle'] })}
                    className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                      avatar.hairStyle === hair.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {hair.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Hair Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {HAIR_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => update({ hairColor: col.hex })}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.hairColor === col.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border border-black/30 flex-shrink-0" style={{ backgroundColor: col.hex }} />
                    <span className="text-[11px] text-neutral-300 truncate">{col.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Facial Hair & Beard Style
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'beard', label: 'Full Trimmed Beard & Mustache' },
                  { id: 'short_beard', label: 'Goatee & Chin Beard' },
                  { id: 'mustache', label: 'Retro Runner Mustache' },
                  { id: 'stubble', label: '5 o’clock Stubble' },
                  { id: 'none', label: 'Clean Shaven' },
                ].map((beard) => (
                  <button
                    key={beard.id}
                    type="button"
                    onClick={() => update({ facialHair: beard.id as ChibiAvatarConfig['facialHair'] })}
                    className={`py-3 px-2.5 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                      (avatar.facialHair || 'beard') === beard.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {beard.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EYEWEAR & GLASSES */}
        {activeTab === 'eyewear' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Glasses & Eyewear Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'glasses', label: 'Black Pixel Spectacles (With Glint)', desc: 'Thick square frames with reflection shine' },
                  { id: 'sunglasses', label: 'Speed Sunglasses', desc: 'Aerodynamic solar runner shades' },
                  { id: 'none', label: 'No Eyewear', desc: 'Natural runner view' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update({ eyewear: item.id as ChibiAvatarConfig['eyewear'] })}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      (avatar.eyewear || 'glasses') === item.id
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-neutral-200">{item.label}</div>
                    <div className="text-[10px] text-neutral-400 mt-1">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SHIRT & VEST */}
        {activeTab === 'top' && (
          <div className="space-y-6">
            {/* Hydration Vest Toggle */}
            <div className="p-4 bg-neutral-950/60 border border-neutral-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-neutral-200">Trail Running Hydration Vest</div>
                  <div className="text-[11px] text-neutral-400">Dark pack with dual chest flasks & brown pull tabs</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      outerwear: avatar.outerwear === 'none' ? 'hydration_vest' : 'none',
                    })
                  }
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    avatar.outerwear !== 'none' ? 'bg-amber-500 justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <div className="bg-neutral-950 w-4 h-4 rounded-full shadow-md" />
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Base Shirt Style
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'tech_tee', label: 'Technical Runner Tee' },
                  { id: 'singlet', label: 'Racing Singlet' },
                  { id: 'retro_tank', label: '80s Striped Tank' },
                  { id: 'finisher_jersey', label: 'Finisher Jersey' },
                ].map((top) => (
                  <button
                    key={top.id}
                    type="button"
                    onClick={() => update({ topType: top.id as ChibiAvatarConfig['topType'] })}
                    className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                      avatar.topType === top.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {top.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Shirt Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {APPAREL_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => update({ topColor: col.hex })}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.topColor === col.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border border-black/30 flex-shrink-0" style={{ backgroundColor: col.hex }} />
                    <span className="text-[11px] text-neutral-300 truncate">{col.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Finisher Race Bib Settings */}
            <div className="p-4 bg-neutral-950/60 border border-neutral-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-neutral-200">Finisher Race Bib</div>
                  <div className="text-[11px] text-neutral-400">Pin a personalized bib number to chest</div>
                </div>
                <button
                  type="button"
                  onClick={() => update({ hasFinisherBib: !avatar.hasFinisherBib })}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    avatar.hasFinisherBib ? 'bg-amber-500 justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <div className="bg-neutral-950 w-4 h-4 rounded-full shadow-md" />
                </button>
              </div>

              {avatar.hasFinisherBib && (
                <div className="flex items-center gap-3 pt-2">
                  <label className="text-xs text-neutral-300 font-mono-runner">Bib Number:</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={avatar.bibNumber || ''}
                    onChange={(e) => update({ bibNumber: e.target.value })}
                    className="bg-neutral-900 border border-neutral-700 text-amber-400 font-mono-runner px-3 py-1 rounded-lg text-sm w-28 text-center focus:outline-none focus:border-amber-500"
                    placeholder="4028"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: SHORTS & BOTTOMS */}
        {activeTab === 'bottom' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Bottoms Style
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'split_shorts', label: 'Racing Split Shorts' },
                  { id: 'tights', label: 'Full Compression Tights' },
                ].map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => update({ bottomType: bot.id as ChibiAvatarConfig['bottomType'] })}
                    className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                      avatar.bottomType === bot.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {bot.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Shorts Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {APPAREL_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => update({ bottomColor: col.hex })}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.bottomColor === col.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border border-black/30 flex-shrink-0" style={{ backgroundColor: col.hex }} />
                    <span className="text-[11px] text-neutral-300 truncate">{col.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: RUNNING SHOES */}
        {activeTab === 'shoes' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Shoe Category & Foam
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'trail_shoes', label: 'Trail Mountain Boots / Lugged Shoes', unlocked: true },
                  { id: 'carbon_racer', label: 'Carbon Super-Racer', unlocked: true },
                  { id: 'daily_trainer', label: 'Max-Cushion Trainer', unlocked: true },
                  { id: 'gold_spikes', label: 'Golden 500K Spikes', unlocked: totalDistanceKm >= 500 },
                ].map((shoe) => (
                  <button
                    key={shoe.id}
                    type="button"
                    disabled={!shoe.unlocked}
                    onClick={() => update({ shoeType: shoe.id as ChibiAvatarConfig['shoeType'] })}
                    className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all relative ${
                      !shoe.unlocked
                        ? 'opacity-40 border-neutral-800 bg-neutral-950/30 cursor-not-allowed'
                        : avatar.shoeType === shoe.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30 cursor-pointer'
                        : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700 cursor-pointer'
                    }`}
                  >
                    {!shoe.unlocked && (
                      <Lock className="w-3 h-3 text-amber-400 absolute top-2 right-2" />
                    )}
                    {shoe.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Shoe Upper Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {APPAREL_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => update({ shoeColor: col.hex })}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.shoeColor === col.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border border-black/30 flex-shrink-0" style={{ backgroundColor: col.hex }} />
                    <span className="text-[11px] text-neutral-300 truncate">{col.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ACCESSORIES & CAP */}
        {activeTab === 'accessories' && (
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Headgear & Cap Style
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'cap', label: 'Baseball Runner Cap' },
                  { id: 'visor', label: 'Aero Sun Visor' },
                  { id: 'headband', label: 'Terrycloth Headband' },
                  { id: 'sunglasses', label: 'Speed Sunglasses' },
                  { id: 'halo_crown', label: 'Legendary Halo (1000K)', unlocked: totalDistanceKm >= 1000 },
                  { id: 'none', label: 'No Headgear' },
                ].map((acc) => {
                  const isLocked = acc.unlocked === false;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => update({ accessoryType: acc.id as ChibiAvatarConfig['accessoryType'] })}
                      className={`py-3 px-3 rounded-xl border text-xs font-medium text-center transition-all relative ${
                        isLocked
                          ? 'opacity-40 border-neutral-800 bg-neutral-950/30 cursor-not-allowed'
                          : avatar.accessoryType === acc.id
                          ? 'border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/30 cursor-pointer'
                          : 'border-neutral-800 bg-neutral-950/50 text-neutral-300 hover:border-neutral-700 cursor-pointer'
                      }`}
                    >
                      {isLocked && <Lock className="w-3 h-3 text-amber-400 absolute top-2 right-2" />}
                      {acc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-3">
                Cap & Headgear Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {APPAREL_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => update({ accessoryColor: col.hex })}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                      avatar.accessoryColor === col.hex
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border border-black/30 flex-shrink-0" style={{ backgroundColor: col.hex }} />
                    <span className="text-[11px] text-neutral-300 truncate">{col.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* GPS Smartwatch Options */}
            <div className="p-4 bg-neutral-950/60 border border-neutral-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-neutral-200">GPS Smartwatch (Left Wrist)</div>
                  <div className="text-[11px] text-neutral-400">Illuminated green smartwatch metric display</div>
                </div>
                <button
                  type="button"
                  onClick={() => update({ hasGpsWatch: !avatar.hasGpsWatch })}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    avatar.hasGpsWatch ? 'bg-amber-500 justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <div className="bg-neutral-950 w-4 h-4 rounded-full shadow-md" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: EQUIP MEDAL */}
        {activeTab === 'medals' && (
          <div className="space-y-4">
            <div className="text-xs text-neutral-400">
              Select which real-race finisher medal your Pixel Runner actively wears around their neck!
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option to unequip */}
              <button
                type="button"
                onClick={() => { sound.playBleep(400); update({ activeMedalId: null }); }}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  avatar.activeMedalId === null
                    ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                    : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-neutral-800 flex items-center justify-center text-neutral-400">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-200">No Medal Equipped</div>
                  <div className="text-[10px] text-neutral-400">Casual training attire</div>
                </div>
              </button>

              {medals.map((medal) => {
                const isEquipped = avatar.activeMedalId === medal.id;
                return (
                  <button
                    key={medal.id}
                    type="button"
                    onClick={() => { sound.playFanfare(); update({ activeMedalId: medal.id }); }}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      isEquipped
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
                    }`}
                  >
                    <img
                      src={medal.pixelSpriteUrl}
                      alt={medal.raceName}
                      className="w-10 h-10 pixelated object-contain flex-shrink-0"
                    />
                    <div className="truncate flex-1">
                      <div className="text-xs font-bold text-neutral-200 truncate">{medal.raceName}</div>
                      <div className="text-[10px] text-amber-400 font-mono-runner">
                        {medal.distanceKm} km • {medal.officialTime}
                      </div>
                    </div>
                    {isEquipped && (
                      <div className="w-5 h-5 rounded-full bg-amber-500 text-neutral-950 flex items-center justify-center flex-shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 9: MILESTONES & COSMETIC UNLOCKS */}
        {activeTab === 'unlocks' && (
          <div className="space-y-4">
            <div className="text-xs text-neutral-400 mb-2">
              Log distance to unlock prestige runner cosmetics and accessories!
            </div>

            <div className="space-y-2.5">
              {milestones.map((m) => {
                const isUnlocked = totalDistanceKm >= m.targetKm;
                const progressPct = Math.min(100, Math.round((totalDistanceKm / m.targetKm) * 100));

                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                      isUnlocked
                        ? 'border-amber-500/40 bg-amber-500/5'
                        : 'border-neutral-800 bg-neutral-950/40 opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isUnlocked
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-neutral-800 text-neutral-500 border border-neutral-700'
                        }`}
                      >
                        {isUnlocked ? <Crown className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                      </div>

                      <div>
                        <div className="text-xs font-bold text-neutral-200 flex items-center gap-2">
                          <span>{m.title}</span>
                          <span className="text-[10px] font-mono-runner text-amber-400">({m.targetKm} KM)</span>
                        </div>
                        <div className="text-[11px] text-neutral-400">{m.rewardDescription}</div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      {isUnlocked ? (
                        <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                          UNLOCKED
                        </span>
                      ) : (
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] font-mono-runner text-neutral-400">
                            {totalDistanceKm} / {m.targetKm} km
                          </span>
                          <div className="w-20 bg-neutral-800 rounded-full h-1.5 mt-1 overflow-hidden">
                            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
