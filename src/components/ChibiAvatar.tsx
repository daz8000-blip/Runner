import React, { useMemo } from 'react';
import { ChibiAvatarConfig, RaceMedal } from '../types';

interface ChibiAvatarProps {
  config: ChibiAvatarConfig;
  size?: number; // width/height in px (e.g. 64, 128, 200, 256, 360)
  animationState?: 'idle' | 'running' | 'stretching' | 'celebrating';
  activeMedal?: RaceMedal | null;
  className?: string;
  showFloorShadow?: boolean;
}

const INK = '#18181b';

// Pixel Color Utilities: generate highlight and shadow tones for authentic 16-bit pixel shading
function adjustBrightness(hex: string, percent: number): string {
  if (!hex || hex.length < 6) return hex;
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000ff) + Math.round(255 * (percent / 100));
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const ChibiAvatar: React.FC<ChibiAvatarProps> = ({
  config,
  size = 200,
  animationState = 'idle',
  activeMedal,
  className = '',
  showFloorShadow = true,
}) => {
  // Shaded color palettes derived from config
  const skin = useMemo(() => {
    const base = config.skinTone || '#fcd34d';
    return {
      base,
      light: adjustBrightness(base, 15),
      shadow: adjustBrightness(base, -22),
      deep: adjustBrightness(base, -40),
    };
  }, [config.skinTone]);

  const hair = useMemo(() => {
    const base = config.hairColor || '#582f0e';
    return {
      base,
      light: adjustBrightness(base, 20),
      shadow: adjustBrightness(base, -25),
    };
  }, [config.hairColor]);

  const cap = useMemo(() => {
    const base = config.accessoryColor || '#8233b8';
    return {
      base,
      light: adjustBrightness(base, 22),
      shadow: adjustBrightness(base, -25),
      dark: adjustBrightness(base, -45),
    };
  }, [config.accessoryColor]);

  const shirt = useMemo(() => {
    const base = config.topColor || '#8233b8';
    return {
      base,
      light: adjustBrightness(base, 18),
      shadow: adjustBrightness(base, -24),
      accent: config.topAccentColor || adjustBrightness(base, 35),
    };
  }, [config.topColor, config.topAccentColor]);

  const vest = useMemo(() => {
    const base = config.outerwearColor || '#27272a';
    return {
      base,
      light: adjustBrightness(base, 20),
      shadow: adjustBrightness(base, -25),
      pullTab: '#a16207', // Brown tab accent on vest flasks
      strap: '#18181b',
    };
  }, [config.outerwearColor]);

  const shorts = useMemo(() => {
    const base = config.bottomColor || '#8233b8';
    return {
      base,
      light: adjustBrightness(base, 15),
      shadow: adjustBrightness(base, -26),
      liner: adjustBrightness(base, -55),
    };
  }, [config.bottomColor]);

  const shoes = useMemo(() => {
    const base = config.shoeColor || '#78350f';
    return {
      base,
      light: adjustBrightness(base, 22),
      shadow: adjustBrightness(base, -28),
      outsole: config.shoeAccentColor || '#18181b',
      midsole: '#f8fafc',
    };
  }, [config.shoeColor, config.shoeAccentColor]);

  const beardColor = useMemo(() => {
    const base = config.facialHairColor || config.hairColor || '#6e4a3b';
    return {
      base,
      shadow: adjustBrightness(base, -25),
    };
  }, [config.facialHairColor, config.hairColor]);

  const lens = useMemo(() => {
    const base = config.eyewearColor || '#0f172a';
    return {
      base,
      light: adjustBrightness(base, 30),
      shadow: adjustBrightness(base, -30),
    };
  }, [config.eyewearColor]);

  // Metal colors for medal pendant
  const medalColor = useMemo(() => {
    switch (activeMedal?.metalFinish) {
      case 'silver':
        return { base: '#e2e8f0', shadow: '#94a3b8', highlight: '#ffffff', rim: '#64748b', text: '#334155' };
      case 'bronze':
        return { base: '#b45309', shadow: '#78350f', highlight: '#fcd34d', rim: '#92400e', text: '#451a03' };
      case 'rose_gold':
        return { base: '#fb7185', shadow: '#be123c', highlight: '#ffe4e6', rim: '#f43f5e', text: '#881337' };
      case 'neon_obsidian':
        return { base: '#27272a', shadow: '#09090b', highlight: '#a855f7', rim: '#06b6d4', text: '#22d3ee' };
      case 'platinum':
        return { base: '#f1f5f9', shadow: '#94a3b8', highlight: '#38bdf8', rim: '#64748b', text: '#0284c7' };
      case 'gold':
      default:
        return { base: '#eab308', shadow: '#854d0e', highlight: '#fef08a', rim: '#ca8a04', text: '#713f12' };
    }
  }, [activeMedal?.metalFinish]);

  const ribbonColors = useMemo(() => {
    if (activeMedal?.ribbonColors && activeMedal.ribbonColors.length > 0) {
      return activeMedal.ribbonColors;
    }
    return ['#3b82f6', '#ef4444'];
  }, [activeMedal]);

  // --- Resolve variants -----------------------------------------------------
  // Every lookup falls back to an explicit default rather than treating an
  // absent field as "on", so a partial config renders the plain runner.
  const hairStyle = config.hairStyle || 'crop';
  const eyeStyle = config.eyeStyle || 'determined';
  const facialHair = config.facialHair || 'none';
  const eyewear = config.eyewear || 'none';
  const outerwear = config.outerwear || 'none';
  const topType = config.topType || 'tech_tee';
  const bottomType = config.bottomType || 'split_shorts';
  const shoeType = config.shoeType || 'daily_trainer';
  const accessory = config.accessoryType || 'none';

  const hasHydrationVest = outerwear === 'hydration_vest';
  const hasShellJacket = outerwear === 'windbreaker';

  // Headgear that hides the top of the hair
  const coversHair = accessory === 'cap' || accessory === 'backward_cap' || accessory === 'beanie';
  // Shades can come from either the eyewear slot or the legacy "sunglasses" accessory
  const shadesFromAccessory = accessory === 'sunglasses';
  const eyesHidden =
    eyeStyle === 'cool_shades' ||
    eyewear === 'sunglasses' ||
    eyewear === 'visor' ||
    eyewear === 'retro_aviators' ||
    shadesFromAccessory;
  // The "shaded" expression is only readable if something is actually covering
  // the eyes, so it falls back to drawing shades when no eyewear is selected.
  const drawShades =
    eyewear === 'sunglasses' ||
    shadesFromAccessory ||
    (eyeStyle === 'cool_shades' && eyewear !== 'retro_aviators' && eyewear !== 'visor');

  const hasBeard = facialHair === 'beard' || facialHair === 'short_beard';
  const hasMustache = facialHair === 'mustache' || facialHair === 'beard';
  const hasStubble = facialHair === 'stubble';

  // Sleeveless tops leave the shoulder block bare skin
  const sleeveless = topType === 'singlet' || topType === 'retro_tank' || topType === 'crop_top';
  const sleeveColor = sleeveless ? skin.base : shirt.base;
  // Crop tops start lower down the torso
  const torsoTop = topType === 'crop_top' ? 22 : 20;
  const torsoHeight = 28 - torsoTop;

  // Bottoms geometry: the main block plus how far fabric runs down the legs
  const bottomGeom = {
    split_shorts: { y: 28, h: 4, legFill: 0 },
    track_shorts: { y: 28, h: 5, legFill: 0 },
    retro_shorties: { y: 28, h: 3, legFill: 0 },
    spats_2in1: { y: 28, h: 4, legFill: 2 },
    tights: { y: 28, h: 4, legFill: 5 },
  }[bottomType];

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 32 44"
        role="img"
        aria-label="Pixel art chibi runner avatar"
        className={`w-full h-full pixelated drop-shadow-md overflow-visible ${
          animationState === 'idle'
            ? 'animate-pixel-idle'
            : animationState === 'running'
            ? 'animate-pixel-run'
            : animationState === 'stretching'
            ? 'animate-pixel-stretch'
            : 'animate-pixel-celebrate'
        }`}
        shapeRendering="crispEdges"
      >
        <style>{`
          @keyframes pixelIdle {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-1px); }
          }
          @keyframes pixelRun {
            0% { transform: translateY(0px) rotate(-0.5deg); }
            25% { transform: translateY(-1.5px) rotate(1deg); }
            50% { transform: translateY(0px) rotate(-0.5deg); }
            75% { transform: translateY(-1.5px) rotate(-1deg); }
            100% { transform: translateY(0px) rotate(-0.5deg); }
          }
          @keyframes pixelStretch {
            0%, 100% { transform: translateY(0px) scaleX(1); }
            50% { transform: translateY(1px) scaleX(0.97) rotate(2deg); }
          }
          @keyframes pixelCelebrate {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-3px) scale(1.04); }
          }
          @keyframes pixelSparkle {
            0%, 100% { opacity: 0.2; transform: scale(0.8); }
            50% { opacity: 1; transform: scale(1.3); }
          }
          .animate-pixel-idle { animation: pixelIdle 2.2s ease-in-out infinite; }
          .animate-pixel-run { animation: pixelRun 0.42s steps(2, jump-none) infinite; }
          .animate-pixel-stretch { animation: pixelStretch 3s ease-in-out infinite; }
          .animate-pixel-celebrate { animation: pixelCelebrate 0.75s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) {
            .animate-pixel-idle,
            .animate-pixel-run,
            .animate-pixel-stretch,
            .animate-pixel-celebrate { animation: none; }
          }
        `}</style>

        {/* LAYER 0: Floor Shadow */}
        {showFloorShadow && (
          <g id="pixel-shadow" fill="#09090b" opacity="0.35">
            <rect x="9" y="41" width="14" height="2" rx="0" />
            <rect x="11" y="40" width="10" height="1" />
            <rect x="11" y="43" width="10" height="1" />
          </g>
        )}

        {/* LAYER 1: Legs & Footwear */}
        <g id="pixel-legs">
          {/* Left Leg */}
          <rect x="11" y="32" width="4" height="5" fill={skin.base} />
          <rect x="10" y="32" width="1" height="5" fill={INK} />
          <rect x="15" y="32" width="1" height="5" fill={INK} />
          <rect x="11" y="34" width="2" height="1" fill={skin.shadow} /> {/* Knee shadow */}

          {/* Right Leg */}
          <rect x="17" y="32" width="4" height="5" fill={skin.base} />
          <rect x="16" y="32" width="1" height="5" fill={INK} />
          <rect x="21" y="32" width="1" height="5" fill={INK} />
          <rect x="17" y="34" width="2" height="1" fill={skin.shadow} />

          {/* Tights / 2-in-1 liner running down the legs */}
          {bottomGeom.legFill > 0 && (
            <g id="pixel-leg-fabric">
              <rect
                x="11"
                y="32"
                width="4"
                height={bottomGeom.legFill}
                fill={bottomType === 'tights' ? shorts.base : shorts.liner}
              />
              <rect
                x="17"
                y="32"
                width="4"
                height={bottomGeom.legFill}
                fill={bottomType === 'tights' ? shorts.base : shorts.liner}
              />
              {bottomType === 'tights' && (
                <>
                  <rect x="11" y="32" width="1" height={bottomGeom.legFill} fill={shorts.light} />
                  <rect x="17" y="32" width="1" height={bottomGeom.legFill} fill={shorts.light} />
                </>
              )}
            </g>
          )}

          {[
            { id: 'left-shoe', x: 9, toeX: 8, isLeft: true },
            { id: 'right-shoe', x: 17, toeX: 23, isLeft: false },
          ].map((foot) => (
            <g id={foot.id} key={foot.id}>
              <rect x={foot.x} y="37" width="6" height="3" fill={shoes.base} />
              <rect x={foot.toeX} y="38" width="1" height="2" fill={shoes.base} /> {/* Toe cap */}
              <rect x={foot.x} y="37" width="2" height="1" fill={shoes.light} /> {/* Upper highlight */}

              {/* Midsole stack — what separates the shoe categories at a glance */}
              {shoeType === 'carbon_racer' ? (
                <>
                  <rect x={foot.x} y="39" width="6" height="1" fill={shoes.midsole} />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill={shoes.midsole} />
                  <rect x={foot.x} y="40" width="6" height="1" fill={shoes.outsole} /> {/* Carbon plate */}
                </>
              ) : shoeType === 'trail_shoes' ? (
                <>
                  <rect x={foot.x} y="39" width="6" height="1" fill={shoes.shadow} />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill={shoes.outsole} />
                  {/* Lug teeth */}
                  <rect x={foot.toeX + 1} y="41" width="1" height="1" fill={shoes.outsole} />
                  <rect x={foot.toeX + 3} y="41" width="1" height="1" fill={shoes.outsole} />
                  <rect x={foot.toeX + 5} y="41" width="1" height="1" fill={shoes.outsole} />
                </>
              ) : shoeType === 'cyber_kicks' ? (
                <>
                  <rect x={foot.x} y="39" width="6" height="1" fill="#38bdf8" />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill={shoes.outsole} />
                  <rect x={foot.x + 1} y="38" width="1" height="1" fill="#38bdf8" /> {/* Glow pip */}
                </>
              ) : shoeType === 'gold_spikes' ? (
                <>
                  <rect x={foot.x} y="39" width="6" height="1" fill="#fde68a" />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill="#a16207" />
                  {/* Spike pins under the forefoot */}
                  <rect x={foot.toeX + 1} y="41" width="1" height="1" fill="#f8fafc" />
                  <rect x={foot.toeX + 3} y="41" width="1" height="1" fill="#f8fafc" />
                </>
              ) : (
                /* Daily trainer: thick white foam */
                <>
                  <rect x={foot.x} y="39" width="6" height="1" fill={shoes.midsole} />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill={shoes.midsole} />
                  <rect x={foot.toeX} y="40" width="7" height="1" fill={shoes.outsole} opacity="0.35" />
                </>
              )}

              {/* Outline */}
              {foot.isLeft ? (
                <>
                  <rect x="8" y="37" width="1" height="1" fill={INK} />
                  <rect x="7" y="38" width="1" height="3" fill={INK} />
                  <rect x="8" y="41" width="7" height="1" fill={INK} />
                  <rect x="15" y="37" width="1" height="4" fill={INK} />
                </>
              ) : (
                <>
                  <rect x="23" y="37" width="1" height="1" fill={INK} />
                  <rect x="24" y="38" width="1" height="3" fill={INK} />
                  <rect x="17" y="41" width="7" height="1" fill={INK} />
                  <rect x="16" y="37" width="1" height="4" fill={INK} />
                </>
              )}
            </g>
          ))}
        </g>

        {/* LAYER 2: Bottoms */}
        <g id="pixel-shorts">
          <rect x="10" y={bottomGeom.y} width="12" height={bottomGeom.h} fill={shorts.base} />
          {/* Waistband */}
          <rect x="10" y={bottomGeom.y - 1} width="12" height="1" fill={shorts.shadow} />
          {/* Crotch divider */}
          <rect x="15" y={bottomGeom.y + bottomGeom.h - 2} width="2" height="2" fill={INK} />

          {bottomType === 'split_shorts' && (
            /* Side splits cut up from the hem */
            <>
              <rect x="10" y={bottomGeom.y + 2} width="1" height="2" fill={shorts.shadow} />
              <rect x="21" y={bottomGeom.y + 2} width="1" height="2" fill={shorts.shadow} />
            </>
          )}
          {bottomType === 'retro_shorties' && (
            /* Contrast piping along the hem */
            <rect x="10" y={bottomGeom.y + bottomGeom.h - 1} width="12" height="1" fill={shirt.accent} />
          )}
          {bottomType === 'tights' && (
            <rect x="11" y={bottomGeom.y + 1} width="1" height={bottomGeom.h - 1} fill={shorts.light} />
          )}

          {/* Outline */}
          <rect x="9" y={bottomGeom.y - 1} width="1" height={bottomGeom.h + 1} fill={INK} />
          <rect x="22" y={bottomGeom.y - 1} width="1" height={bottomGeom.h + 1} fill={INK} />
          <rect x="10" y={bottomGeom.y + bottomGeom.h} width="5" height="1" fill={INK} />
          <rect x="17" y={bottomGeom.y + bottomGeom.h} width="5" height="1" fill={INK} />
        </g>

        {/* LAYER 3: Torso, Shirt & Outerwear */}
        <g id="pixel-torso">
          {/* Bare midriff shows above a crop top */}
          {topType === 'crop_top' && <rect x="10" y="20" width="12" height="2" fill={skin.base} />}

          {/* Base top */}
          <rect x="10" y={torsoTop} width="12" height={torsoHeight} fill={shirt.base} />
          <rect x="11" y={torsoTop + 1} width="10" height="1" fill={shirt.light} />

          {topType === 'singlet' && (
            /* Cutaway armholes expose the shoulders */
            <>
              <rect x="10" y={torsoTop} width="2" height="3" fill={skin.base} />
              <rect x="20" y={torsoTop} width="2" height="3" fill={skin.base} />
              <rect x="12" y={torsoTop} width="1" height="3" fill={shirt.shadow} />
              <rect x="19" y={torsoTop} width="1" height="3" fill={shirt.shadow} />
            </>
          )}

          {topType === 'retro_tank' && (
            /* Twin chest stripes */
            <>
              <rect x="10" y={torsoTop + 3} width="12" height="1" fill={shirt.accent} />
              <rect x="10" y={torsoTop + 5} width="12" height="1" fill={shirt.accent} />
              <rect x="10" y={torsoTop} width="2" height="2" fill={skin.base} />
              <rect x="20" y={torsoTop} width="2" height="2" fill={skin.base} />
            </>
          )}

          {topType === 'finisher_jersey' && (
            /* Accent chest panel */
            <>
              <rect x="10" y={torsoTop + 2} width="12" height="3" fill={shirt.accent} />
              <rect x="10" y={torsoTop + 2} width="12" height="1" fill={adjustBrightness(shirt.accent, 25)} />
              <rect x="13" y={torsoTop + 3} width="6" height="1" fill={shirt.base} />
            </>
          )}

          {topType === 'hoodie' && (
            /* Hood bunched behind the neck plus a kangaroo pocket */
            <>
              <rect x="11" y="18" width="10" height="2" fill={shirt.shadow} />
              <rect x="12" y="17" width="8" height="1" fill={shirt.shadow} />
              <rect x="13" y="25" width="6" height="2" fill={shirt.shadow} />
              <rect x="14" y="20" width="1" height="3" fill="#f8fafc" /> {/* Drawcords */}
              <rect x="17" y="20" width="1" height="3" fill="#f8fafc" />
            </>
          )}

          {topType === 'windbreaker' && (
            /* Zip line and stand collar */
            <>
              <rect x="11" y={torsoTop} width="10" height="1" fill={shirt.accent} />
              <rect x="15" y={torsoTop} width="1" height={torsoHeight} fill={shirt.accent} />
              <rect x="16" y={torsoTop} width="1" height={torsoHeight} fill={shirt.shadow} />
            </>
          )}

          {/* Outerwear: shell jacket worn open over the top */}
          {hasShellJacket && (
            <g id="pixel-shell-jacket">
              <rect x="9" y="20" width="4" height="8" fill={vest.base} />
              <rect x="19" y="20" width="4" height="8" fill={vest.base} />
              <rect x="9" y="20" width="1" height="8" fill={vest.shadow} />
              <rect x="22" y="20" width="1" height="8" fill={vest.shadow} />
              <rect x="10" y="21" width="2" height="1" fill={vest.light} />
              <rect x="19" y="21" width="2" height="1" fill={vest.light} />
              {/* Stand collar */}
              <rect x="12" y="19" width="8" height="1" fill={vest.light} />
            </g>
          )}

          {/* Outerwear: hydration vest with chest flasks */}
          {hasHydrationVest && (
            <g id="pixel-hydration-vest">
              {/* Left strap & pouch */}
              <rect x="9" y="20" width="4" height="7" fill={vest.base} />
              <rect x="9" y="20" width="1" height="7" fill={vest.shadow} />
              <rect x="10" y="21" width="2" height="1" fill={vest.light} />
              <rect x="10" y="23" width="2" height="1" fill={vest.pullTab} />
              <rect x="10" y="24" width="2" height="2" fill={vest.shadow} />

              {/* Right strap & pouch */}
              <rect x="19" y="20" width="4" height="7" fill={vest.base} />
              <rect x="22" y="20" width="1" height="7" fill={vest.shadow} />
              <rect x="19" y="21" width="2" height="1" fill={vest.light} />
              <rect x="20" y="23" width="2" height="1" fill={vest.pullTab} />
              <rect x="20" y="24" width="2" height="2" fill={vest.shadow} />

              {/* Chest clip */}
              <rect x="13" y="22" width="6" height="1" fill={INK} />
              <rect x="15" y="22" width="2" height="1" fill="#cbd5e1" />
            </g>
          )}

          {/* Finisher race bib pinned to the chest */}
          {config.hasFinisherBib && (
            <g id="pixel-bib">
              <rect x="13" y="23" width="6" height="4" fill="#ffffff" />
              <rect x="13" y="23" width="6" height="1" fill="#ef4444" />
              <rect x="14" y="25" width="4" height="1" fill="#0f172a" />
              <rect x="12" y="23" width="1" height="4" fill={INK} />
              <rect x="19" y="23" width="1" height="4" fill={INK} />
            </g>
          )}

          {/* Torso outlines */}
          <rect x="9" y="19" width="14" height="1" fill={INK} />
          <rect x="8" y="20" width="1" height="8" fill={INK} />
          <rect x="23" y="20" width="1" height="8" fill={INK} />
          <rect x="9" y="28" width="14" height="1" fill={INK} />
        </g>

        {/* LAYER 4: Arms & Smartwatch */}
        <g id="pixel-arms">
          {/* Left arm, carrying the GPS watch */}
          <g
            id="left-arm"
            style={{
              transformOrigin: '8px 20px',
              transform: animationState === 'celebrating' ? 'rotate(-130deg)' : animationState === 'running' ? 'rotate(30deg)' : 'none',
              transition: 'transform 0.2s steps(2, jump-none)',
            }}
          >
            {/* Shoulder sleeve */}
            <rect x="7" y="20" width="2" height="2" fill={sleeveColor} />
            <rect x="6" y="20" width="1" height="2" fill={INK} />
            {/* Skin forearm */}
            <rect x="7" y="22" width="2" height="5" fill={skin.base} />
            <rect x="6" y="22" width="1" height="6" fill={INK} />
            <rect x="8" y="27" width="1" height="1" fill={INK} />

            {config.hasGpsWatch && (
              <g id="pixel-watch">
                <rect x="6" y="25" width="3" height="2" fill={INK} />
                <rect x="7" y="25" width="1" height="1" fill={config.gpsWatchColor || '#22c55e'} />
              </g>
            )}

            {/* Hand */}
            <rect x="7" y="27" width="2" height="2" fill={skin.base} />
            <rect x="7" y="29" width="2" height="1" fill={INK} />
          </g>

          {/* Right arm */}
          <g
            id="right-arm"
            style={{
              transformOrigin: '24px 20px',
              transform: animationState === 'celebrating' ? 'rotate(130deg)' : animationState === 'running' ? 'rotate(-30deg)' : 'none',
              transition: 'transform 0.2s steps(2, jump-none)',
            }}
          >
            <rect x="23" y="20" width="2" height="2" fill={sleeveColor} />
            <rect x="25" y="20" width="1" height="2" fill={INK} />
            <rect x="23" y="22" width="2" height="5" fill={skin.base} />
            <rect x="25" y="22" width="1" height="6" fill={INK} />
            <rect x="23" y="27" width="1" height="1" fill={INK} />
            {/* Hand */}
            <rect x="23" y="27" width="2" height="2" fill={skin.base} />
            <rect x="23" y="29" width="2" height="1" fill={INK} />
          </g>
        </g>

        {/* LAYER 5: Equipped race medal & lanyard */}
        {activeMedal && (
          <g id="pixel-medal">
            <rect x="13" y="19" width="2" height="5" fill={ribbonColors[0] || '#3b82f6'} />
            <rect x="12" y="19" width="1" height="5" fill={INK} />
            <rect x="17" y="19" width="2" height="5" fill={ribbonColors[1] || ribbonColors[0] || '#ef4444'} />
            <rect x="19" y="19" width="1" height="5" fill={INK} />

            {/* Ribbon cross / ring clasp */}
            <rect x="14" y="23" width="4" height="2" fill={ribbonColors[0] || '#1e1b4b'} />
            <rect x="15" y="24" width="2" height="1" fill={INK} />

            <g id="pixel-pendant">
              <rect x="14" y="25" width="4" height="4" fill={medalColor.base} />
              <rect x="14" y="25" width="1" height="1" fill={medalColor.highlight} />
              <rect x="17" y="28" width="1" height="1" fill={medalColor.shadow} />
              <rect x="15" y="26" width="2" height="2" fill={medalColor.rim} />
              <rect x="15" y="26" width="1" height="1" fill={medalColor.text} />

              {/* 1px dark outline */}
              <rect x="13" y="25" width="1" height="4" fill={INK} />
              <rect x="18" y="25" width="1" height="4" fill={INK} />
              <rect x="14" y="24" width="4" height="1" fill={INK} />
              <rect x="14" y="29" width="4" height="1" fill={INK} />

              <g
                style={{
                  transformOrigin: '14px 24px',
                  animation: 'pixelSparkle 1.8s steps(2, jump-none) infinite',
                }}
              >
                <rect x="13" y="24" width="1" height="1" fill="#ffffff" />
              </g>
            </g>
          </g>
        )}

        {/* LAYER 6: Head, face, hair & beard */}
        <g id="pixel-head">
          {/* Base face skin */}
          <rect x="9" y="8" width="14" height="10" fill={skin.base} />
          <rect x="10" y="18" width="12" height="1" fill={skin.base} />
          {/* Face shape trims the jaw */}
          {config.faceShape === 'chibi_oval' && (
            <>
              <rect x="9" y="16" width="1" height="3" fill={INK} />
              <rect x="22" y="16" width="1" height="3" fill={INK} />
            </>
          )}
          {config.faceShape === 'chibi_cute' && (
            <>
              <rect x="9" y="17" width="2" height="2" fill={INK} />
              <rect x="21" y="17" width="2" height="2" fill={INK} />
              <rect x="10" y="14" width="1" height="2" fill="#f43f5e" opacity="0.3" /> {/* Blush */}
              <rect x="21" y="14" width="1" height="2" fill="#f43f5e" opacity="0.3" />
            </>
          )}

          {/* Ears */}
          <rect x="7" y="12" width="2" height="4" fill={skin.base} />
          <rect x="7" y="13" width="1" height="2" fill="#f43f5e" opacity="0.4" />
          <rect x="6" y="12" width="1" height="4" fill={INK} />
          <rect x="7" y="11" width="2" height="1" fill={INK} />
          <rect x="7" y="16" width="2" height="1" fill={INK} />

          <rect x="23" y="12" width="2" height="4" fill={skin.base} />
          <rect x="24" y="13" width="1" height="2" fill="#f43f5e" opacity="0.4" />
          <rect x="25" y="12" width="1" height="4" fill={INK} />
          <rect x="23" y="11" width="2" height="1" fill={INK} />
          <rect x="23" y="16" width="2" height="1" fill={INK} />

          {/* Sideburns — skipped when shaved */}
          {hairStyle !== 'bald' && (
            <>
              <rect x="8" y="11" width="2" height="4" fill={hair.base} />
              <rect x="22" y="11" width="2" height="4" fill={hair.base} />
            </>
          )}

          {/* Head outline */}
          <rect x="8" y="17" width="1" height="2" fill={INK} />
          <rect x="23" y="17" width="1" height="2" fill={INK} />
          <rect x="9" y="19" width="14" height="1" fill={INK} />

          {/* Eyes */}
          {eyesHidden ? null : eyeStyle === 'happy' ? (
            <g id="pixel-eyes-happy">
              {/* Cheerful curved eyes ^ ^ */}
              <rect x="10" y="12" width="1" height="1" fill={INK} />
              <rect x="11" y="11" width="2" height="1" fill={INK} />
              <rect x="13" y="12" width="1" height="1" fill={INK} />
              <rect x="18" y="12" width="1" height="1" fill={INK} />
              <rect x="19" y="11" width="2" height="1" fill={INK} />
              <rect x="21" y="12" width="1" height="1" fill={INK} />
            </g>
          ) : eyeStyle === 'wink' ? (
            <g id="pixel-eyes-wink">
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill={config.eyeColor || INK} />
              <rect x="12" y="11" width="1" height="1" fill="#ffffff" />
              <rect x="18" y="12" width="4" height="1" fill={INK} />
            </g>
          ) : eyeStyle === 'zen' ? (
            <g id="pixel-eyes-zen">
              {/* Both eyes closed, easy-run calm */}
              <rect x="10" y="12" width="4" height="1" fill={INK} />
              <rect x="18" y="12" width="4" height="1" fill={INK} />
              <rect x="10" y="13" width="1" height="1" fill={INK} />
              <rect x="21" y="13" width="1" height="1" fill={INK} />
            </g>
          ) : eyeStyle === 'focused' ? (
            <g id="pixel-eyes-focused">
              {/* Heavy brows over narrowed eyes */}
              <rect x="10" y="10" width="4" height="1" fill={INK} />
              <rect x="18" y="10" width="4" height="1" fill={INK} />
              <rect x="11" y="11" width="1" height="1" fill={INK} />
              <rect x="20" y="11" width="1" height="1" fill={INK} />
              <rect x="11" y="12" width="3" height="2" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill={config.eyeColor || INK} />
              <rect x="18" y="12" width="3" height="2" fill="#ffffff" />
              <rect x="18" y="12" width="2" height="2" fill={config.eyeColor || INK} />
            </g>
          ) : eyeStyle === 'sparkle' ? (
            <g id="pixel-eyes-sparkle">
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill={config.eyeColor || '#0f172a'} />
              <rect x="11" y="11" width="1" height="1" fill="#ffffff" />
              <rect x="18" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="19" y="12" width="2" height="2" fill={config.eyeColor || '#0f172a'} />
              <rect x="18" y="11" width="1" height="1" fill="#ffffff" />
              <g style={{ animation: 'pixelSparkle 1.6s steps(2, jump-none) infinite' }}>
                <rect x="14" y="10" width="1" height="1" fill="#fef08a" />
                <rect x="21" y="10" width="1" height="1" fill="#fef08a" />
              </g>
            </g>
          ) : (
            <g id="pixel-eyes-determined">
              {/* Angled brows over open eyes */}
              <rect x="10" y="10" width="4" height="1" fill={INK} />
              <rect x="18" y="10" width="4" height="1" fill={INK} />
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill={config.eyeColor || INK} />
              <rect x="12" y="11" width="1" height="1" fill="#ffffff" /> {/* Glint */}
              <rect x="18" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="18" y="12" width="2" height="2" fill={config.eyeColor || INK} />
              <rect x="19" y="11" width="1" height="1" fill="#ffffff" />
            </g>
          )}

          {/* Eyewear */}
          {eyewear === 'glasses' && (
            <g id="pixel-glasses">
              <rect x="9" y="10" width="6" height="5" fill="none" stroke={lens.base} strokeWidth="1" />
              <rect x="10" y="11" width="1" height="1" fill="#ffffff" opacity="0.8" /> {/* Glint */}
              <rect x="17" y="10" width="6" height="5" fill="none" stroke={lens.base} strokeWidth="1" />
              <rect x="18" y="11" width="1" height="1" fill="#ffffff" opacity="0.8" />
              <rect x="15" y="12" width="2" height="1" fill={lens.base} /> {/* Bridge */}
              <rect x="8" y="12" width="1" height="1" fill={lens.base} /> {/* Temple stems */}
              <rect x="23" y="12" width="1" height="1" fill={lens.base} />
            </g>
          )}

          {drawShades && (
            <g id="pixel-sunglasses">
              <rect x="8" y="10" width="16" height="4" fill={INK} />
              <rect x="9" y="11" width="5" height="2" fill={lens.base} />
              <rect x="18" y="11" width="5" height="2" fill={lens.base} />
              <rect x="10" y="11" width="2" height="1" fill="#ffffff" opacity="0.85" />
              <rect x="19" y="11" width="2" height="1" fill="#ffffff" opacity="0.85" />
            </g>
          )}

          {eyewear === 'retro_aviators' && (
            <g id="pixel-aviators">
              {/* Teardrop lenses in a metal frame */}
              <rect x="9" y="10" width="6" height="4" fill={lens.base} />
              <rect x="17" y="10" width="6" height="4" fill={lens.base} />
              <rect x="10" y="14" width="4" height="1" fill={lens.base} />
              <rect x="18" y="14" width="4" height="1" fill={lens.base} />
              <rect x="9" y="10" width="6" height="1" fill={lens.light} />
              <rect x="17" y="10" width="6" height="1" fill={lens.light} />
              <rect x="10" y="11" width="1" height="1" fill="#ffffff" opacity="0.8" />
              <rect x="15" y="11" width="2" height="1" fill={lens.light} />
            </g>
          )}

          {eyewear === 'visor' && (
            <g id="pixel-eye-shield">
              {/* Single wraparound shield */}
              <rect x="8" y="10" width="16" height="4" fill={lens.base} />
              <rect x="8" y="10" width="16" height="1" fill={lens.light} />
              <rect x="9" y="12" width="4" height="1" fill="#ffffff" opacity="0.5" />
              <rect x="7" y="11" width="1" height="2" fill={INK} />
              <rect x="24" y="11" width="1" height="2" fill={INK} />
            </g>
          )}

          {/* Facial hair */}
          {hasBeard && (
            <g id="pixel-beard">
              {/* Jaw line, tapering in towards the chin so the face keeps its shape */}
              {facialHair === 'beard' && (
                <>
                  <rect x="10" y="14" width="2" height="4" fill={beardColor.base} />
                  <rect x="20" y="14" width="2" height="4" fill={beardColor.base} />
                </>
              )}
              <rect x="11" y="17" width="10" height="2" fill={beardColor.base} />
              <rect x="12" y="19" width="8" height="1" fill={beardColor.shadow} />
              <rect x="11" y="18" width="10" height="1" fill={beardColor.shadow} />
              <rect x="10" y="19" width="12" height="1" fill={INK} />
            </g>
          )}

          {hasMustache && (
            <g id="pixel-mustache">
              <rect x="12" y="14" width="8" height="1" fill={beardColor.base} />
              <rect x="13" y="15" width="6" height="1" fill={beardColor.shadow} />
              <rect x="11" y="14" width="1" height="1" fill={INK} />
              <rect x="20" y="14" width="1" height="1" fill={INK} />
            </g>
          )}

          {hasStubble && (
            <g id="pixel-stubble" fill="#475569">
              <rect x="11" y="16" width="1" height="1" />
              <rect x="13" y="17" width="1" height="1" />
              <rect x="15" y="16" width="1" height="1" />
              <rect x="17" y="17" width="1" height="1" />
              <rect x="19" y="16" width="1" height="1" />
              <rect x="14" y="18" width="1" height="1" />
              <rect x="16" y="18" width="1" height="1" />
            </g>
          )}

          {/* Mouth — a full beard is the only thing that swallows it */}
          {facialHair !== 'beard' && (
            eyeStyle === 'happy' || eyeStyle === 'sparkle' ? (
              <>
                <rect x="14" y="16" width="4" height="1" fill="#7f1d1d" />
                <rect x="15" y="17" width="2" height="1" fill="#7f1d1d" />
              </>
            ) : (
              <rect x="14" y="16" width="4" height="1" fill="#991b1b" />
            )
          )}

          {/* Hair — drawn under any headgear that leaves the crown visible */}
          {!coversHair && hairStyle !== 'bald' && (
            <g id="pixel-hair-full">
              {hairStyle === 'spiky' ? (
                <g id="hair-spiky">
                  <rect x="9" y="5" width="14" height="4" fill={hair.base} />
                  <rect x="10" y="3" width="3" height="3" fill={hair.base} />
                  <rect x="14" y="2" width="4" height="4" fill={hair.base} />
                  <rect x="19" y="3" width="3" height="3" fill={hair.base} />
                  <rect x="9" y="5" width="14" height="1" fill={hair.light} />
                  <rect x="8" y="5" width="1" height="5" fill={INK} />
                  <rect x="23" y="5" width="1" height="5" fill={INK} />
                  <rect x="13" y="1" width="6" height="1" fill={INK} />
                </g>
              ) : hairStyle === 'ponytail' ? (
                <g id="hair-ponytail">
                  <rect x="9" y="4" width="14" height="5" fill={hair.base} />
                  <rect x="10" y="4" width="12" height="1" fill={hair.light} />
                  <rect x="23" y="6" width="4" height="7" fill={hair.base} />
                  <rect x="23" y="5" width="2" height="2" fill="#ef4444" /> {/* Hair tie */}
                  <rect x="27" y="6" width="1" height="7" fill={INK} />
                  <rect x="8" y="4" width="1" height="6" fill={INK} />
                  <rect x="9" y="3" width="14" height="1" fill={INK} />
                </g>
              ) : hairStyle === 'afro' ? (
                <g id="hair-afro">
                  <rect x="6" y="2" width="20" height="8" fill={hair.base} />
                  <rect x="5" y="4" width="22" height="6" fill={hair.base} />
                  <rect x="7" y="3" width="18" height="1" fill={hair.light} />
                  <rect x="5" y="2" width="22" height="1" fill={INK} />
                  <rect x="4" y="4" width="1" height="8" fill={INK} />
                  <rect x="27" y="4" width="1" height="8" fill={INK} />
                </g>
              ) : hairStyle === 'bob' ? (
                <g id="hair-bob">
                  {/* Blunt fringe with chin-length curtains */}
                  <rect x="8" y="4" width="16" height="6" fill={hair.base} />
                  <rect x="9" y="4" width="14" height="1" fill={hair.light} />
                  <rect x="7" y="8" width="2" height="9" fill={hair.base} />
                  <rect x="23" y="8" width="2" height="9" fill={hair.base} />
                  <rect x="6" y="8" width="1" height="9" fill={INK} />
                  <rect x="25" y="8" width="1" height="9" fill={INK} />
                  <rect x="8" y="3" width="16" height="1" fill={INK} />
                  <rect x="7" y="17" width="2" height="1" fill={INK} />
                  <rect x="23" y="17" width="2" height="1" fill={INK} />
                </g>
              ) : hairStyle === 'flowing' ? (
                <g id="hair-flowing">
                  {/* Long hair streaming back past the shoulders */}
                  <rect x="8" y="3" width="16" height="6" fill={hair.base} />
                  <rect x="9" y="3" width="14" height="1" fill={hair.light} />
                  <rect x="24" y="6" width="3" height="14" fill={hair.base} />
                  <rect x="5" y="6" width="2" height="10" fill={hair.base} />
                  <rect x="8" y="2" width="16" height="1" fill={INK} />
                  <rect x="27" y="6" width="1" height="14" fill={INK} />
                  <rect x="4" y="6" width="1" height="10" fill={INK} />
                </g>
              ) : hairStyle === 'curly_bun' ? (
                <g id="hair-curly-bun">
                  <rect x="9" y="4" width="14" height="5" fill={hair.base} />
                  <rect x="10" y="4" width="12" height="1" fill={hair.light} />
                  {/* Bun coiled on top */}
                  <rect x="13" y="0" width="6" height="4" fill={hair.base} />
                  <rect x="14" y="0" width="4" height="1" fill={hair.light} />
                  <rect x="12" y="1" width="1" height="3" fill={hair.shadow} />
                  <rect x="19" y="1" width="1" height="3" fill={hair.shadow} />
                  <rect x="8" y="4" width="1" height="6" fill={INK} />
                  <rect x="23" y="4" width="1" height="6" fill={INK} />
                </g>
              ) : hairStyle === 'headband_curls' ? (
                <g id="hair-headband-curls">
                  {/* Curls above and below a fabric band */}
                  <rect x="8" y="3" width="16" height="4" fill={hair.base} />
                  <rect x="9" y="2" width="4" height="2" fill={hair.base} />
                  <rect x="14" y="1" width="4" height="2" fill={hair.base} />
                  <rect x="19" y="2" width="4" height="2" fill={hair.base} />
                  <rect x="8" y="7" width="16" height="2" fill={config.accessoryColor || '#f8fafc'} />
                  <rect x="9" y="7" width="14" height="1" fill="#ffffff" opacity="0.5" />
                  <rect x="8" y="9" width="2" height="4" fill={hair.base} />
                  <rect x="22" y="9" width="2" height="4" fill={hair.base} />
                  <rect x="8" y="6" width="16" height="1" fill={INK} />
                </g>
              ) : hairStyle === 'fade' ? (
                <g id="hair-fade">
                  {/* Volume up top, shaved down the sides */}
                  <rect x="9" y="3" width="14" height="4" fill={hair.base} />
                  <rect x="10" y="3" width="12" height="1" fill={hair.light} />
                  <rect x="9" y="7" width="14" height="1" fill={hair.shadow} />
                  <rect x="8" y="8" width="2" height="3" fill={hair.shadow} opacity="0.55" />
                  <rect x="22" y="8" width="2" height="3" fill={hair.shadow} opacity="0.55" />
                  <rect x="8" y="3" width="1" height="5" fill={INK} />
                  <rect x="23" y="3" width="1" height="5" fill={INK} />
                  <rect x="9" y="2" width="14" height="1" fill={INK} />
                </g>
              ) : hairStyle === 'crew_cut' ? (
                <g id="hair-crew-cut">
                  <rect x="9" y="5" width="14" height="4" fill={hair.base} />
                  <rect x="10" y="5" width="12" height="1" fill={hair.light} />
                  <rect x="8" y="5" width="1" height="5" fill={INK} />
                  <rect x="23" y="5" width="1" height="5" fill={INK} />
                  <rect x="9" y="4" width="14" height="1" fill={INK} />
                </g>
              ) : (
                /* Classic runner crop */
                <g id="hair-crop">
                  <rect x="9" y="4" width="14" height="5" fill={hair.base} />
                  <rect x="10" y="4" width="12" height="1" fill={hair.light} />
                  <rect x="8" y="4" width="1" height="6" fill={INK} />
                  <rect x="23" y="4" width="1" height="6" fill={INK} />
                  <rect x="9" y="3" width="14" height="1" fill={INK} />
                </g>
              )}
            </g>
          )}

          {/* LAYER 7: Headgear */}
          {accessory === 'cap' && (
            <g id="pixel-running-cap">
              {/* Crown */}
              <rect x="9" y="3" width="14" height="6" fill={cap.base} />
              <rect x="10" y="2" width="12" height="2" fill={cap.base} />
              <rect x="11" y="3" width="10" height="1" fill={cap.light} />
              <rect x="15" y="1" width="2" height="1" fill={cap.dark} /> {/* Top button */}

              {/* Curved brim — darker than the crown so the two planes separate.
                  It sits above the brow row so the eyes stay readable. */}
              <rect x="7" y="8" width="18" height="2" fill={cap.shadow} />
              <rect x="8" y="8" width="16" height="1" fill={cap.base} />
              <rect x="8" y="9" width="16" height="1" fill={cap.dark} />

              {/* Outline */}
              <rect x="10" y="1" width="12" height="1" fill={INK} />
              <rect x="8" y="3" width="1" height="5" fill={INK} />
              <rect x="23" y="3" width="1" height="5" fill={INK} />
              <rect x="6" y="8" width="1" height="2" fill={INK} />
              <rect x="25" y="8" width="1" height="2" fill={INK} />
              <rect x="7" y="10" width="18" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'backward_cap' && (
            <g id="pixel-backward-cap">
              <rect x="9" y="3" width="14" height="6" fill={cap.base} />
              <rect x="10" y="2" width="12" height="2" fill={cap.base} />
              <rect x="11" y="3" width="10" height="1" fill={cap.light} />
              {/* Brim pointing back, snap strap over the forehead */}
              <rect x="23" y="5" width="4" height="2" fill={cap.base} />
              <rect x="23" y="5" width="4" height="1" fill={cap.light} />
              <rect x="27" y="5" width="1" height="2" fill={INK} />
              <rect x="10" y="8" width="12" height="1" fill={cap.dark} />
              <rect x="13" y="8" width="6" height="1" fill="#f8fafc" opacity="0.7" />
              <rect x="10" y="1" width="12" height="1" fill={INK} />
              <rect x="8" y="3" width="1" height="6" fill={INK} />
              <rect x="23" y="3" width="1" height="2" fill={INK} />
              <rect x="9" y="9" width="14" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'beanie' && (
            <g id="pixel-beanie">
              <rect x="8" y="3" width="16" height="6" fill={cap.base} />
              <rect x="9" y="3" width="14" height="1" fill={cap.light} />
              {/* Folded brim */}
              <rect x="8" y="7" width="16" height="2" fill={cap.shadow} />
              {/* Bobble */}
              <rect x="14" y="0" width="4" height="3" fill={cap.light} />
              <rect x="8" y="2" width="16" height="1" fill={INK} />
              <rect x="7" y="3" width="1" height="6" fill={INK} />
              <rect x="24" y="3" width="1" height="6" fill={INK} />
              <rect x="8" y="9" width="16" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'visor' && (
            <g id="pixel-visor">
              <rect x="8" y="7" width="16" height="2" fill={cap.base} />
              <rect x="6" y="9" width="20" height="2" fill={cap.base} />
              <rect x="7" y="9" width="18" height="1" fill={cap.light} />
              <rect x="6" y="11" width="20" height="1" fill={INK} />
              <rect x="8" y="6" width="16" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'headband' && (
            <g id="pixel-headband">
              <rect x="8" y="7" width="16" height="3" fill={config.accessoryColor || '#38bdf8'} />
              <rect x="9" y="7" width="14" height="1" fill="#ffffff" opacity="0.6" />
              <rect x="8" y="6" width="16" height="1" fill={INK} />
              <rect x="8" y="10" width="16" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'headphones' && (
            <g id="pixel-headphones">
              {/* Band arcing over the crown */}
              <rect x="9" y="2" width="14" height="2" fill={cap.dark} />
              <rect x="10" y="1" width="12" height="1" fill={cap.base} />
              <rect x="7" y="3" width="2" height="3" fill={cap.dark} />
              <rect x="23" y="3" width="2" height="3" fill={cap.dark} />
              {/* Ear cups with an LED dot */}
              <rect x="6" y="11" width="3" height="5" fill={cap.base} />
              <rect x="23" y="11" width="3" height="5" fill={cap.base} />
              <rect x="6" y="11" width="3" height="1" fill={cap.light} />
              <rect x="23" y="11" width="3" height="1" fill={cap.light} />
              <rect x="7" y="13" width="1" height="1" fill="#22c55e" />
              <rect x="24" y="13" width="1" height="1" fill="#22c55e" />
              <rect x="5" y="11" width="1" height="5" fill={INK} />
              <rect x="26" y="11" width="1" height="5" fill={INK} />
              <rect x="6" y="16" width="3" height="1" fill={INK} />
              <rect x="23" y="16" width="3" height="1" fill={INK} />
            </g>
          )}

          {accessory === 'halo_crown' && (
            <g id="pixel-halo-crown">
              <rect x="10" y="0" width="12" height="2" fill="#facc15" />
              <rect x="9" y="1" width="14" height="1" fill="#fef08a" />
              <rect x="10" y="0" width="12" height="1" fill="#ffffff" />
              <rect x="9" y="2" width="14" height="1" fill="#ca8a04" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
