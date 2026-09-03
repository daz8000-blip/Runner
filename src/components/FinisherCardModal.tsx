import React, { useState, useRef, useEffect } from 'react';
import { ChibiAvatarConfig, RaceMedal, RunActivity } from '../types';
import { sound } from '../utils/audio';
import {
  Download,
  Copy,
  Check,
  Sparkles,
  X,
  Palette,
  Award,
  RefreshCw,
} from 'lucide-react';

interface FinisherCardModalProps {
  avatar: ChibiAvatarConfig;
  medal?: RaceMedal | null;
  activity?: RunActivity | null;
  totalDistanceKm: number;
  onClose: () => void;
}

type CardThemeId = 'gold' | 'neon' | 'gameboy' | 'obsidian';

interface CardTheme {
  id: CardThemeId;
  name: string;
  bgGradStart: string;
  bgGradEnd: string;
  borderColor: string;
  borderAccent: string;
  accentColor: string;
  textColor: string;
  subtextColor: string;
  badgeBg: string;
  podiumColor: string;
}

const CARD_THEMES: CardTheme[] = [
  {
    id: 'gold',
    name: 'Championship Gold',
    bgGradStart: '#17140f',
    bgGradEnd: '#090806',
    borderColor: '#eab308',
    borderAccent: '#ca8a04',
    accentColor: '#fbbf24',
    textColor: '#fef08a',
    subtextColor: '#a3a3a3',
    badgeBg: '#78350f',
    podiumColor: '#ca8a04',
  },
  {
    id: 'neon',
    name: 'Cyberpunk Synth',
    bgGradStart: '#1e1035',
    bgGradEnd: '#090414',
    borderColor: '#c084fc',
    borderAccent: '#06b6d4',
    accentColor: '#38bdf8',
    textColor: '#f5d0fe',
    subtextColor: '#94a3b8',
    badgeBg: '#581c87',
    podiumColor: '#9333ea',
  },
  {
    id: 'gameboy',
    name: 'Retro 8-Bit Handheld',
    bgGradStart: '#2d3b24',
    bgGradEnd: '#13190e',
    borderColor: '#8bac0f',
    borderAccent: '#9bbc0f',
    accentColor: '#9bbc0f',
    textColor: '#8bac0f',
    subtextColor: '#4f681a',
    badgeBg: '#1e2916',
    podiumColor: '#4f681a',
  },
  {
    id: 'obsidian',
    name: 'Stealth Platinum',
    bgGradStart: '#18181b',
    bgGradEnd: '#09090b',
    borderColor: '#e4e4e7',
    borderAccent: '#71717a',
    accentColor: '#38bdf8',
    textColor: '#fafafa',
    subtextColor: '#a1a1aa',
    badgeBg: '#27272a',
    podiumColor: '#3f3f46',
  },
];

