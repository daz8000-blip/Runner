import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ChibiAvatarConfig, RaceMedal, MilestoneReward } from '../types';
import { AvatarRenderer, ChibiAvatar, DEFAULT_RENDERER } from './ChibiAvatar';
import { Button, OptionTile, Panel, PanelHeader, ProgressBar, SectionLabel, SwatchButton, Toggle } from './ui';
import { sound } from '../utils/audio';
import {
  ACCESSORY_TYPES,
  APPAREL_COLORS,
  AVATAR_PRESETS,
  AvatarOption,
  BOTTOM_TYPES,
  EYEWEAR,
  EYEWEAR_COLORS,
  EYE_COLORS,
  EYE_STYLES,
  FACE_SHAPES,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTERWEAR,
  SHOE_TYPES,
  SKIN_TONES,
  Swatch,
  TOP_TYPES,
  WATCH_COLORS,
  isOptionUnlocked,
} from '../data/avatarOptions';
import {
  Award,
  Check,
  Clipboard,
  ClipboardCheck,
  Crown,
  Download,
  Eye,
  Footprints,
  Glasses,
  Lock,
  Redo2,
  Scissors,
  Shirt,
  Shuffle,
  Sparkles,
  Undo2,
  User,
  Wand2,
  Watch,
} from 'lucide-react';

interface AvatarCreatorProps {
  avatar: ChibiAvatarConfig;
  onUpdateAvatar: (newConfig: ChibiAvatarConfig) => void;
  medals: RaceMedal[];
  milestones: MilestoneReward[];
  totalDistanceKm: number;
}

type TabId = 'presets' | 'body' | 'hair' | 'eyewear' | 'top' | 'bottom' | 'shoes' | 'accessories' | 'medals' | 'unlocks';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'presets', label: 'Presets', icon: Wand2 },
  { id: 'body', label: 'Face & Skin', icon: User },
  { id: 'hair', label: 'Hair', icon: Scissors },
  { id: 'eyewear', label: 'Eyewear', icon: Glasses },
  { id: 'top', label: 'Top Half', icon: Shirt },
  { id: 'bottom', label: 'Bottoms', icon: Eye },
  { id: 'shoes', label: 'Shoes', icon: Footprints },
  { id: 'accessories', label: 'Accessories', icon: Watch },
  { id: 'medals', label: 'Equip Medal', icon: Award },
  { id: 'unlocks', label: 'Milestones', icon: Crown },
];

/** Categories the randomiser touches, so each can be pinned independently. */
type LockableCategory = 'skin' | 'hair' | 'face' | 'apparel' | 'shoes' | 'accessories';

const LOCK_LABELS: Record<LockableCategory, string> = {
  skin: 'Skin',
  face: 'Face',
  hair: 'Hair',
  apparel: 'Kit',
  shoes: 'Shoes',
  accessories: 'Extras',
};

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function formatFinishTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

function unlockHint(option: { unlockKm?: number }, totalDistanceKm: number): string {
  if (option.unlockKm === undefined) return '';
  return `Unlocks at ${option.unlockKm} km — ${Math.max(0, option.unlockKm - totalDistanceKm).toFixed(1)} km to go`;
}

