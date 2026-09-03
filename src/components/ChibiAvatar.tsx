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

  // Determine what accessories / facial items are active
  const hasGlasses = config.eyewear === 'glasses' || (!config.eyewear && true);
  const hasSunglasses = config.eyewear === 'sunglasses' || config.accessoryType === 'sunglasses';
  const hasCap = config.accessoryType === 'cap' || (!config.accessoryType && true);
  const hasVisor = config.accessoryType === 'visor';
  const hasHeadband = config.accessoryType === 'headband';
  const hasCrown = config.accessoryType === 'halo_crown';
  const hasHydrationVest = config.outerwear === 'hydration_vest' || (!config.outerwear && true);
  const hasBeard = config.facialHair === 'beard' || config.facialHair === 'short_beard' || (!config.facialHair && true);
  const hasMustache = config.facialHair === 'mustache';
  const hasStubble = config.facialHair === 'stubble';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 32 44"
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
          <rect x="10" y="32" width="1" height="5" fill="#18181b" />
          <rect x="15" y="32" width="1" height="5" fill="#18181b" />
          <rect x="11" y="34" width="2" height="1" fill={skin.shadow} /> {/* Knee shadow */}

          {/* Right Leg */}
          <rect x="17" y="32" width="4" height="5" fill={skin.base} />
          <rect x="16" y="32" width="1" height="5" fill="#18181b" />
          <rect x="21" y="32" width="1" height="5" fill="#18181b" />
          <rect x="17" y="34" width="2" height="1" fill={skin.shadow} />

          {/* Left Shoe (Trail / Racer) */}
          <g id="left-shoe">
            <rect x="9" y="37" width="6" height="3" fill={shoes.base} />
            <rect x="8" y="38" width="1" height="2" fill={shoes.base} /> {/* Toe cap */}
            <rect x="9" y="37" width="2" height="1" fill={shoes.light} /> {/* Upper highlight */}
            <rect x="9" y="39" width="6" height="1" fill={shoes.midsole} /> {/* Midsole */}
            <rect x="8" y="40" width="7" height="1" fill={shoes.outsole} /> {/* Lugged tread */}
            {/* Outline */}
            <rect x="8" y="37" width="1" height="1" fill="#18181b" />
            <rect x="7" y="38" width="1" height="3" fill="#18181b" />
            <rect x="8" y="41" width="7" height="1" fill="#18181b" />
            <rect x="15" y="37" width="1" height="4" fill="#18181b" />
          </g>

          {/* Right Shoe */}
          <g id="right-shoe">
            <rect x="17" y="37" width="6" height="3" fill={shoes.base} />
            <rect x="23" y="38" width="1" height="2" fill={shoes.base} /> {/* Toe cap */}
            <rect x="17" y="37" width="2" height="1" fill={shoes.light} />
            <rect x="17" y="39" width="6" height="1" fill={shoes.midsole} />
            <rect x="17" y="40" width="7" height="1" fill={shoes.outsole} />
            {/* Outline */}
            <rect x="23" y="37" width="1" height="1" fill="#18181b" />
            <rect x="24" y="38" width="1" height="3" fill="#18181b" />
            <rect x="17" y="41" width="7" height="1" fill="#18181b" />
            <rect x="16" y="37" width="1" height="4" fill="#18181b" />
          </g>
        </g>

        {/* LAYER 2: Running Shorts */}
        <g id="pixel-shorts">
          {/* Main shorts block */}
          <rect x="10" y="28" width="12" height="4" fill={shorts.base} />
          {/* Waistband */}
          <rect x="10" y="27" width="12" height="1" fill={shorts.shadow} />
          {/* Side splits / hem */}
          <rect x="15" y="30" width="2" height="2" fill="#18181b" /> {/* Crotch divider */}
          {/* Outline */}
          <rect x="9" y="27" width="1" height="5" fill="#18181b" />
          <rect x="22" y="27" width="1" height="5" fill="#18181b" />
          <rect x="10" y="32" width="5" height="1" fill="#18181b" />
          <rect x="17" y="32" width="5" height="1" fill="#18181b" />
        </g>

        {/* LAYER 3: Torso, Shirt & Outerwear Vest */}
        <g id="pixel-torso">
          {/* Base Shirt (Purple tech tee / singlet) */}
          <rect x="10" y="20" width="12" height="8" fill={shirt.base} />
          <rect x="11" y="21" width="10" height="1" fill={shirt.light} />

          {/* Outerwear: Running Hydration Vest (Matches screenshot with pockets & flasks!) */}
          {hasHydrationVest && (
            <g id="pixel-hydration-vest">
              {/* Left Vest Strap & Pouch */}
              <rect x="9" y="20" width="4" height="7" fill={vest.base} />
              <rect x="9" y="20" width="1" height="7" fill={vest.shadow} />
              <rect x="10" y="21" width="2" height="1" fill={vest.light} />
              {/* Left flask pocket brown pull tab */}
              <rect x="10" y="23" width="2" height="1" fill={vest.pullTab} />
              <rect x="10" y="24" width="2" height="2" fill={vest.shadow} />

              {/* Right Vest Strap & Pouch */}
              <rect x="19" y="20" width="4" height="7" fill={vest.base} />
              <rect x="22" y="20" width="1" height="7" fill={vest.shadow} />
              <rect x="19" y="21" width="2" height="1" fill={vest.light} />
              {/* Right flask pocket brown pull tab */}
              <rect x="20" y="23" width="2" height="1" fill={vest.pullTab} />
              <rect x="20" y="24" width="2" height="2" fill={vest.shadow} />

              {/* Center Buckle / Chest Clips */}
              <rect x="13" y="22" width="6" height="1" fill="#18181b" />
              <rect x="15" y="22" width="2" height="1" fill="#cbd5e1" /> {/* Clip buckle */}
            </g>
          )}

          {/* Finisher Race Bib Pinned to Chest (if enabled) */}
          {config.hasFinisherBib && (
            <g id="pixel-bib">
              <rect x="13" y="23" width="6" height="4" fill="#ffffff" />
              <rect x="13" y="23" width="6" height="1" fill="#ef4444" />
              <rect x="14" y="25" width="4" height="1" fill="#0f172a" />
              <rect x="12" y="23" width="1" height="4" fill="#18181b" />
              <rect x="19" y="23" width="1" height="4" fill="#18181b" />
            </g>
          )}

          {/* Torso Outlines */}
          <rect x="9" y="19" width="14" height="1" fill="#18181b" />
          <rect x="8" y="20" width="1" height="8" fill="#18181b" />
          <rect x="23" y="20" width="1" height="8" fill="#18181b" />
          <rect x="9" y="28" width="14" height="1" fill="#18181b" />
        </g>

        {/* LAYER 4: Arms & Smartwatch */}
        <g id="pixel-arms">
          {/* Left Arm (with GPS Smartwatch on left wrist!) */}
          <g
            id="left-arm"
            style={{
              transformOrigin: '8px 20px',
              transform: animationState === 'celebrating' ? 'rotate(-130deg)' : animationState === 'running' ? 'rotate(30deg)' : 'none',
              transition: 'transform 0.2s steps(2, jump-none)',
            }}
          >
            {/* Shoulder sleeve */}
            <rect x="7" y="20" width="2" height="2" fill={shirt.base} />
            <rect x="6" y="20" width="1" height="2" fill="#18181b" />
            {/* Skin forearm */}
            <rect x="7" y="22" width="2" height="5" fill={skin.base} />
            <rect x="6" y="22" width="1" height="6" fill="#18181b" />
            <rect x="8" y="27" width="1" height="1" fill="#18181b" />

            {/* GPS Smartwatch on Left Wrist (Matches screenshot!) */}
            {config.hasGpsWatch && (
              <g id="pixel-watch">
                <rect x="6" y="25" width="3" height="2" fill="#18181b" />
                <rect x="7" y="25" width="1" height="1" fill={config.gpsWatchColor || '#22c55e'} />
              </g>
            )}

            {/* Hand */}
            <rect x="7" y="27" width="2" height="2" fill={skin.base} />
            <rect x="7" y="29" width="2" height="1" fill="#18181b" />
          </g>

          {/* Right Arm */}
          <g
            id="right-arm"
            style={{
              transformOrigin: '24px 20px',
              transform: animationState === 'celebrating' ? 'rotate(130deg)' : animationState === 'running' ? 'rotate(-30deg)' : 'none',
              transition: 'transform 0.2s steps(2, jump-none)',
            }}
          >
            <rect x="23" y="20" width="2" height="2" fill={shirt.base} />
            <rect x="25" y="20" width="1" height="2" fill="#18181b" />
            <rect x="23" y="22" width="2" height="5" fill={skin.base} />
            <rect x="25" y="22" width="1" height="6" fill="#18181b" />
            <rect x="23" y="27" width="1" height="1" fill="#18181b" />
            {/* Hand */}
            <rect x="23" y="27" width="2" height="2" fill={skin.base} />
            <rect x="23" y="29" width="2" height="1" fill="#18181b" />
          </g>
        </g>

        {/* LAYER 5: EQUIPPED RACE MEDAL & LANYARD RIBBON */}
        {activeMedal && (
          <g id="pixel-medal">
            {/* Ribbon Straps looping from neck down */}
            {/* Left Strap */}
            <rect x="13" y="19" width="2" height="5" fill={ribbonColors[0] || '#3b82f6'} />
            <rect x="12" y="19" width="1" height="5" fill="#18181b" />
            {/* Right Strap */}
            <rect x="17" y="19" width="2" height="5" fill={ribbonColors[1] || ribbonColors[0] || '#ef4444'} />
            <rect x="19" y="19" width="1" height="5" fill="#18181b" />

            {/* Ribbon Cross / Ring Clasp */}
            <rect x="14" y="23" width="4" height="2" fill={ribbonColors[0] || '#1e1b4b'} />
            <rect x="15" y="24" width="2" height="1" fill="#18181b" />

            {/* Metallic Medal Badge Hanging at Chest */}
            <g id="pixel-pendant">
              {/* Pendant Body */}
              <rect x="14" y="25" width="4" height="4" fill={medalColor.base} />
              <rect x="14" y="25" width="1" height="1" fill={medalColor.highlight} /> {/* Metallic glint */}
              <rect x="17" y="28" width="1" height="1" fill={medalColor.shadow} />
              <rect x="15" y="26" width="2" height="2" fill={medalColor.rim} />
              <rect x="15" y="26" width="1" height="1" fill={medalColor.text} />

              {/* Medal 1px Dark Outline */}
              <rect x="13" y="25" width="1" height="4" fill="#18181b" />
              <rect x="18" y="25" width="1" height="4" fill="#18181b" />
              <rect x="14" y="24" width="4" height="1" fill="#18181b" />
              <rect x="14" y="29" width="4" height="1" fill="#18181b" />

              {/* Sparkle Animation Dot */}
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

        {/* LAYER 6: Head, Face, Hair & Beard */}
        <g id="pixel-head">
          {/* Base Face Skin */}
          <rect x="9" y="8" width="14" height="10" fill={skin.base} />
          <rect x="10" y="18" width="12" height="1" fill={skin.base} />

          {/* Ears (with inner shadow & outline) */}
          {/* Left Ear */}
          <rect x="7" y="12" width="2" height="4" fill={skin.base} />
          <rect x="7" y="13" width="1" height="2" fill="#f43f5e" opacity="0.4" />
          <rect x="6" y="12" width="1" height="4" fill="#18181b" />
          <rect x="7" y="11" width="2" height="1" fill="#18181b" />
          <rect x="7" y="16" width="2" height="1" fill="#18181b" />

          {/* Right Ear */}
          <rect x="23" y="12" width="2" height="4" fill={skin.base} />
          <rect x="24" y="13" width="1" height="2" fill="#f43f5e" opacity="0.4" />
          <rect x="25" y="12" width="1" height="4" fill="#18181b" />
          <rect x="23" y="11" width="2" height="1" fill="#18181b" />
          <rect x="23" y="16" width="2" height="1" fill="#18181b" />

          {/* Hair on sides of face & sideburns */}
          <rect x="8" y="11" width="2" height="4" fill={hair.base} />
          <rect x="22" y="11" width="2" height="4" fill={hair.base} />

          {/* Head 1px Dark Outline */}
          <rect x="8" y="17" width="1" height="2" fill="#18181b" />
          <rect x="23" y="17" width="1" height="2" fill="#18181b" />
          <rect x="9" y="19" width="14" height="1" fill="#18181b" />

          {/* Eyes (Pixel Art Eyes) */}
          {config.eyeStyle === 'determined' || !config.eyeStyle ? (
            <g id="pixel-eyes-determined">
              {/* Eyebrows */}
              <rect x="10" y="10" width="4" height="1" fill="#18181b" />
              <rect x="18" y="10" width="4" height="1" fill="#18181b" />
              {/* Left Eye */}
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill="#18181b" />
              <rect x="12" y="11" width="1" height="1" fill="#ffffff" /> {/* Glint */}
              {/* Right Eye */}
              <rect x="18" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="18" y="12" width="2" height="2" fill="#18181b" />
              <rect x="19" y="11" width="1" height="1" fill="#ffffff" />
            </g>
          ) : config.eyeStyle === 'happy' ? (
            <g id="pixel-eyes-happy">
              {/* Cheerful curved eyes ^ ^ */}
              <rect x="10" y="12" width="1" height="1" fill="#18181b" />
              <rect x="11" y="11" width="2" height="1" fill="#18181b" />
              <rect x="13" y="12" width="1" height="1" fill="#18181b" />
              <rect x="18" y="12" width="1" height="1" fill="#18181b" />
              <rect x="19" y="11" width="2" height="1" fill="#18181b" />
              <rect x="21" y="12" width="1" height="1" fill="#18181b" />
            </g>
          ) : config.eyeStyle === 'wink' ? (
            <g id="pixel-eyes-wink">
              {/* Left open eye, right wink */}
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill="#18181b" />
              <rect x="12" y="11" width="1" height="1" fill="#ffffff" />
              <rect x="18" y="12" width="4" height="1" fill="#18181b" />
            </g>
          ) : (
            <g id="pixel-eyes-sparkle">
              <rect x="11" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="12" y="12" width="2" height="2" fill="#0f172a" />
              <rect x="11" y="11" width="1" height="1" fill="#ffffff" />
              <rect x="18" y="11" width="3" height="3" fill="#ffffff" />
              <rect x="19" y="12" width="2" height="2" fill="#0f172a" />
              <rect x="18" y="11" width="1" height="1" fill="#ffffff" />
            </g>
          )}

          {/* Glasses / Spectacles (Matches reference screenshot with black pixel frame and glint!) */}
          {hasGlasses && (
            <g id="pixel-glasses">
              {/* Left frame box */}
              <rect x="9" y="10" width="6" height="5" fill="none" stroke="#18181b" strokeWidth="1" />
              <rect x="10" y="11" width="1" height="1" fill="#ffffff" opacity="0.8" /> {/* White glint */}
              {/* Right frame box */}
              <rect x="17" y="10" width="6" height="5" fill="none" stroke="#18181b" strokeWidth="1" />
              <rect x="18" y="11" width="1" height="1" fill="#ffffff" opacity="0.8" />
              {/* Center Bridge */}
              <rect x="15" y="12" width="2" height="1" fill="#18181b" />
              {/* Temple stems extending to ears */}
              <rect x="8" y="12" width="1" height="1" fill="#18181b" />
              <rect x="23" y="12" width="1" height="1" fill="#18181b" />
            </g>
          )}

          {/* Sunglasses (if selected) */}
          {hasSunglasses && (
            <g id="pixel-sunglasses">
              <rect x="8" y="10" width="16" height="4" fill="#0f172a" />
              <rect x="9" y="11" width="5" height="2" fill="#f97316" />
              <rect x="18" y="11" width="5" height="2" fill="#f97316" />
              <rect x="10" y="11" width="2" height="1" fill="#ffffff" opacity="0.85" />
              <rect x="19" y="11" width="2" height="1" fill="#ffffff" opacity="0.85" />
            </g>
          )}

          {/* Facial Hair / Beard (Matches reference screenshot with full trimmed beard & mustache!) */}
          {hasBeard && (
            <g id="pixel-beard">
              {/* Mustache */}
              <rect x="12" y="14" width="8" height="2" fill={beardColor.base} />
              <rect x="12" y="14" width="1" height="2" fill="#18181b" />
              <rect x="19" y="14" width="1" height="2" fill="#18181b" />
              {/* Mouth line inside beard */}
              <rect x="14" y="15" width="4" height="1" fill={beardColor.shadow} />
              {/* Chin Beard & Goatee */}
              <rect x="10" y="16" width="12" height="3" fill={beardColor.base} />
              <rect x="11" y="17" width="10" height="2" fill={beardColor.base} />
              <rect x="10" y="18" width="12" height="1" fill={beardColor.shadow} />
              {/* Beard outline */}
              <rect x="9" y="16" width="1" height="3" fill="#18181b" />
              <rect x="22" y="16" width="1" height="3" fill="#18181b" />
              <rect x="10" y="19" width="12" height="1" fill="#18181b" />
            </g>
          )}

          {hasMustache && !hasBeard && (
            <g id="pixel-mustache">
              <rect x="12" y="14" width="8" height="2" fill={beardColor.base} />
              <rect x="13" y="15" width="6" height="1" fill={beardColor.shadow} />
              <rect x="11" y="14" width="1" height="2" fill="#18181b" />
              <rect x="20" y="14" width="1" height="2" fill="#18181b" />
            </g>
          )}

          {hasStubble && !hasBeard && (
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

          {/* Simple mouth if no beard */}
          {!hasBeard && !hasMustache && (
            <rect x="14" y="15" width="4" height="1" fill="#991b1b" />
          )}

          {/* Hairstyle without hat */}
          {!hasCap && !hasVisor && !hasHeadband && !hasCrown && (
            <g id="pixel-hair-full">
              {config.hairStyle === 'spiky' ? (
                <g id="hair-spiky">
                  <rect x="9" y="5" width="14" height="4" fill={hair.base} />
                  <rect x="10" y="3" width="3" height="3" fill={hair.base} />
                  <rect x="14" y="2" width="4" height="4" fill={hair.base} />
                  <rect x="19" y="3" width="3" height="3" fill={hair.base} />
                  <rect x="9" y="5" width="14" height="1" fill={hair.light} />
                  <rect x="8" y="5" width="1" height="5" fill="#18181b" />
                  <rect x="23" y="5" width="1" height="5" fill="#18181b" />
                  <rect x="13" y="1" width="6" height="1" fill="#18181b" />
                </g>
              ) : config.hairStyle === 'ponytail' ? (
                <g id="hair-ponytail">
                  <rect x="9" y="4" width="14" height="5" fill={hair.base} />
                  <rect x="23" y="6" width="4" height="7" fill={hair.base} />
                  <rect x="23" y="5" width="2" height="2" fill="#ef4444" /> {/* Hair tie */}
                  <rect x="27" y="6" width="1" height="7" fill="#18181b" />
                </g>
              ) : config.hairStyle === 'afro' ? (
                <g id="hair-afro">
                  <rect x="6" y="2" width="20" height="8" fill={hair.base} />
                  <rect x="5" y="4" width="22" height="6" fill={hair.base} />
                  <rect x="7" y="3" width="18" height="1" fill={hair.light} />
                  <rect x="5" y="2" width="22" height="1" fill="#18181b" />
                  <rect x="4" y="4" width="1" height="8" fill="#18181b" />
                  <rect x="27" y="4" width="1" height="8" fill="#18181b" />
                </g>
              ) : (
                /* Classic Crop / Crew Cut */
                <g id="hair-crop">
                  <rect x="9" y="4" width="14" height="5" fill={hair.base} />
                  <rect x="10" y="4" width="12" height="1" fill={hair.light} />
                  <rect x="8" y="4" width="1" height="6" fill="#18181b" />
                  <rect x="23" y="4" width="1" height="6" fill="#18181b" />
                  <rect x="9" y="3" width="14" height="1" fill="#18181b" />
                </g>
              )}
            </g>
          )}

          {/* LAYER 7: Running Cap & Headgear (Matches screenshot with purple curved visor!) */}
          {hasCap && (
            <g id="pixel-running-cap">
              {/* Cap Crown / Dome */}
              <rect x="9" y="4" width="14" height="6" fill={cap.base} />
              <rect x="10" y="3" width="12" height="2" fill={cap.base} />
              <rect x="11" y="4" width="10" height="1" fill={cap.light} /> {/* Crown highlight */}
              {/* Center top button */}
              <rect x="15" y="2" width="2" height="1" fill={cap.dark} />

              {/* Curved Visor / Brim sticking out forward */}
              <rect x="7" y="9" width="18" height="2" fill={cap.base} />
              <rect x="8" y="9" width="16" height="1" fill={cap.light} />
              <rect x="8" y="10" width="16" height="1" fill={cap.dark} />

              {/* Shadow cast by visor onto face */}
              <rect x="9" y="10" width="14" height="1" fill="#000000" opacity="0.35" />

              {/* Cap 1px Dark Outline */}
              <rect x="10" y="2" width="12" height="1" fill="#18181b" />
              <rect x="8" y="4" width="1" height="5" fill="#18181b" />
              <rect x="23" y="4" width="1" height="5" fill="#18181b" />
              <rect x="6" y="9" width="1" height="2" fill="#18181b" />
              <rect x="25" y="9" width="1" height="2" fill="#18181b" />
              <rect x="7" y="11" width="18" height="1" fill="#18181b" />
            </g>
          )}

          {hasVisor && (
            <g id="pixel-visor">
              <rect x="8" y="7" width="16" height="2" fill={cap.base} />
              <rect x="6" y="9" width="20" height="2" fill={cap.base} />
              <rect x="7" y="9" width="18" height="1" fill={cap.light} />
              <rect x="6" y="11" width="20" height="1" fill="#18181b" />
            </g>
          )}

          {hasHeadband && (
            <g id="pixel-headband">
              <rect x="8" y="7" width="16" height="3" fill={config.accessoryColor || '#38bdf8'} />
              <rect x="9" y="7" width="14" height="1" fill="#ffffff" opacity="0.6" />
              <rect x="8" y="6" width="16" height="1" fill="#18181b" />
              <rect x="8" y="10" width="16" height="1" fill="#18181b" />
            </g>
          )}

          {hasCrown && (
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
