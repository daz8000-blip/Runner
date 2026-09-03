import React, { useState, useRef } from 'react';
import { RaceMedal, RaceDistanceType } from '../types';
import {
  convertImageToPixelArt,
  generateProceduralPixelMedal,
  SAMPLE_RACE_MEDALS,
  PixelConvertOptions,
} from '../utils/pixelEngine';
import { sound } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  Upload,
  Camera,
  Sparkles,
  Award,
  Sliders,
  Check,
  RotateCcw,
  ArrowRight,
  Info,
  Clock,
  Compass,
  Zap,
  MapPin,
  Calendar,
  Layers,
} from 'lucide-react';

interface MedalConverterProps {
  onSaveMedal: (medal: RaceMedal, shouldEquip: boolean) => void;
  onCancel?: () => void;
}

export const MedalConverter: React.FC<MedalConverterProps> = ({
  onSaveMedal,
  onCancel,
}) => {
  // Step state: 1: Upload, 2: Convert & Fine-tune, 3: Details & Save
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Original photo data
  const [uploadedImageSrc, setUploadedImageSrc] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState<string>('');

  // Pixel output
  const [pixelSpriteUrl, setPixelSpriteUrl] = useState<string | null>(null);

  // Pixel Conversion controls
  const [convertOptions, setConvertOptions] = useState<PixelConvertOptions>({
    resolution: 48,
    palette: 'arcade32',
    removeBackground: true,
    bgThreshold: 35,
    outlineThickness: 1,
    outlineColor: '#0f172a',
    contrast: 1.2,
    brightness: 10,
  });

  // Race Metadata fields
  const [raceName, setRaceName] = useState('My Finisher Race');
  const [raceDate, setRaceDate] = useState(new Date().toISOString().split('T')[0]);
  const [distanceKm, setDistanceKm] = useState<number>(21.1);
  const [distanceType, setDistanceType] = useState<RaceDistanceType>('Half');
  const [hours, setHours] = useState('01');
  const [minutes, setMinutes] = useState('45');
  const [seconds, setSeconds] = useState('00');
  const [elevationGain, setElevationGain] = useState<number>(120);
  const [location, setLocation] = useState('City Center');
  const [shoeUsed, setShoeUsed] = useState('Nike Vaporfly 3');
  const [weather, setWeather] = useState('16°C, Clear Sky');
  const [notes, setNotes] = useState('Felt great throughout! Pushed hard on the final kilometer kick.');
  const [aiReview, setAiReview] = useState<string>('Strong tactical effort! Pacing was spot-on.');
  const [metalFinish, setMetalFinish] = useState<'gold' | 'silver' | 'bronze' | 'rose_gold' | 'neon_obsidian' | 'platinum'>('gold');
  const [medalShape, setMedalShape] = useState<'round' | 'star' | 'shield' | 'hex' | 'heart' | 'octa' | 'custom'>('round');
  const [ribbonColors, setRibbonColors] = useState<string[]>(['#3b82f6', '#ef4444']);

  // Flip comparison toggle
  const [comparisonMode, setComparisonMode] = useState<'split' | 'pixel_only' | 'photo_only'>('split');
  const [equipOnSave, setEquipOnSave] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate Pace (min/km)
  const totalSeconds = (parseInt(hours, 10) || 0) * 3600 + (parseInt(minutes, 10) || 0) * 60 + (parseInt(seconds, 10) || 0);
  const paceSecondsPerKm = distanceKm > 0 ? totalSeconds / distanceKm : 0;
  const paceMin = Math.floor(paceSecondsPerKm / 60);
  const paceSec = Math.floor(paceSecondsPerKm % 60);
  const formattedPace = `${paceMin}:${paceSec < 10 ? '0' : ''}${paceSec} /km`;

  // Handle image file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const processImageFile = (file: File) => {
    sound.playCameraSnap();
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      setUploadedImageSrc(dataUrl);
      setCurrentStep(2);
      await runDualPipeline(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // Load a pre-set realistic sample medal
  const handleSelectSample = async (sample: (typeof SAMPLE_RACE_MEDALS)[0]) => {
    sound.playBleep(720);
    setUploadedImageSrc(sample.originalPhotoUrl);
    setRaceName(sample.raceName);
    setRaceDate(sample.raceDate);
    setDistanceKm(sample.distanceKm);
    setDistanceType(sample.distanceType);
    setMetalFinish(sample.metalFinish);
    setMedalShape(sample.medalShape);
    setRibbonColors(sample.ribbonColors);
    setLocation(sample.location);
    setWeather(sample.weather);
    setShoeUsed(sample.shoeUsed);
    setNotes(sample.notes);
    setAiReview(sample.aiReview);

    const h = Math.floor(sample.finishTimeSeconds / 3600);
    const m = Math.floor((sample.finishTimeSeconds % 3600) / 60);
    const s = sample.finishTimeSeconds % 60;
    setHours(h < 10 ? `0${h}` : `${h}`);
    setMinutes(m < 10 ? `0${m}` : `${m}`);
    setSeconds(s < 10 ? `0${s}` : `${s}`);

    setCurrentStep(2);
    await runDualPipeline(sample.originalPhotoUrl);
  };

  // Run AI Vision Analysis + Canvas Pixelizer
  const runDualPipeline = async (imageSrc: string) => {
    setIsProcessing(true);
    setAiStatusMessage('Synthesizing 32-bit pixel medal sprite...');

    try {
      // 1. Run Algorithmic Pixelizer immediately for instantaneous preview
      const pixelResult = await convertImageToPixelArt(imageSrc, convertOptions);
      setPixelSpriteUrl(pixelResult.pixelDataUrl);

      // 2. Call Gemini AI Server endpoint in background for intelligent metadata extraction
      setAiStatusMessage('Gemini Vision reading medal engravings & ribbon stripes...');
      fetch('/api/gemini/convert-medal-pixel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imageSrc }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.raceName) {
            setRaceName((prev) => (prev === 'My Finisher Race' ? data.raceName : prev));
            if (data.distanceKm) setDistanceKm(data.distanceKm);
            if (data.distanceType) setDistanceType(data.distanceType);
            if (data.medalShape) setMedalShape(data.medalShape);
            if (data.metalFinish) setMetalFinish(data.metalFinish);
            if (data.ribbonColors && data.ribbonColors.length > 0) setRibbonColors(data.ribbonColors);
            if (data.aiCoachRecap) setAiReview(data.aiCoachRecap);
            if (data.location) setLocation((prev) => (prev === 'City Center' ? data.location : prev));
          }
        })
        .catch((err) => {
          console.warn('Gemini vision endpoint fallback:', err);
        })
        .finally(() => {
          setIsProcessing(false);
          setAiStatusMessage('');
        });
    } catch {
      // Procedural fallback if canvas fails
      const fallbackUrl = generateProceduralPixelMedal({
        metalFinish: metalFinish,
        medalShape: medalShape,
        ribbonColors: ribbonColors,
        distanceType: distanceType,
      });
      setPixelSpriteUrl(fallbackUrl);
      setIsProcessing(false);
      setAiStatusMessage('');
    }
  };

  // Re-run pixelizer when sliders change
  const handleRePixelize = async () => {
    if (!uploadedImageSrc) return;
    sound.playBleep(600);
    setIsProcessing(true);
    try {
      const result = await convertImageToPixelArt(uploadedImageSrc, convertOptions);
      setPixelSpriteUrl(result.pixelDataUrl);
    } catch {
      // Fallback
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinishSave = () => {
    sound.playFanfare();
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    const newMedal: RaceMedal = {
      id: `medal-${Date.now()}`,
      raceName: raceName || 'Race Finisher',
      raceDate: raceDate,
      distanceKm: distanceKm,
      distanceType: distanceType,
      finishTimeSeconds: totalSeconds,
      paceMinKm: formattedPace,
      elevationGainM: elevationGain,
      originalPhotoUrl: uploadedImageSrc || undefined,
      pixelSpriteUrl: pixelSpriteUrl || generateProceduralPixelMedal({ metalFinish, medalShape, ribbonColors, distanceType }),
      ribbonColors: ribbonColors,
      medalShape: medalShape,
      metalFinish: metalFinish,
      customIcon: 'runner',
      location: location,
      weather: weather,
      shoeUsed: shoeUsed,
      notes: notes,
      aiReview: aiReview,
      roomSlotIndex: 0,
    };

    onSaveMedal(newMedal, equipOnSave);
  };

  return (
    <div className="w-full max-w-5xl mx-auto bg-neutral-900/95 border border-neutral-800 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* STEPPER HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-pixel text-xs text-amber-400 bg-amber-950/70 border border-amber-800 px-2.5 py-1 rounded-md">
              MEDAL TO PIXEL PIPELINE
            </span>
            <span className="text-xs text-neutral-400 font-mono-runner">Step {currentStep} of 3</span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold text-neutral-100 mt-1">
            {currentStep === 1 && 'Upload Real Race Medal'}
            {currentStep === 2 && 'Convert & Fine-tune Pixel Sprite'}
            {currentStep === 3 && 'Log Race Stats & Hang on Wall'}
          </h2>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`h-2 rounded-full transition-all ${
                currentStep === step ? 'w-8 bg-amber-500' : currentStep > step ? 'w-4 bg-emerald-500' : 'w-4 bg-neutral-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* ================= STEP 1: UPLOAD OR SELECT SAMPLE ================= */}
      {currentStep === 1 && (
        <div className="space-y-8 animate-fadeIn">
          {/* DRAG & DROP ZONE */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-neutral-700 hover:border-amber-500/80 bg-neutral-950/60 hover:bg-neutral-950/90 rounded-2xl p-8 md:p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all group relative"
          >
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8" />
            </div>

            <h3 className="text-base font-bold text-neutral-100 mb-1">
              Drop your physical medal photo here
            </h3>
            <p className="text-xs text-neutral-400 max-w-sm mb-4">
              Snap a photo of your 5K, 10K, Half Marathon, Marathon, or Ultra medal. Our AI pipeline will turn it into a 32-bit pixel sprite.
            </p>

            <button
              type="button"
              className="py-2.5 px-5 bg-amber-500 group-hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-amber-500/20"
            >
              <Camera className="w-4 h-4" />
              <span>Browse Photo or Take Picture</span>
            </button>
          </div>

          {/* SAMPLE TEST MEDALS */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Or Test Drive With a Real Finisher Medal</span>
              </div>
              <span className="text-[11px] text-neutral-500">Instant 1-Click Load</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {SAMPLE_RACE_MEDALS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className="p-3 rounded-2xl border border-neutral-800 bg-neutral-950/60 hover:bg-neutral-900 hover:border-amber-500/50 transition-all text-left group flex flex-col justify-between cursor-pointer"
                >
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden mb-2.5 bg-neutral-900">
                    <img
                      src={sample.originalPhotoUrl}
                      alt={sample.raceName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 right-2 bg-neutral-950/80 backdrop-blur text-amber-400 text-[10px] font-bold font-mono-runner px-2 py-0.5 rounded-md border border-neutral-800">
                      {sample.distanceType}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-neutral-200 group-hover:text-amber-300 transition-colors line-clamp-1">
                      {sample.raceName}
                    </h4>
                    <p className="text-[11px] text-neutral-400 font-mono-runner mt-0.5">
                      {sample.paceMinKm} • {sample.location}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 2: CONVERT & FINE-TUNE SPRITE ================= */}
      {currentStep === 2 && (
        <div className="space-y-6 animate-fadeIn">
          {/* Side-by-Side Live Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left: Original Photo */}
            <div className="md:col-span-5 flex flex-col items-center bg-neutral-950/80 border border-neutral-800 rounded-2xl p-4">
              <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-400" />
                <span>Original Physical Medal</span>
              </div>
              <div className="w-full aspect-square max-w-[260px] rounded-xl overflow-hidden bg-black/40 border border-neutral-800 flex items-center justify-center">
                {uploadedImageSrc && (
                  <img
                    src={uploadedImageSrc}
                    alt="Original Medal"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>

            {/* Center Arrow / Loading Indicator */}
            <div className="md:col-span-2 flex flex-col items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2">
                <ArrowRight className="w-5 h-5 hidden md:block" />
                <Sparkles className="w-5 h-5 md:hidden" />
              </div>
              {isProcessing && (
                <div className="text-[10px] text-amber-400 font-mono-runner animate-pulse text-center">
                  {aiStatusMessage || 'Processing...'}
                </div>
              )}
            </div>

            {/* Right: Converted 32-bit Pixel Sprite */}
            <div className="md:col-span-5 flex flex-col items-center bg-neutral-950/80 border border-amber-500/40 rounded-2xl p-4 relative overflow-hidden">
              <div className="absolute inset-0 bg-radial from-amber-500/10 via-transparent to-transparent pointer-events-none" />
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 z-10">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>32-Bit Pixel Medal Sprite</span>
              </div>

              <div className="w-full aspect-square max-w-[260px] rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 flex items-center justify-center p-4 relative z-10">
                {pixelSpriteUrl ? (
                  <img
                    src={pixelSpriteUrl}
                    alt="Pixel Art Medal"
                    className="w-full h-full object-contain pixelated drop-shadow-[0_4px_12px_rgba(234,179,8,0.25)] transition-transform hover:scale-105"
                  />
                ) : (
                  <div className="text-xs text-neutral-500 animate-pulse">Generating sprite...</div>
                )}
              </div>
            </div>
          </div>

          {/* SLIDERS & CONTROLS */}
          <div className="bg-neutral-950/70 border border-neutral-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-200">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span>Fine-Tune Pixel Engine Settings</span>
              </div>
              <button
                type="button"
                onClick={handleRePixelize}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Re-render
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Resolution */}
              <div>
                <label className="text-[11px] font-semibold text-neutral-400 block mb-1.5">
                  Pixel Grid Resolution: {convertOptions.resolution}x{convertOptions.resolution}
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[16, 32, 48, 64].map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => {
                        setConvertOptions((prev) => ({ ...prev, resolution: res as PixelConvertOptions['resolution'] }));
                      }}
                      className={`py-1.5 text-xs font-mono-runner rounded-lg border transition-all ${
                        convertOptions.resolution === res
                          ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-neutral-800'
                      }`}
                    >
                      {res}px
                    </button>
                  ))}
                </div>
              </div>

              {/* Retro Palette */}
              <div>
                <label className="text-[11px] font-semibold text-neutral-400 block mb-1.5">
                  Color Quantizer Palette
                </label>
                <select
                  value={convertOptions.palette}
                  onChange={(e) => {
                    setConvertOptions((prev) => ({ ...prev, palette: e.target.value as PixelConvertOptions['palette'] }));
                  }}
                  className="w-full bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500"
                >
                  <option value="arcade32">Arcade 32-Bit (Recommended)</option>
                  <option value="natural">Natural 32-Step Quantized</option>
                  <option value="gold_glory">Gold Finisher Palette</option>
                  <option value="cyberpunk">Cyberpunk Neon</option>
                  <option value="nes16">NES 16-Color Retro</option>
                  <option value="gameboy">Game Boy Classic 4-Shade</option>
                </select>
              </div>

              {/* Edge Outline */}
              <div>
                <label className="text-[11px] font-semibold text-neutral-400 block mb-1.5">
                  Pixel Edge Outline
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setConvertOptions((prev) => ({ ...prev, outlineThickness: lvl }));
                      }}
                      className={`py-1.5 text-xs font-mono-runner rounded-lg border transition-all ${
                        convertOptions.outlineThickness === lvl
                          ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-neutral-800'
                      }`}
                    >
                      {lvl === 0 ? 'None' : lvl === 1 ? '1px' : '2px Bold'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step Actions */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="py-2.5 px-4 rounded-xl border border-neutral-700 text-neutral-300 text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              Back to Upload
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playBleep(800);
                setCurrentStep(3);
              }}
              className="py-2.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <span>Continue to Race Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: RACE DETAILS & PERSISTENCE ================= */}
      {currentStep === 3 && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Medal Preview Card */}
            <div className="md:col-span-4 bg-neutral-950/80 border border-neutral-800 rounded-2xl p-5 flex flex-col items-center text-center">
              <div className="w-32 h-32 rounded-2xl bg-neutral-900 border border-amber-500/30 p-2 mb-3 shadow-lg flex items-center justify-center">
                {pixelSpriteUrl && (
                  <img src={pixelSpriteUrl} alt="Final Pixel Medal" className="w-full h-full object-contain pixelated" />
                )}
              </div>

              <h4 className="text-sm font-bold text-neutral-100">{raceName}</h4>
              <p className="text-xs text-amber-400 font-mono-runner mt-0.5">
                {distanceType} • {formattedPace}
              </p>
              <div className="text-[11px] text-neutral-500 mt-1">{raceDate}</div>

              {/* AI Coach Summary Card */}
              {aiReview && (
                <div className="mt-4 p-3 bg-amber-950/30 border border-amber-800/40 rounded-xl text-left">
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                    <Sparkles className="w-3 h-3" /> Coach Pixel Analysis
                  </div>
                  <p className="text-xs text-neutral-300 italic leading-relaxed">
                    "{aiReview}"
                  </p>
                </div>
              )}

              {/* Equip toggle */}
              <div className="mt-5 w-full pt-4 border-t border-neutral-800/80 flex items-center justify-between">
                <div className="text-left">
                  <div className="text-xs font-semibold text-neutral-200">Equip to Chibi Avatar</div>
                  <div className="text-[10px] text-neutral-400">Wear around character neck</div>
                </div>
                <button
                  type="button"
                  onClick={() => setEquipOnSave(!equipOnSave)}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    equipOnSave ? 'bg-amber-500 justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <div className="bg-neutral-950 w-4 h-4 rounded-full shadow-md" />
                </button>
              </div>
            </div>

            {/* Right: Metadata Input Form */}
            <div className="md:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Race Name */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Race Name</label>
                  <input
                    type="text"
                    value={raceName}
                    onChange={(e) => setRaceName(e.target.value)}
                    placeholder="e.g. Boston Marathon 2025"
                    className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Race Date */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Race Date</label>
                  <input
                    type="date"
                    value={raceDate}
                    onChange={(e) => setRaceDate(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Distance Category */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Distance Category</label>
                  <select
                    value={distanceType}
                    onChange={(e) => {
                      const type = e.target.value as RaceDistanceType;
                      setDistanceType(type);
                      if (type === '5K') setDistanceKm(5.0);
                      else if (type === '10K') setDistanceKm(10.0);
                      else if (type === 'Half') setDistanceKm(21.0975);
                      else if (type === 'Marathon') setDistanceKm(42.195);
                      else if (type === 'Ultra') setDistanceKm(50.0);
                    }}
                    className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-amber-500"
                  >
                    <option value="5K">5K (5.0 km)</option>
                    <option value="10K">10K (10.0 km)</option>
                    <option value="Half">Half Marathon (21.1 km)</option>
                    <option value="Marathon">Full Marathon (42.2 km)</option>
                    <option value="Ultra">Ultra Marathon (50K+)</option>
                    <option value="Casual">Casual / Custom Run</option>
                  </select>
                </div>

                {/* Exact Finish Time */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Finish Time (HH:MM:SS)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max="99"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="w-14 bg-neutral-950 border border-neutral-700 text-center text-xs text-amber-400 font-mono-runner py-2 rounded-lg"
                      placeholder="01"
                    />
                    <span className="text-neutral-500">:</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      className="w-14 bg-neutral-950 border border-neutral-700 text-center text-xs text-amber-400 font-mono-runner py-2 rounded-lg"
                      placeholder="45"
                    />
                    <span className="text-neutral-500">:</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={seconds}
                      onChange={(e) => setSeconds(e.target.value)}
                      className="w-14 bg-neutral-950 border border-neutral-700 text-center text-xs text-amber-400 font-mono-runner py-2 rounded-lg"
                      placeholder="00"
                    />
                    <div className="text-[11px] text-emerald-400 font-mono-runner ml-auto">
                      = {formattedPace}
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Location / City</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. London, UK"
                    className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Elevation Gain */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Elevation Gain (meters)</label>
                  <input
                    type="number"
                    value={elevationGain}
                    onChange={(e) => setElevationGain(Number(e.target.value))}
                    className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Race Recap / Journal Notes */}
              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  Runner Notes & Memories
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How did the race feel? Any memorable splits, crowd moments, or hills?"
                  className="w-full bg-neutral-950 border border-neutral-700 text-neutral-100 text-xs rounded-xl p-3 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="py-2.5 px-4 rounded-xl border border-neutral-700 text-neutral-300 text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Back to Sprite
            </button>

            <button
              type="button"
              onClick={handleFinishSave}
              className="py-3 px-8 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs flex items-center gap-2 shadow-xl shadow-amber-500/25 cursor-pointer uppercase tracking-wider"
            >
              <Check className="w-4 h-4" />
              <span>Hang Medal in Virtual Trophy Room</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
