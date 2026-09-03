// Pixel Art Conversion & Rendering Engine for Medals and Sprites

export interface PixelConvertOptions {
  resolution: 16 | 32 | 48 | 64 | 128;
  palette: 'arcade32' | 'gameboy' | 'nes16' | 'vibrant' | 'gold_glory' | 'cyberpunk' | 'natural';
  removeBackground: boolean;
  bgThreshold: number; // 0-100
  outlineThickness: number; // 0, 1, 2
  outlineColor: string;
  contrast: number; // 0.5 - 2.0
  brightness: number; // -50 - 50
}

// Preset retro palettes
const PALETTES = {
  gameboy: [
    [15, 56, 15],
    [48, 98, 48],
    [139, 172, 15],
    [155, 188, 15],
  ],
  nes16: [
    [0, 0, 0],
    [255, 255, 255],
    [228, 0, 88],
    [168, 0, 32],
    [0, 88, 248],
    [0, 168, 0],
    [248, 184, 0],
    [248, 88, 152],
    [184, 248, 24],
    [0, 232, 216],
    [120, 120, 120],
    [188, 188, 188],
    [80, 48, 0],
    [236, 136, 0],
    [104, 68, 252],
    [216, 0, 204],
  ],
  gold_glory: [
    [32, 20, 0],
    [70, 45, 10],
    [140, 95, 20],
    [195, 140, 30],
    [235, 185, 45],
    [255, 220, 90],
    [255, 245, 170],
    [255, 255, 255],
    [200, 30, 30],
    [40, 80, 200],
    [10, 10, 15],
  ],
  cyberpunk: [
    [10, 10, 25],
    [30, 20, 60],
    [255, 0, 128],
    [0, 240, 255],
    [255, 230, 0],
    [140, 0, 255],
    [0, 255, 140],
    [255, 255, 255],
  ],
};