export const AvatarCreator: React.FC<AvatarCreatorProps> = ({
  avatar,
  onUpdateAvatar,
  medals,
  milestones,
  totalDistanceKm,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('presets');
  const [previewAnim, setPreviewAnim] = useState<'idle' | 'running' | 'stretching' | 'celebrating'>('idle');
  const [locks, setLocks] = useState<Set<LockableCategory>>(new Set());
  const [savedToast, setSavedToast] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importError, setImportError] = useState('');
  const [renderer, setRenderer] = useState<AvatarRenderer>(DEFAULT_RENDERER);

  // Undo / redo. Only edits made in this component are tracked; a config that
  // arrives from elsewhere simply becomes the new present.
  const [past, setPast] = useState<ChibiAvatarConfig[]>([]);
  const [future, setFuture] = useState<ChibiAvatarConfig[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);

  const activeMedal = medals.find((m) => m.id === avatar.activeMedalId) || null;
  // Hats that sit over the crown hide whatever hairstyle is selected.
  const headgearCoversHair =
    avatar.accessoryType === 'cap' || avatar.accessoryType === 'backward_cap' || avatar.accessoryType === 'beanie';
  const level = Math.max(1, Math.floor(totalDistanceKm / 25) + 1);

  const commit = useCallback(
    (next: ChibiAvatarConfig) => {
      setPast((prev) => [...prev.slice(-29), avatar]);
      setFuture([]);
      onUpdateAvatar(next);
    },
    [avatar, onUpdateAvatar],
  );

  const update = useCallback(
    (partial: Partial<ChibiAvatarConfig>) => {
      sound.playBleep(640);
      commit({ ...avatar, ...partial });
    },
    [avatar, commit],
  );

  const undo = () => {
    if (!past.length) return;
    sound.playBleep(420);
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [avatar, ...prev]);
    onUpdateAvatar(previous);
  };

  const redo = () => {
    if (!future.length) return;
    sound.playBleep(760);
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, avatar]);
    onUpdateAvatar(next);
  };

  const toggleLock = (category: LockableCategory) => {
    setLocks((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  /** Randomise every unlocked category that is not pinned. */
  const handleRandomize = () => {
    sound.playBleep(880);
    const available = <T extends string>(options: AvatarOption<T>[]) =>
      options.filter((o) => isOptionUnlocked(o, totalDistanceKm));

    const next: ChibiAvatarConfig = { ...avatar };

    if (!locks.has('skin')) {
      const tone = pick(SKIN_TONES);
      next.skinTone = tone.hex;
      next.skinToneId = tone.id;
    }
    if (!locks.has('face')) {
      next.faceShape = pick(FACE_SHAPES).id;
      next.eyeStyle = pick(available(EYE_STYLES)).id;
      next.eyeColor = pick(EYE_COLORS).hex;
    }
    if (!locks.has('hair')) {
      const hairColor = pick(HAIR_COLORS).hex;
      next.hairStyle = pick(available(HAIR_STYLES)).id;
      next.hairColor = hairColor;
      next.facialHair = pick(FACIAL_HAIR).id;
      next.facialHairColor = hairColor;
    }
    if (!locks.has('apparel')) {
      next.topType = pick(available(TOP_TYPES)).id;
      next.topColor = pick(APPAREL_COLORS).hex;
      next.topAccentColor = pick(APPAREL_COLORS).hex;
      next.outerwear = pick(OUTERWEAR).id;
      next.outerwearColor = pick(APPAREL_COLORS).hex;
      next.bottomType = pick(available(BOTTOM_TYPES)).id;
      next.bottomColor = pick(APPAREL_COLORS).hex;
    }
    if (!locks.has('shoes')) {
      next.shoeType = pick(available(SHOE_TYPES)).id;
      next.shoeColor = pick(APPAREL_COLORS).hex;
      next.shoeAccentColor = pick(APPAREL_COLORS).hex;
    }
    if (!locks.has('accessories')) {
      next.accessoryType = pick(available(ACCESSORY_TYPES)).id;
      next.accessoryColor = pick(APPAREL_COLORS).hex;
      next.eyewear = pick(EYEWEAR).id;
      next.eyewearColor = pick(EYEWEAR_COLORS).hex;
    }

    commit(next);
  };

  const applyPreset = (presetId: string) => {
    const preset = AVATAR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    sound.playFanfare();
    // Locked cosmetics stay out of reach even when a preset asks for them.
    const shoeOk = isOptionUnlocked(SHOE_TYPES.find((s) => s.id === preset.config.shoeType) || {}, totalDistanceKm);
    const accOk = isOptionUnlocked(
      ACCESSORY_TYPES.find((a) => a.id === preset.config.accessoryType) || {},
      totalDistanceKm,
    );
    const topOk = isOptionUnlocked(TOP_TYPES.find((t) => t.id === preset.config.topType) || {}, totalDistanceKm);

    commit({
      ...avatar,
      ...preset.config,
      shoeType: shoeOk ? preset.config.shoeType : 'daily_trainer',
      accessoryType: accOk ? preset.config.accessoryType : 'none',
      topType: topOk ? preset.config.topType : 'tech_tee',
    });
  };

  const handleSave = () => {
    sound.playFanfare();
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  /** Share code: the config as base64 so a runner can be moved between browsers. */
  const shareCode = useMemo(() => {
    try {
      return btoa(JSON.stringify(avatar));
    } catch {
      return '';
    }
  }, [avatar]);

  const copyShareCode = async () => {
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setImportError('Clipboard is blocked in this browser — select the code manually.');
    }
  };

  const applyShareCode = () => {
    setImportError('');
    try {
      const parsed = JSON.parse(atob(importCode.trim()));
      if (!parsed || typeof parsed !== 'object' || typeof parsed.skinTone !== 'string') {
        throw new Error('not an avatar');
      }
      commit({ ...avatar, ...parsed });
      setImportCode('');
      sound.playFanfare();
    } catch {
      setImportError('That does not look like a Runner Mate avatar code.');
    }
  };

  /** Rasterise the live sprite to a PNG the runner can keep. */
  const exportPng = () => {
    const svg = stageRef.current?.querySelector('svg');
    if (!svg) return;

    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '320');
    clone.setAttribute('height', '440');
    const source = new XMLSerializer().serializeToString(clone);
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 440;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 320, 440);
      const link = document.createElement('a');
      link.download = 'runner-mate-avatar.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = url;
  };

  /* ------------------------------------------------------------ renderers */

  const renderOptionGrid = <T extends string>(
    options: AvatarOption<T>[],
    current: T | undefined,
    onSelect: (id: T) => void,
    columns = 'grid-cols-2 sm:grid-cols-3',
  ) => (
    <div role="radiogroup" className={`grid gap-2.5 ${columns}`}>
      {options.map((option) => {
        const unlocked = isOptionUnlocked(option, totalDistanceKm);
        return (
          <OptionTile
            key={option.id}
            label={option.label}
            desc={option.desc}
            selected={current === option.id}
            locked={!unlocked}
            lockHint={unlockHint(option, totalDistanceKm)}
            onClick={() => onSelect(option.id)}
          />
        );
      })}
    </div>
  );

  const renderSwatches = (
    swatches: Swatch[],
    current: string | undefined,
    onSelect: (hex: string) => void,
    customLabel: string,
  ) => (
    <div className="space-y-3">
      <div role="radiogroup" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {swatches.map((swatch) => (
          <SwatchButton
            key={swatch.hex}
            label={swatch.label}
            hex={swatch.hex}
            selected={current?.toLowerCase() === swatch.hex.toLowerCase()}
            onClick={() => onSelect(swatch.hex)}
          />
        ))}
      </div>
      <label className="flex items-center gap-3 rounded-xl border border-dashed border-neutral-700 bg-neutral-950/40 p-2.5">
        <input
          type="color"
          aria-label={customLabel}
          value={current || '#ffffff'}
          onChange={(e) => onSelect(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-neutral-700 bg-transparent"
        />
        <span className="text-[11px] text-neutral-400">
          {customLabel} — <span className="font-mono-runner text-neutral-300">{current}</span>
        </span>
      </label>
    </div>
  );

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* ============================ LEFT: LIVE PREVIEW STAGE ============================ */}
      <div className="lg:sticky lg:top-24 lg:col-span-5">
        <Panel className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-pegboard-dark opacity-25" />

          <div className="relative z-10">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-pixel text-[11px] tracking-wider text-amber-400">PIXEL RUNNER</span>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-runner text-[10px] text-amber-300">
                  LVL {level}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" icon={Undo2} onClick={undo} disabled={!past.length} aria-label="Undo">
                  <span className="sr-only sm:not-sr-only">Undo</span>
                </Button>
                <Button variant="ghost" icon={Redo2} onClick={redo} disabled={!future.length} aria-label="Redo">
                  <span className="sr-only sm:not-sr-only">Redo</span>
                </Button>
              </div>
            </div>

            {/* Sprite stage */}
            <div
              ref={stageRef}
              className="relative mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-8 shadow-inner"
            >
              <div className="pointer-events-none absolute inset-0 rounded-2xl bg-scanlines opacity-10" />
              {activeMedal && (
                <div className="pointer-events-none absolute h-32 w-32 animate-pulse rounded-full bg-amber-500/15 blur-xl" />
              )}
              <ChibiAvatar
                config={avatar}
                size={220}
                animationState={previewAnim}
                activeMedal={activeMedal}
                renderer={renderer}
                className="z-10"
              />

              {activeMedal && (
                <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-neutral-900/90 px-2.5 py-1 backdrop-blur">
                  <div className="flex items-center gap-2 truncate">
                    <Award className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="truncate text-[11px] font-bold text-amber-200">{activeMedal.raceName}</span>
                  </div>
                  <span className="shrink-0 font-mono-runner text-[10px] text-neutral-400">
                    {activeMedal.distanceKm} km
                  </span>
                </div>
              )}
            </div>

            {/* Pose picker */}
            <div className="mt-5 space-y-3">
              <SectionLabel>Sprite pose</SectionLabel>
              <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950/70 p-1.5">
                {[
                  { id: 'idle', label: 'Idle' },
                  { id: 'running', label: 'Sprint' },
                  { id: 'stretching', label: 'Stretch' },
                  { id: 'celebrating', label: 'Victory' },
                ].map((anim) => (
                  <button
                    key={anim.id}
                    type="button"
                    aria-pressed={previewAnim === anim.id}
                    onClick={() => {
                      sound.playBleep(520);
                      setPreviewAnim(anim.id as typeof previewAnim);
                    }}
                    className={`cursor-pointer rounded-lg px-2 py-1.5 text-center text-[11px] font-medium transition-colors ${
                      previewAnim === anim.id
                        ? 'bg-amber-500 font-bold text-neutral-950'
                        : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100'
                    }`}
                  >
                    {anim.label}
                  </button>
                ))}
              </div>

              {/* Renderer switch — lets the art set be compared against the
                  vector fallback while the sprite library is being drawn. */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3">
                <SectionLabel hint="Sprite mode composites the part library in public/sprites">
                  Renderer
                </SectionLabel>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 p-1">
                  {([
                    { id: 'vector', label: 'Vector' },
                    { id: 'auto', label: 'Sprite' },
                  ] as { id: AvatarRenderer; label: string }[]).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={renderer === mode.id}
                      onClick={() => setRenderer(mode.id)}
                      className={`cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        renderer === mode.id
                          ? 'bg-amber-500 font-bold text-neutral-950'
                          : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Randomiser with per-category pins */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3">
                <SectionLabel hint="Pinned categories survive a shuffle">Shuffle</SectionLabel>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(LOCK_LABELS) as LockableCategory[]).map((category) => {
                    const pinned = locks.has(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={pinned}
                        onClick={() => toggleLock(category)}
                        className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] transition-colors ${
                          pinned
                            ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                            : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {pinned ? '📌 ' : ''}
                        {LOCK_LABELS[category]}
                      </button>
                    );
                  })}
                </div>
                <Button variant="secondary" icon={Shuffle} onClick={handleRandomize} className="mt-3 w-full">
                  Shuffle unpinned
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" icon={Download} onClick={exportPng}>
                  Export PNG
                </Button>
                <Button variant="secondary" icon={copied ? ClipboardCheck : Clipboard} onClick={copyShareCode}>
                  {copied ? 'Copied' : 'Copy code'}
                </Button>
              </div>

              <Button variant="primary" icon={savedToast ? Check : Sparkles} onClick={handleSave} className="w-full py-3">
                {savedToast ? 'Avatar saved' : 'Save pixel runner'}
              </Button>
              <p className="text-center text-[11px] text-neutral-500">
                Changes save to this browser automatically as you edit.
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* ============================ RIGHT: CUSTOMISATION ============================ */}
      <div className="lg:col-span-7">
        <Panel>
          <div className="no-scrollbar -mx-1 mb-6 flex gap-1.5 overflow-x-auto border-b border-neutral-800 px-1 pb-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive}
                  onClick={() => {
                    sound.playBleep(560);
                    setActiveTab(tab.id);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                      : 'border border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ---------------------------------------------------------- PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-6">
              <PanelHeader
                title="Start from a preset"
                subtitle="A full head-to-toe kit in one tap. Everything stays editable afterwards."
                icon={Wand2}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/50 p-3 text-left transition-colors hover:border-amber-500/50 hover:bg-neutral-900"
                  >
                    <div className="shrink-0 rounded-lg border border-neutral-800 bg-neutral-950 p-1">
                      <ChibiAvatar
                        config={{ ...preset.config, activeMedalId: null, bibNumber: '' }}
                        size={56}
                        animationState="idle"
                        showFloorShadow={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-neutral-100">{preset.name}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-neutral-400">{preset.tagline}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950/50 p-4">
                <SectionLabel hint="Paste a code from another browser to restore that runner">
                  Import a runner
                </SectionLabel>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={importCode}
                    onChange={(e) => setImportCode(e.target.value)}
                    placeholder="Paste avatar code…"
                    className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 font-mono-runner text-xs text-neutral-200 placeholder:text-neutral-600 focus:border-amber-500 focus:outline-none"
                  />
                  <Button variant="secondary" onClick={applyShareCode} disabled={!importCode.trim()}>
                    Apply
                  </Button>
                </div>
                {importError && <p className="text-[11px] text-rose-400">{importError}</p>}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------- FACE & SKIN */}
          {activeTab === 'body' && (
            <div className="space-y-6">
              <div>
                <SectionLabel>Skin tone</SectionLabel>
                <div role="radiogroup" className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      role="radio"
                      aria-checked={avatar.skinTone === tone.hex}
                      title={tone.label}
                      onClick={() => update({ skinTone: tone.hex, skinToneId: tone.id })}
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors ${
                        avatar.skinTone === tone.hex
                          ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                          : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-600'
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-black/30 shadow-inner"
                        style={{ backgroundColor: tone.hex }}
                      />
                      <span className="truncate text-[10px] text-neutral-300">{tone.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <SectionLabel>Face shape</SectionLabel>
                {renderOptionGrid(FACE_SHAPES, avatar.faceShape, (id) => update({ faceShape: id }), 'grid-cols-3')}
              </div>

              <div>
                <SectionLabel>Eye expression</SectionLabel>
                {renderOptionGrid(EYE_STYLES, avatar.eyeStyle, (id) => update({ eyeStyle: id }))}
              </div>

              <div>
                <SectionLabel>Eye colour</SectionLabel>
                {renderSwatches(EYE_COLORS, avatar.eyeColor, (hex) => update({ eyeColor: hex }), 'Custom eye colour')}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------- HAIR */}
          {activeTab === 'hair' && (
            <div className="space-y-6">
              {headgearCoversHair && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <p className="text-[11px] text-amber-200">
                    Your runner is wearing a{' '}
                    {ACCESSORY_TYPES.find((a) => a.id === avatar.accessoryType)?.label.toLowerCase()}, so the
                    hairstyle is hidden in the preview.
                  </p>
                  <Button variant="secondary" onClick={() => update({ accessoryType: 'none' })}>
                    Take it off
                  </Button>
                </div>
              )}
              <div>
                <SectionLabel>Hairstyle</SectionLabel>
                {renderOptionGrid(HAIR_STYLES, avatar.hairStyle, (id) => update({ hairStyle: id }))}
              </div>
              <div>
                <SectionLabel>Hair colour</SectionLabel>
                {renderSwatches(
                  HAIR_COLORS,
                  avatar.hairColor,
                  (hex) => update({ hairColor: hex }),
                  'Custom hair colour',
                )}
              </div>
              <div>
                <SectionLabel>Facial hair</SectionLabel>
                {renderOptionGrid(FACIAL_HAIR, avatar.facialHair || 'none', (id) => update({ facialHair: id }))}
              </div>
              <div>
                <SectionLabel hint="Defaults to your hair colour">Beard colour</SectionLabel>
                {renderSwatches(
                  HAIR_COLORS,
                  avatar.facialHairColor || avatar.hairColor,
                  (hex) => update({ facialHairColor: hex }),
                  'Custom beard colour',
                )}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------- EYEWEAR */}
          {activeTab === 'eyewear' && (
            <div className="space-y-6">
              <div>
                <SectionLabel>Eyewear</SectionLabel>
                {renderOptionGrid(EYEWEAR, avatar.eyewear || 'none', (id) => update({ eyewear: id }))}
              </div>
              <div>
                <SectionLabel>Frame & lens colour</SectionLabel>
                {renderSwatches(
                  EYEWEAR_COLORS,
                  avatar.eyewearColor,
                  (hex) => update({ eyewearColor: hex }),
                  'Custom lens colour',
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------- TOP HALF */}
          {activeTab === 'top' && (
            <div className="space-y-6">
              <div>
                <SectionLabel>Top</SectionLabel>
                {renderOptionGrid(TOP_TYPES, avatar.topType, (id) => update({ topType: id }))}
              </div>
              <div>
                <SectionLabel>Top colour</SectionLabel>
                {renderSwatches(APPAREL_COLORS, avatar.topColor, (hex) => update({ topColor: hex }), 'Custom top colour')}
              </div>
              <div>
                <SectionLabel hint="Stripes, panels and piping">Accent colour</SectionLabel>
                {renderSwatches(
                  APPAREL_COLORS,
                  avatar.topAccentColor,
                  (hex) => update({ topAccentColor: hex }),
                  'Custom accent colour',
                )}
              </div>
              <div>
                <SectionLabel>Outer layer</SectionLabel>
                {renderOptionGrid(OUTERWEAR, avatar.outerwear || 'none', (id) => update({ outerwear: id }), 'grid-cols-3')}
              </div>
              {avatar.outerwear !== 'none' && (
                <div>
                  <SectionLabel>Outer layer colour</SectionLabel>
                  {renderSwatches(
                    APPAREL_COLORS,
                    avatar.outerwearColor,
                    (hex) => update({ outerwearColor: hex }),
                    'Custom outer colour',
                  )}
                </div>
              )}

              <div className="space-y-3">
                <Toggle
                  label="Finisher race bib"
                  desc="Pin a personalised bib number to the chest"
                  checked={avatar.hasFinisherBib}
                  onChange={(next) => update({ hasFinisherBib: next })}
                />
                {avatar.hasFinisherBib && (
                  <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/50 p-4">
                    <label htmlFor="bib-number" className="font-mono-runner text-xs text-neutral-300">
                      Bib number
                    </label>
                    <input
                      id="bib-number"
                      type="text"
                      maxLength={5}
                      value={avatar.bibNumber || ''}
                      onChange={(e) => update({ bibNumber: e.target.value })}
                      placeholder="4028"
                      className="w-28 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1 text-center font-mono-runner text-sm text-amber-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------- BOTTOMS */}
          {activeTab === 'bottom' && (
            <div className="space-y-6">
              <div>
                <SectionLabel>Bottoms</SectionLabel>
                {renderOptionGrid(BOTTOM_TYPES, avatar.bottomType, (id) => update({ bottomType: id }))}
              </div>
              <div>
                <SectionLabel>Bottoms colour</SectionLabel>
                {renderSwatches(
                  APPAREL_COLORS,
                  avatar.bottomColor,
                  (hex) => update({ bottomColor: hex }),
                  'Custom bottoms colour',
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- SHOES */}
          {activeTab === 'shoes' && (
            <div className="space-y-6">
              <div>
                <SectionLabel hint="Some pairs unlock with lifetime distance">Shoe category</SectionLabel>
                {renderOptionGrid(SHOE_TYPES, avatar.shoeType, (id) => update({ shoeType: id }))}
              </div>
              <div>
                <SectionLabel>Upper colour</SectionLabel>
                {renderSwatches(
                  APPAREL_COLORS,
                  avatar.shoeColor,
                  (hex) => update({ shoeColor: hex }),
                  'Custom upper colour',
                )}
              </div>
              <div>
                <SectionLabel>Outsole colour</SectionLabel>
                {renderSwatches(
                  APPAREL_COLORS,
                  avatar.shoeAccentColor,
                  (hex) => update({ shoeAccentColor: hex }),
                  'Custom outsole colour',
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------- ACCESSORIES */}
          {activeTab === 'accessories' && (
            <div className="space-y-6">
              <div>
                <SectionLabel>Headgear</SectionLabel>
                {renderOptionGrid(ACCESSORY_TYPES, avatar.accessoryType, (id) => update({ accessoryType: id }))}
              </div>
              <div>
                <SectionLabel>Headgear colour</SectionLabel>
                {renderSwatches(
                  APPAREL_COLORS,
                  avatar.accessoryColor,
                  (hex) => update({ accessoryColor: hex }),
                  'Custom headgear colour',
                )}
              </div>
              <Toggle
                label="GPS smartwatch"
                desc="Worn on the left wrist, with a lit display"
                checked={avatar.hasGpsWatch}
                onChange={(next) => update({ hasGpsWatch: next })}
              />
              {avatar.hasGpsWatch && (
                <div>
                  <SectionLabel>Watch display colour</SectionLabel>
                  {renderSwatches(
                    WATCH_COLORS,
                    avatar.gpsWatchColor,
                    (hex) => update({ gpsWatchColor: hex }),
                    'Custom display colour',
                  )}
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------ EQUIP MEDAL */}
          {activeTab === 'medals' && (
            <div className="space-y-4">
              <PanelHeader
                title="Equip a finisher medal"
                subtitle="The medal your runner wears around their neck, on every screen."
                icon={Award}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playBleep(400);
                    update({ activeMedalId: null });
                  }}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    avatar.activeMedalId === null
                      ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                      : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-600'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-800 text-neutral-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-neutral-200">No medal</span>
                    <span className="block text-[10px] text-neutral-400">Casual training kit</span>
                  </span>
                </button>

                {medals.map((medal) => {
                  const isEquipped = avatar.activeMedalId === medal.id;
                  return (
                    <button
                      key={medal.id}
                      type="button"
                      onClick={() => {
                        sound.playFanfare();
                        update({ activeMedalId: medal.id });
                      }}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        isEquipped
                          ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                          : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-600'
                      }`}
                    >
                      <img
                        src={medal.pixelSpriteUrl}
                        alt=""
                        className="pixelated h-10 w-10 shrink-0 object-contain"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="block truncate text-xs font-bold text-neutral-200">{medal.raceName}</span>
                        <span className="block font-mono-runner text-[10px] text-amber-400">
                          {medal.distanceKm} km • {formatFinishTime(medal.finishTimeSeconds)}
                        </span>
                      </span>
                      {isEquipped && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-neutral-950">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------- MILESTONES */}
          {activeTab === 'unlocks' && (
            <div className="space-y-4">
              <PanelHeader
                title="Milestone unlocks"
                subtitle={`${totalDistanceKm.toFixed(1)} km logged so far. Distance unlocks prestige cosmetics.`}
                icon={Crown}
              />
              <div className="space-y-2.5">
                {milestones.map((milestone) => {
                  const isUnlocked = totalDistanceKm >= milestone.targetKm;
                  const percent = Math.min(100, Math.round((totalDistanceKm / milestone.targetKm) * 100));
                  return (
                    <div
                      key={milestone.id}
                      className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${
                        isUnlocked ? 'border-amber-500/40 bg-amber-500/5' : 'border-neutral-800 bg-neutral-950/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                            isUnlocked
                              ? 'border-amber-500/30 bg-amber-500/20 text-amber-400'
                              : 'border-neutral-700 bg-neutral-800 text-neutral-500'
                          }`}
                        >
                          {isUnlocked ? <Crown className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-bold text-neutral-200">
                            <span className="truncate">{milestone.title}</span>
                            <span className="shrink-0 font-mono-runner text-[10px] text-amber-400">
                              {milestone.targetKm} KM
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-neutral-400">
                            {milestone.targetDescription}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {isUnlocked ? (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-400">
                            UNLOCKED
                          </span>
                        ) : (
                          <div className="flex w-24 flex-col items-end gap-1">
                            <span className="font-mono-runner text-[10px] text-neutral-400">
                              {totalDistanceKm.toFixed(0)} / {milestone.targetKm} km
                            </span>
                            <ProgressBar percent={percent} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