export const FinisherCardModal: React.FC<FinisherCardModalProps> = ({
  avatar,
  medal,
  activity,
  totalDistanceKm,
  onClose,
}) => {
  const [activeThemeId, setActiveThemeId] = useState<CardThemeId>('gold');
  const [customTitle, setCustomTitle] = useState(
    medal?.raceName || activity?.title || 'Championship Finisher'
  );
  const [customBib, setCustomBib] = useState(avatar.bibNumber || '777');
  const [copied, setCopied] = useState(false);
  const [isRendering, setIsRendering] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeTheme = CARD_THEMES.find((t) => t.id === activeThemeId) || CARD_THEMES[0];

  // Derived stats
  const distanceStr = medal
    ? `${medal.distanceKm.toFixed(1)} KM`
    : activity
    ? `${activity.distanceKm.toFixed(1)} KM`
    : '42.2 KM';

  const finishTimeStr = medal
    ? `${Math.floor(medal.finishTimeSeconds / 3600)}h ${Math.floor(
        (medal.finishTimeSeconds % 3600) / 60
      )}m ${medal.finishTimeSeconds % 60}s`
    : activity
    ? `${Math.floor(activity.durationSeconds / 60)}m ${activity.durationSeconds % 60}s`
    : '03h 42m 15s';

  const paceStr = medal?.paceMinKm || activity?.paceMinKm || '5:16 /km';
  const cadenceStr = activity?.cadenceAvg ? `${activity.cadenceAvg} SPM` : '178 SPM';
  const eventDate = medal?.raceDate || activity?.date || new Date().toISOString().split('T')[0];

  // Generate Card onto Canvas
  const drawCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsRendering(true);

    const W = 800;
    const H = 1100;
    canvas.width = W;
    canvas.height = H;

    // Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, activeTheme.bgGradStart);
    bgGrad.addColorStop(1, activeTheme.bgGradEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle Retro Scanlines & Sunburst
    ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 2);
    }

    // Outer Beveled 16-Bit Border
    ctx.strokeStyle = activeTheme.borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.strokeStyle = activeTheme.borderAccent;
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // 4 Pixel Corner Rivets
    const corners = [
      [36, 36],
      [W - 48, 36],
      [36, H - 48],
      [W - 48, H - 48],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = activeTheme.accentColor;
      ctx.fillRect(cx, cy, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 3, cy + 3, 4, 4);
    }

    // Top Header Banner
    ctx.fillStyle = activeTheme.badgeBg;
    ctx.fillRect(50, 48, W - 100, 56);
    ctx.strokeStyle = activeTheme.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 48, W - 100, 56);

    ctx.fillStyle = activeTheme.textColor;
    ctx.font = '900 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ RUNNER MATE • OFFICIAL FINISHER CARD ★', W / 2, 75);

    ctx.fillStyle = activeTheme.subtextColor;
    ctx.font = '11px "Courier New", monospace';
    ctx.fillText('ATHLETIC ENDURANCE LEAGUE • VERIFIED CHIP TIMING', W / 2, 94);

    // Main Title
    ctx.fillStyle = activeTheme.textColor;
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(customTitle.toUpperCase(), W / 2, 145);

    ctx.fillStyle = activeTheme.subtextColor;
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText(`EVENT DATE: ${eventDate}  •  BIB #${customBib}`, W / 2, 172);

    // Center Stage: Frame for Chibi Avatar
    const stageX = 70;
    const stageY = 195;
    const stageW = W - 140;
    const stageH = 430;

    // Stage Background
    ctx.fillStyle = '#08080a';
    ctx.fillRect(stageX, stageY, stageW, stageH);
    ctx.strokeStyle = activeTheme.borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(stageX, stageY, stageW, stageH);

    // Retro Sunburst / Perspective Grid in Stage
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1.5;
    for (let x = stageX; x <= stageX + stageW; x += 30) {
      ctx.beginPath();
      ctx.moveTo(stageX + stageW / 2, stageY + 50);
      ctx.lineTo(x, stageY + stageH);
      ctx.stroke();
    }
    for (let y = stageY + 150; y <= stageY + stageH; y += 40) {
      ctx.beginPath();
      ctx.moveTo(stageX, y);
      ctx.lineTo(stageX + stageW, y);
      ctx.stroke();
    }

    // Victory Podium
    const podX = W / 2 - 130;
    const podY = stageY + stageH - 55;
    ctx.fillStyle = activeTheme.podiumColor;
    ctx.fillRect(podX, podY, 260, 45);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('1ST PLACE FINISHER', W / 2, podY + 28);

    // Draw Chibi Avatar from SVG DOM element into an Image
    try {
      const avatarSvg = document.getElementById('chibi-avatar-svg');
      if (avatarSvg) {
        const svgData = new XMLSerializer().serializeToString(avatarSvg);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const blobURL = window.URL.createObjectURL(svgBlob);

        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          img.onload = () => {
            // Draw centered on podium
            ctx.imageSmoothingEnabled = false;
            const size = 320;
            ctx.drawImage(img, W / 2 - size / 2, stageY + 45, size, size);
            window.URL.revokeObjectURL(blobURL);
            resolve(true);
          };
          img.onerror = () => resolve(false);
          img.src = blobURL;
        });
      }
    } catch {
      // Fallback silhouette
      ctx.fillStyle = activeTheme.accentColor;
      ctx.font = '60px sans-serif';
      ctx.fillText('🏃', W / 2, stageY + 230);
    }

    // Draw Medal Sprite if available
    if (medal?.pixelSpriteUrl) {
      try {
        const medalImg = new Image();
        medalImg.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          medalImg.onload = () => {
            ctx.imageSmoothingEnabled = false;
            // Draw in top right corner of stage
            ctx.drawImage(medalImg, stageX + stageW - 90, stageY + 15, 75, 75);
            resolve(true);
          };
          medalImg.onerror = () => resolve(false);
          medalImg.src = medal.pixelSpriteUrl;
        });
      } catch {
        // ignore
      }
    }

    // Distance Ribbon Badge across Stage Bottom
    ctx.fillStyle = activeTheme.borderColor;
    ctx.fillRect(stageX + 30, stageY + stageH - 24, stageW - 60, 32);
    ctx.fillStyle = '#0a0a0c';
    ctx.font = '900 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`★ OFFICIAL FINISHER • ${distanceStr} ★`, W / 2, stageY + stageH - 3);

    // 4 Key Stats Metric Grid
    const statBoxY = 660;
    const statBoxH = 180;
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(50, statBoxY, W - 100, statBoxH);
    ctx.strokeStyle = activeTheme.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(50, statBoxY, W - 100, statBoxH);

    const stats = [
      { label: 'DISTANCE', val: distanceStr, icon: '📍' },
      { label: 'OFFICIAL TIME', val: finishTimeStr, icon: '⏱' },
      { label: 'AVERAGE PACE', val: paceStr, icon: '⚡' },
      { label: 'CADENCE', val: cadenceStr, icon: '👟' },
    ];

    const colW = (W - 100) / 2;
    stats.forEach((s, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 50 + col * colW + colW / 2;
      const cy = statBoxY + row * 85 + 35;

      ctx.fillStyle = activeTheme.subtextColor;
      ctx.font = '11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${s.icon} ${s.label}`, cx, cy);

      ctx.fillStyle = activeTheme.textColor;
      ctx.font = '900 22px "Courier New", monospace';
      ctx.fillText(s.val, cx, cy + 28);
    });

    // Divider line between stat rows
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(70, statBoxY + 88);
    ctx.lineTo(W - 70, statBoxY + 88);
    ctx.stroke();

    // Motivational Quote / Coach Verdict
    const quoteY = 870;
    ctx.fillStyle = activeTheme.badgeBg;
    ctx.fillRect(50, quoteY, W - 100, 75);
    ctx.strokeStyle = activeTheme.borderAccent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(50, quoteY, W - 100, 75);

    ctx.fillStyle = activeTheme.accentColor;
    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('COACH PIXEL RUNNER AUDIT:', 70, quoteY + 26);

    const coachAdvice =
      medal?.aiReview ||
      activity?.notes ||
      'Exceptional cadence discipline and aerobic threshold execution. Keep stacking those miles!';
    ctx.fillStyle = activeTheme.textColor;
    ctx.font = 'italic 12px sans-serif';
    ctx.fillText(`"${coachAdvice.slice(0, 110)}..."`, 70, quoteY + 50);

    // Bottom Authenticity Barcode & Seal
    const botY = 970;
    ctx.fillStyle = '#0a0a0e';
    ctx.fillRect(50, botY, W - 100, 70);

    // Barcode stripes
    ctx.fillStyle = activeTheme.accentColor;
    let bx = 70;
    while (bx < 260) {
      const bw = (bx % 7 === 0 || bx % 11 === 0) ? 5 : 2;
      ctx.fillRect(bx, botY + 15, bw, 35);
      bx += bw + 3;
    }
    ctx.fillStyle = activeTheme.subtextColor;
    ctx.font = '9px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PR-9042-VERIFIED-FINISHER', 70, botY + 62);

    // Seal
    ctx.fillStyle = activeTheme.textColor;
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('OFFICIALLY CERTIFIED BY', W - 70, botY + 30);
    ctx.fillStyle = activeTheme.accentColor;
    ctx.font = '900 15px "Courier New", monospace';
    ctx.fillText('COACH PIXEL ATHLETIC LABS', W - 70, botY + 50);

    setIsRendering(false);
  };

  useEffect(() => {
    drawCard();
  }, [activeThemeId, customTitle, customBib]);

  const handleDownload = () => {
    sound.playFanfare();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `runner-mate-finisher-card-${customTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    sound.playBleep(880);

    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    } catch (err) {
      alert('Could not copy directly to clipboard. Please use the Download PNG button!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-neutral-900 border border-amber-500/40 w-full max-w-4xl max-h-[92vh] rounded-3xl p-6 shadow-2xl overflow-y-auto flex flex-col md:flex-row gap-6 relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center cursor-pointer z-30"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: Canvas Preview */}
        <div className="flex-1 flex flex-col items-center justify-center bg-neutral-950/80 p-4 rounded-2xl border border-neutral-800">
          <div className="relative max-w-[340px] md:max-w-[360px] w-full aspect-[8/11] rounded-xl overflow-hidden shadow-2xl border border-neutral-800">
            <canvas
              ref={canvasRef}
              className="w-full h-full object-contain pixelated"
            />
            {isRendering && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-amber-400 font-pixel text-xs">
                GENERATING PIXEL CARD...
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Customization Controls & Export */}
        <div className="w-full md:w-80 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="font-pixel text-xs text-amber-400">FINISHER TRADING CARD</span>
              </div>
              <h3 className="text-lg font-black text-neutral-100">Export Collector Card</h3>
              <p className="text-xs text-neutral-400">
                16-bit retro trading card generated with your Chibi Runner & finisher stats.
              </p>
            </div>

            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-400" /> Card Frame Theme
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CARD_THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      sound.playBleep(650);
                      setActiveThemeId(th.id);
                    }}
                    className={`py-2 px-3 text-xs font-semibold rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      activeThemeId === th.id
                        ? 'bg-neutral-800 text-amber-300 border-amber-400 ring-1 ring-amber-400/30'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <span>{th.name}</span>
                    {activeThemeId === th.id && <Check className="w-3.5 h-3.5 text-amber-400" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Card Text Customization */}
            <div className="space-y-2.5 bg-neutral-950 p-3.5 rounded-2xl border border-neutral-800">
              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase">Race Event Title</label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase">Runner Bib #</label>
                <input
                  type="text"
                  value={customBib}
                  onChange={(e) => setCustomBib(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 font-mono-runner focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={() => drawCard()}
                className="w-full py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 text-amber-400" />
                <span>Re-render Card</span>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer transition-all active:scale-98"
            >
              <Download className="w-4 h-4" />
              <span>Download High-Res PNG (800x1100)</span>
            </button>

            <button
              type="button"
              onClick={handleCopyImage}
              className="w-full py-2.5 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 border border-neutral-700 cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy Image to Clipboard'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