function colorDistanceSq(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  return (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
}

function findNearestColor(r: number, g: number, b: number, palette: number[][]): [number, number, number] {
  let minDistance = Infinity;
  let nearest = palette[0];
  for (const color of palette) {
    const d = colorDistanceSq(r, g, b, color[0], color[1], color[2]);
    if (d < minDistance) {
      minDistance = d;
      nearest = color;
    }
  }
  return [nearest[0], nearest[1], nearest[2]];
}

// Convert uploaded medal image into pixel art sprite via canvas
export async function convertImageToPixelArt(
  imageSrc: string,
  options: PixelConvertOptions
): Promise<{ pixelDataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetRes = options.resolution;
        const lowCanvas = document.createElement('canvas');
        lowCanvas.width = targetRes;
        lowCanvas.height = targetRes;
        const lowCtx = lowCanvas.getContext('2d', { willReadFrequently: true });
        if (!lowCtx) throw new Error('Canvas 2D context not available');

        // Draw image scaled down into low resolution
        lowCtx.imageSmoothingEnabled = true;
        lowCtx.drawImage(img, 0, 0, targetRes, targetRes);

        const imgData = lowCtx.getImageData(0, 0, targetRes, targetRes);
        const data = imgData.data;

        // Determine background corner color for removal if requested
        const cornerR = (data[0] + data[(targetRes - 1) * 4] + data[(targetRes * (targetRes - 1)) * 4]) / 3;
        const cornerG = (data[1] + data[(targetRes - 1) * 4 + 1] + data[(targetRes * (targetRes - 1)) * 4 + 1]) / 3;
        const cornerB = (data[2] + data[(targetRes - 1) * 4 + 2] + data[(targetRes * (targetRes - 1)) * 4 + 2]) / 3;

        const bgThresholdSq = ((options.bgThreshold / 100) * 255) ** 2;

        // Apply contrast, brightness, background removal, and palette quantization
        for (let i = 0; i < data.length; i += 4) {
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];
          let a = data[i + 3];

          if (a < 20) {
            data[i + 3] = 0;
            continue;
          }

          // Background removal check
          if (options.removeBackground) {
            // Distance from corner background color OR high-luminance white backdrop
            const distFromBg = colorDistanceSq(r, g, b, cornerR, cornerG, cornerB);
            const isNearWhite = r > 240 && g > 240 && b > 240;
            if (distFromBg < bgThresholdSq || (options.bgThreshold > 40 && isNearWhite)) {
              data[i + 3] = 0;
              continue;
            }
          }

          // Adjust Brightness & Contrast
          r = Math.min(255, Math.max(0, (r - 128) * options.contrast + 128 + options.brightness));
          g = Math.min(255, Math.max(0, (g - 128) * options.contrast + 128 + options.brightness));
          b = Math.min(255, Math.max(0, (b - 128) * options.contrast + 128 + options.brightness));

          // Palette quantization
          if (options.palette !== 'natural') {
            const pal = PALETTES[options.palette as keyof typeof PALETTES] || PALETTES.nes16;
            const [qr, qg, qb] = findNearestColor(r, g, b, pal);
            data[i] = qr;
            data[i + 1] = qg;
            data[i + 2] = qb;
          } else {
            // Step-quantize natural colors into 32 stepped tones for authentic 16-bit look
            data[i] = Math.round(r / 16) * 16;
            data[i + 1] = Math.round(g / 16) * 16;
            data[i + 2] = Math.round(b / 16) * 16;
          }
        }

        lowCtx.putImageData(imgData, 0, 0);

        // Apply dark pixel outline if enabled
        if (options.outlineThickness > 0) {
          const outlineImgData = lowCtx.getImageData(0, 0, targetRes, targetRes);
          const outData = outlineImgData.data;
          const cloneData = new Uint8ClampedArray(outData);

          const getAlpha = (x: number, y: number) => {
            if (x < 0 || x >= targetRes || y < 0 || y >= targetRes) return 0;
            return cloneData[(y * targetRes + x) * 4 + 3];
          };

          for (let y = 0; y < targetRes; y++) {
            for (let x = 0; x < targetRes; x++) {
              const idx = (y * targetRes + x) * 4;
              if (cloneData[idx + 3] === 0) {
                // If adjacent to a non-transparent pixel, draw outline
                const neighbors = [
                  getAlpha(x + 1, y),
                  getAlpha(x - 1, y),
                  getAlpha(x, y + 1),
                  getAlpha(x, y - 1),
                ];
                if (neighbors.some((alpha) => alpha > 100)) {
                  outData[idx] = 20;
                  outData[idx + 1] = 18;
                  outData[idx + 2] = 25;
                  outData[idx + 3] = 255;
                }
              }
            }
          }
          lowCtx.putImageData(outlineImgData, 0, 0);
        }

        // Render low-res crisp pixel sprite scaled up to 256x256
        const highCanvas = document.createElement('canvas');
        const scaleFactor = Math.max(1, Math.floor(256 / targetRes));
        highCanvas.width = targetRes * scaleFactor;
        highCanvas.height = targetRes * scaleFactor;
        const highCtx = highCanvas.getContext('2d');
        if (!highCtx) throw new Error('Could not get highCanvas context');

        highCtx.imageSmoothingEnabled = false;
        highCtx.drawImage(lowCanvas, 0, 0, highCanvas.width, highCanvas.height);

        resolve({
          pixelDataUrl: highCanvas.toDataURL('image/png'),
          width: highCanvas.width,
          height: highCanvas.height,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (e) => reject(new Error(`Failed to load image for pixel conversion: ${e}`));
    img.src = imageSrc;
  });
}

// Procedurally generate a pixel medal sprite based on medal parameters
export function generateProceduralPixelMedal(params: {
  metalFinish: 'gold' | 'silver' | 'bronze' | 'rose_gold' | 'neon_obsidian' | 'platinum';
  medalShape: 'round' | 'star' | 'shield' | 'hex' | 'heart' | 'octa' | 'custom';
  ribbonColors: string[];
  distanceType: string;
  customIcon?: string;
}): string {
  const canvas = document.createElement('canvas');
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = false;

  // Ribbon definition (drapes from top)
  const ribbonCols = params.ribbonColors.length > 0 ? params.ribbonColors : ['#ef4444', '#ffffff', '#3b82f6'];
  const ribbonWidth = 24;
  const ribbonX = (size - ribbonWidth) / 2;

  // Draw Ribbon stripes
  const stripeWidth = ribbonWidth / ribbonCols.length;
  ribbonCols.forEach((color, i) => {
    ctx.fillStyle = color;
    // Left ribbon fold
    ctx.fillRect(Math.floor(ribbonX + i * stripeWidth), 4, Math.ceil(stripeWidth), 24);
  });

  // Ribbon shadows/creases
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(ribbonX, 22, ribbonWidth, 4);

  // Metal Palettes
  const METAL_SHADES: Record<string, { base: string; highlight: string; shadow: string; rim: string; text: string }> = {
    gold: { base: '#eab308', highlight: '#fef08a', shadow: '#854d0e', rim: '#ca8a04', text: '#713f12' },
    silver: { base: '#cbd5e1', highlight: '#ffffff', shadow: '#64748b', rim: '#94a3b8', text: '#334155' },
    bronze: { base: '#b45309', highlight: '#fdba74', shadow: '#78350f', rim: '#92400e', text: '#451a03' },
    rose_gold: { base: '#fb7185', highlight: '#ffe4e6', shadow: '#be123c', rim: '#f43f5e', text: '#881337' },
    neon_obsidian: { base: '#18181b', highlight: '#a855f7', shadow: '#09090b', rim: '#06b6d4', text: '#22d3ee' },
    platinum: { base: '#e2e8f0', highlight: '#38bdf8', shadow: '#475569', rim: '#94a3b8', text: '#0284c7' },
  };

  const shade = METAL_SHADES[params.metalFinish] || METAL_SHADES.gold;
  const cx = 32;
  const cy = 40;
  const radius = 18;

  // Outer Rim (Pixel Outline)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  if (params.medalShape === 'round' || params.medalShape === 'custom') {
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  } else if (params.medalShape === 'shield') {
    ctx.roundRect(cx - radius - 2, cy - radius - 2, (radius + 2) * 2, (radius + 2) * 2, [4, 4, 16, 16]);
  } else {
    ctx.roundRect(cx - radius - 2, cy - radius - 2, (radius + 2) * 2, (radius + 2) * 2, 8);
  }
  ctx.fill();

  // Medal Body
  ctx.fillStyle = shade.base;
  ctx.beginPath();
  if (params.medalShape === 'shield') {
    ctx.roundRect(cx - radius, cy - radius, radius * 2, radius * 2, [3, 3, 14, 14]);
  } else {
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  }
  ctx.fill();

  // Top-left Highlight
  ctx.fillStyle = shade.highlight;
  ctx.beginPath();
  ctx.arc(cx - 3, cy - 3, radius - 3, Math.PI * 1.0, Math.PI * 1.7);
  ctx.lineWidth = 3;
  ctx.strokeStyle = shade.highlight;
  ctx.stroke();

  // Bottom-right Shadow Rim
  ctx.strokeStyle = shade.shadow;
  ctx.beginPath();
  ctx.arc(cx + 1, cy + 1, radius - 2, Math.PI * 0.1, Math.PI * 0.75);
  ctx.stroke();

  // Center Inner Ring
  ctx.fillStyle = shade.rim;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  // Embossed Distance / Icon
  ctx.fillStyle = shade.text;
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = params.distanceType === 'Marathon' ? '42K' : params.distanceType === 'Half' ? '21K' : params.distanceType === 'Ultra' ? '50K' : params.distanceType;
  ctx.fillText(label, cx, cy);

  // Sparkle pixel glint
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 10, cy - 10, 2, 2);
  ctx.fillRect(cx - 9, cy - 11, 1, 4);
  ctx.fillRect(cx - 11, cy - 9, 4, 1);

  // Scale up crisp to 256x256
  const scaled = document.createElement('canvas');
  scaled.width = 256;
  scaled.height = 256;
  const sCtx = scaled.getContext('2d');
  if (sCtx) {
    sCtx.imageSmoothingEnabled = false;
    sCtx.drawImage(canvas, 0, 0, 256, 256);
    return scaled.toDataURL('image/png');
  }

  return canvas.toDataURL('image/png');
}

// Built-in realistic sample race medals for 1-click test drive
export const SAMPLE_RACE_MEDALS = [
  {
    id: 'sample-boston',
    raceName: 'Boston Historic Marathon',
    raceDate: '2025-04-21',
    distanceKm: 42.195,
    distanceType: 'Marathon' as const,
    finishTimeSeconds: 12420, // 3:27:00
    paceMinKm: '4:54 /km',
    elevationGainM: 380,
    metalFinish: 'gold' as const,
    medalShape: 'round' as const,
    ribbonColors: ['#1d4ed8', '#facc15', '#1d4ed8'],
    customIcon: 'runner' as const,
    location: 'Boston, MA, USA',
    weather: '14°C, Crisp Spring Morning',
    shoeUsed: 'Nike Vaporfly 3',
    notes: 'Heartbreak hill conquered! Felt in the zone the entire back half. Best marathon experience to date.',
    originalPhotoUrl: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600&auto=format&fit=crop&q=80',
    splits: [
      { km: 10, splitTime: '00:48:30', pace: '4:51 /km' },
      { km: 21.1, splitTime: '01:42:15', pace: '4:50 /km' },
      { km: 30, splitTime: '02:26:00', pace: '4:53 /km' },
      { km: 42.2, splitTime: '03:27:00', pace: '4:54 /km' },
    ],
    aiReview: 'Masterclass pacing on a challenging undulating course! Negative-split finish shows exceptional aerobic conditioning.',
  },
  {
    id: 'sample-tokyo',
    raceName: 'Tokyo Sakura Half Marathon',
    raceDate: '2025-03-02',
    distanceKm: 21.0975,
    distanceType: 'Half' as const,
    finishTimeSeconds: 5880, // 1:38:00
    paceMinKm: '4:38 /km',
    elevationGainM: 95,
    metalFinish: 'rose_gold' as const,
    medalShape: 'hex' as const,
    ribbonColors: ['#fda4af', '#ffffff', '#e11d48'],
    customIcon: 'sakura' as const,
    location: 'Tokyo, Japan',
    weather: '11°C, Cherry Blossoms in Bloom',
    shoeUsed: 'Asics Metaspeed Sky Paris',
    notes: 'Ran through Shinjuku and Asakusa with crowds cheering non-stop. New Half PR by 3 minutes!',
    originalPhotoUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&auto=format&fit=crop&q=80',
    splits: [
      { km: 5, splitTime: '00:23:10', pace: '4:38 /km' },
      { km: 10, splitTime: '00:46:15', pace: '4:37 /km' },
      { km: 15, splitTime: '01:09:40', pace: '4:39 /km' },
      { km: 21.1, splitTime: '01:38:00', pace: '4:38 /km' },
    ],
    aiReview: 'Clockwork cadence and razor-sharp kilometer splits. Incredible form sustained in the final 5km surge!',
  },
  {
    id: 'sample-utmb',
    raceName: 'Alpine Peak 50K Skyrun',
    raceDate: '2025-08-15',
    distanceKm: 50.0,
    distanceType: 'Ultra' as const,
    finishTimeSeconds: 20520, // 5:42:00
    paceMinKm: '6:50 /km',
    elevationGainM: 2450,
    metalFinish: 'neon_obsidian' as const,
    medalShape: 'shield' as const,
    ribbonColors: ['#0f172a', '#10b981', '#06b6d4'],
    customIcon: 'mountain' as const,
    location: 'Chamonix, France',
    weather: '8°C - 22°C, Mountain Sunshine',
    shoeUsed: 'Hoka Speedgoat 6',
    notes: 'Brutal climbs over 2500m peaks with breathtaking views of the glacier. Heavy legs, massive pride.',
    originalPhotoUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&auto=format&fit=crop&q=80',
    splits: [
      { km: 15, splitTime: '01:35:00', pace: '6:20 /km' },
      { km: 30, splitTime: '03:22:00', pace: '7:08 /km' },
      { km: 45, splitTime: '05:08:00', pace: '6:53 /km' },
      { km: 50, splitTime: '05:42:00', pace: '6:50 /km' },
    ],
    aiReview: 'Heroic endurance feat! Conquered 2,450m of vertical gain with steady grit. You are an ultra powerhouse.',
  },
  {
    id: 'sample-city-10k',
    raceName: 'Midnight City Lights 10K',
    raceDate: '2025-06-28',
    distanceKm: 10.0,
    distanceType: '10K' as const,
    finishTimeSeconds: 2580, // 43:00
    paceMinKm: '4:18 /km',
    elevationGainM: 40,
    metalFinish: 'platinum' as const,
    medalShape: 'star' as const,
    ribbonColors: ['#38bdf8', '#818cf8', '#c084fc'],
    customIcon: 'city' as const,
    location: 'London, UK',
    weather: '18°C, Night Breeze',
    shoeUsed: 'Saucony Endorphin Pro 4',
    notes: 'Electric atmosphere running along the illuminated river banks. Fast flat sprint finish.',
    originalPhotoUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=600&auto=format&fit=crop&q=80',
    splits: [
      { km: 5, splitTime: '00:21:40', pace: '4:20 /km' },
      { km: 10, splitTime: '00:43:00', pace: '4:16 /km' },
    ],
    aiReview: 'Supercharged kick in the last 3 kilometers! Sub-44 minute milestone unlocked in style.',
  },
];
