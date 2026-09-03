import React, { useState, useEffect, useRef } from 'react';
import { RunActivity, ChibiAvatarConfig, RaceMedal } from '../types';
import { ChibiAvatar } from './ChibiAvatar';
import { HeartRateZonesCard } from './HeartRateZonesCard';
import { FinisherCardModal } from './FinisherCardModal';
import { parseActivityFile, SAMPLE_GPX_CONTENT, SAMPLE_TCX_CONTENT } from '../utils/fileParser';
import { sound } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  Play,
  Pause,
  Square,
  Activity,
  Plus,
  Flame,
  Clock,
  Compass,
  Heart,
  Calendar,
  Zap,
  TrendingUp,
  MapPin,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  MessageSquare,
  Upload,
  FileText,
  FileCheck,
  Download,
  Share2,
} from 'lucide-react';

interface RunTrackerProps {
  activities: RunActivity[];
  onAddActivity: (activity: RunActivity) => void;
  avatar: ChibiAvatarConfig;
  activeMedal: RaceMedal | null;
  totalDistanceKm: number;
  onNavigateToAnalysis?: () => void;
}

export const RunTracker: React.FC<RunTrackerProps> = ({
  activities,
  onAddActivity,
  avatar,
  activeMedal,
  totalDistanceKm,
  onNavigateToAnalysis,
}) => {
  // Live Tracking state
  const [isLiveRunning, setIsLiveRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveDistanceKm, setLiveDistanceKm] = useState(0);
  const [cadence, setCadence] = useState(174);
  const [heartRate, setHeartRate] = useState(148);

  // Manual Log Modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualTitle, setManualTitle] = useState('Morning Easy Run');
  const [manualDistance, setManualDistance] = useState('5.0');
  const [manualMinutes, setManualMinutes] = useState('27');
  const [manualSeconds, setManualSeconds] = useState('30');
  const [manualType, setManualType] = useState<RunActivity['type']>('easy');
  const [manualFeeling, setManualFeeling] = useState<RunActivity['feeling']>('great');
  const [manualNotes, setManualNotes] = useState('Relaxed recovery effort along the riverside trail.');

  // GPX / TCX Activity File Import Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importedPreview, setImportedPreview] = useState<RunActivity | null>(null);

  // Telemetry & Finisher Card Modal State
  const [expandedTelemetryId, setExpandedTelemetryId] = useState<string | null>(null);
  const [finisherCardMedal, setFinisherCardMedal] = useState<RaceMedal | null>(null);

  // AI Coach Feedback State
  const [runCoachFeedback, setRunCoachFeedback] = useState<Record<string, string>>({});
  const [loadingCoachForId, setLoadingCoachForId] = useState<string | null>(null);
  const [completedRunDialog, setCompletedRunDialog] = useState<{
    run: RunActivity;
    coachTip?: string;
  } | null>(null);

  // Timer Ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Live Timer effect
  useEffect(() => {
    if (isLiveRunning && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
        // Simulate approx 5:00/km progression (~0.0033 km per second)
        setLiveDistanceKm((prev) => prev + 0.0033);
        // Fluctuate heart rate and cadence slightly for realism
        setHeartRate((prev) => Math.min(185, Math.max(130, prev + (Math.random() > 0.5 ? 1 : -1))));
        setCadence((prev) => Math.min(182, Math.max(168, prev + (Math.random() > 0.5 ? 1 : -1))));
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isLiveRunning, isPaused]);

  const handleStartLiveRun = () => {
    sound.playBleep(880);
    setIsLiveRunning(true);
    setIsPaused(false);
  };

  const handlePauseResume = () => {
    sound.playBleep(550);
    setIsPaused(!isPaused);
  };

  const fetchCoachAdviceForRun = async (run: RunActivity) => {
    if (runCoachFeedback[run.id]) {
      setRunCoachFeedback((prev) => {
        const next = { ...prev };
        delete next[run.id];
        return next;
      });
      return;
    }

    setLoadingCoachForId(run.id);
    sound.playBleep(700);

    try {
      const res = await fetch('/api/gemini/race-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raceName: run.title,
          distanceKm: run.distanceKm,
          finishTime: `${Math.floor(run.durationSeconds / 60)}m ${run.durationSeconds % 60}s`,
          pace: run.paceMinKm,
          notes: run.notes,
        }),
      });
      const data = await res.json();
      setRunCoachFeedback((prev) => ({
        ...prev,
        [run.id]: data.coachTip || 'Solid pacing and cadence discipline on this session!',
      }));
      sound.playBleep(880);
    } catch (err) {
      setRunCoachFeedback((prev) => ({
        ...prev,
        [run.id]: `Great effort! Maintaining ${run.paceMinKm} over ${run.distanceKm} km builds tremendous aerobic endurance. Keep recovery disciplined!`,
      }));
    } finally {
      setLoadingCoachForId(null);
    }
  };

  const handleFinishLiveRun = async () => {
    sound.playFanfare();
    confetti({ particleCount: 70, spread: 60 });
    setIsLiveRunning(false);
    setIsPaused(false);

    const paceSec = liveDistanceKm > 0 ? elapsedSeconds / liveDistanceKm : 300;
    const pMin = Math.floor(paceSec / 60);
    const pSec = Math.floor(paceSec % 60);

    const newActivity: RunActivity = {
      id: `act-${Date.now()}`,
      title: 'Outdoor Live Run',
      date: new Date().toISOString().split('T')[0],
      distanceKm: parseFloat(liveDistanceKm.toFixed(2)),
      durationSeconds: elapsedSeconds,
      paceMinKm: `${pMin}:${pSec < 10 ? '0' : ''}${pSec} /km`,
      elevationGainM: Math.round(liveDistanceKm * 8),
      caloriesBurned: Math.round(liveDistanceKm * 64),
      heartRateAvg: heartRate,
      cadenceAvg: cadence,
      type: 'tempo',
      feeling: 'great',
      notes: 'Completed live tracked running session with Runner Mate companion.',
    };

    onAddActivity(newActivity);
    setElapsedSeconds(0);
    setLiveDistanceKm(0);

    // Fetch immediate coach tip for the celebration dialog
    try {
      const res = await fetch('/api/gemini/race-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raceName: newActivity.title,
          distanceKm: newActivity.distanceKm,
          finishTime: `${Math.floor(newActivity.durationSeconds / 60)}m ${newActivity.durationSeconds % 60}s`,
          pace: newActivity.paceMinKm,
          notes: newActivity.notes,
        }),
      });
      const data = await res.json();
      setCompletedRunDialog({
        run: newActivity,
        coachTip: data.coachTip || 'Phenomenal effort! Consistency is the secret to marathon-level aerobic endurance.',
      });
    } catch {
      setCompletedRunDialog({
        run: newActivity,
        coachTip: 'Great cadence and pace stability! Be sure to hydrate with electrolytes and get 8 hours of sleep.',
      });
    }
  };

  const handleSaveManualRun = async () => {
    sound.playFanfare();
    const durSec = (parseInt(manualMinutes, 10) || 0) * 60 + (parseInt(manualSeconds, 10) || 0);
    const dist = parseFloat(manualDistance) || 5.0;
    const paceSec = dist > 0 ? durSec / dist : 300;
    const pMin = Math.floor(paceSec / 60);
    const pSec = Math.floor(paceSec % 60);

    const newActivity: RunActivity = {
      id: `act-${Date.now()}`,
      title: manualTitle || 'Logged Run',
      date: new Date().toISOString().split('T')[0],
      distanceKm: dist,
      durationSeconds: durSec,
      paceMinKm: `${pMin}:${pSec < 10 ? '0' : ''}${pSec} /km`,
      elevationGainM: Math.round(dist * 6),
      caloriesBurned: Math.round(dist * 62),
      heartRateAvg: 145,
      type: manualType,
      feeling: manualFeeling,
      notes: manualNotes,
    };

    onAddActivity(newActivity);
    setShowManualModal(false);

    try {
      const res = await fetch('/api/gemini/race-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raceName: newActivity.title,
          distanceKm: newActivity.distanceKm,
          finishTime: `${Math.floor(newActivity.durationSeconds / 60)}m ${newActivity.durationSeconds % 60}s`,
          pace: newActivity.paceMinKm,
          notes: newActivity.notes,
        }),
      });
      const data = await res.json();
      setCompletedRunDialog({
        run: newActivity,
        coachTip: data.coachTip || 'Solid workout logged! Keep stacking those miles.',
      });
    } catch {
      setCompletedRunDialog({
        run: newActivity,
        coachTip: 'Excellent session logged! Your aerobic base is getting stronger with each run.',
      });
    }
  };

  const formatTimer = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    return `${h > 0 ? `${h}:` : ''}${m < 10 && h > 0 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleFileUpload = async (file: File) => {
    setImportStatus('Parsing GPS track, elevations & telemetry...');
    sound.playBleep(700);

    try {
      const text = await file.text();
      const activity = parseActivityFile(text, file.name);
      setImportedPreview(activity);
      setImportStatus(null);
      sound.playFanfare();
    } catch (err: unknown) {
      console.error('File parse failed:', err);
      setImportStatus('Could not parse activity file. Ensure it is a valid .gpx, .tcx, or .fit XML/JSON export.');
    }
  };

  const handleLoadSampleFile = (type: 'gpx' | 'tcx') => {
    sound.playBleep(650);
    const text = type === 'gpx' ? SAMPLE_GPX_CONTENT : SAMPLE_TCX_CONTENT;
    const fileName = type === 'gpx' ? 'Boulder_Skyline_10K.gpx' : 'Berlin_Marathon_Qualifier.tcx';
    const activity = parseActivityFile(text, fileName);
    setImportedPreview(activity);
    setImportStatus(null);
    sound.playFanfare();
  };

  const handleConfirmImport = () => {
    if (!importedPreview) return;
    sound.playFanfare();
    confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
    onAddActivity(importedPreview);
    setShowImportModal(false);
    setImportedPreview(null);
  };

  const handleOpenFinisherCardForRun = (act: RunActivity) => {
    sound.playFanfare();
    const medalFromRun: RaceMedal = {
      id: act.id,
      raceName: act.title,
      raceDate: act.date,
      distanceKm: act.distanceKm,
      distanceType:
        act.distanceKm >= 42
          ? 'Marathon'
          : act.distanceKm >= 21
          ? 'Half'
          : act.distanceKm >= 10
          ? '10K'
          : act.distanceKm >= 5
          ? '5K'
          : 'Casual',
      finishTimeSeconds: act.durationSeconds,
      paceMinKm: act.paceMinKm,
      pixelSpriteUrl: activeMedal?.pixelSpriteUrl || '/medals/pixel_marathon_gold.png',
      notes: act.notes,
      splits: act.splits,
      elevationGainM: act.elevationGainM,
      caloriesBurned: act.caloriesBurned,
      ribbonColors: ['#ef4444', '#f59e0b', '#3b82f6'],
      medalShape: 'round',
      metalFinish: 'gold',
      customIcon: 'runner',
      roomSlotIndex: 0,
    };
    setFinisherCardMedal(medalFromRun);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* ================= LIVE GPS / TREADMILL RUN TRACKER ================= */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Animated Chibi Runner on Live Track */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center bg-neutral-950/80 border border-neutral-800 rounded-2xl p-6 relative overflow-hidden min-h-[260px]">
            {/* Track stripes on ground */}
            <div className="absolute bottom-4 left-0 right-0 h-10 bg-neutral-900 border-y border-neutral-800 flex items-center justify-around overflow-hidden">
              <div className="w-full h-1 bg-amber-500/40 animate-pulse" />
            </div>

            <ChibiAvatar
              config={avatar}
              size={200}
              animationState={isLiveRunning && !isPaused ? 'running' : 'idle'}
              activeMedal={activeMedal}
              showFloorShadow={true}
            />

            {isLiveRunning && (
              <div className="mt-2 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono-runner px-3 py-0.5 rounded-full flex items-center gap-1.5 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>LIVE TRACKING ACTIVE</span>
              </div>
            )}
          </div>

          {/* Right: Live Telemetry & Control Panel */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-pixel text-xs text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2.5 py-1 rounded-md">
                  LIVE RUN SESSION
                </span>
                <h3 className="text-xl font-extrabold text-neutral-100 mt-1">Real-Time Stride & GPS Telemetry</h3>
              </div>

              <div className="flex items-center gap-2">
                {/* Import GPX / TCX Button */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playBleep(700);
                    setShowImportModal(true);
                  }}
                  className="py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Import GPX, TCX, or FIT activity files"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Import GPX / TCX</span>
                </button>

                {/* Log Past Run Button */}
                <button
                  type="button"
                  onClick={() => setShowManualModal(true)}
                  className="py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Log Past Run</span>
                </button>
              </div>
            </div>

            {/* Giant Live Distance & Timer Display */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-neutral-950 p-4 rounded-2xl border border-neutral-800">
              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Distance</div>
                <div className="text-2xl font-black text-amber-400 font-mono-runner">
                  {liveDistanceKm.toFixed(2)} <span className="text-xs text-neutral-400 font-normal">km</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Duration</div>
                <div className="text-2xl font-black text-neutral-100 font-mono-runner">
                  {formatTimer(elapsedSeconds)}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Pace</div>
                <div className="text-xl font-bold text-emerald-400 font-mono-runner">
                  {liveDistanceKm > 0
                    ? `${Math.floor(elapsedSeconds / liveDistanceKm / 60)}:${Math.floor((elapsedSeconds / liveDistanceKm) % 60) < 10 ? '0' : ''}${Math.floor((elapsedSeconds / liveDistanceKm) % 60)}`
                    : '--:--'}{' '}
                  <span className="text-[10px] text-neutral-400">/km</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold flex items-center gap-1">
                  <Heart className="w-3 h-3 text-rose-500" /> Heart Rate
                </div>
                <div className="text-xl font-bold text-rose-400 font-mono-runner">
                  {isLiveRunning ? heartRate : '--'}{' '}
                  <span className="text-[10px] text-neutral-400">bpm</span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3 pt-2">
              {!isLiveRunning ? (
                <button
                  type="button"
                  onClick={handleStartLiveRun}
                  className="flex-1 py-3.5 px-6 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 cursor-pointer transition-transform active:scale-98 uppercase tracking-wider"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Live Run</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePauseResume}
                    className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{isPaused ? 'Resume Run' : 'Pause Run'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFinishLiveRun}
                    className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-rose-600/20"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>Finish & Save Activity</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= ACTIVITY HISTORY & LOG ================= */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-neutral-100">Training Activity Log</h3>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-400 font-mono-runner">
              Total {activities.length} runs logged • {totalDistanceKm.toFixed(1)} km
            </span>

            {onNavigateToAnalysis && (
              <button
                type="button"
                onClick={onNavigateToAnalysis}
                className="py-1.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Performance Coach</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {activities.map((act) => {
            const hasFeedback = Boolean(runCoachFeedback[act.id]);
            const isLoadingCoach = loadingCoachForId === act.id;

            return (
              <div
                key={act.id}
                className="p-4 bg-neutral-950/70 border border-neutral-800/80 hover:border-neutral-700 rounded-2xl flex flex-col gap-3 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-neutral-200">{act.title}</h4>
                      <div className="flex items-center gap-3 text-xs text-neutral-400 font-mono-runner mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-neutral-500" />
                          {act.date}
                        </span>
                        <span className="capitalize text-amber-400 font-semibold">{act.type} run</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-800">
                    <div className="text-left sm:text-right">
                      <div className="text-base font-black text-neutral-100 font-mono-runner">
                        {act.distanceKm.toFixed(1)} km
                      </div>
                      <div className="text-xs text-emerald-400 font-mono-runner">{act.paceMinKm}</div>
                    </div>

                    <div className="text-right min-w-[65px]">
                      <div className="text-xs font-semibold text-neutral-300 font-mono-runner">
                        {Math.floor(act.durationSeconds / 60)} mins
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono-runner">
                        {act.caloriesBurned ? `${act.caloriesBurned} kcal` : ''}
                      </div>
                    </div>

                    {/* HR & Splits Telemetry Expander Button */}
                    <button
                      type="button"
                      onClick={() => {
                        sound.playBleep(600);
                        setExpandedTelemetryId(expandedTelemetryId === act.id ? null : act.id);
                      }}
                      className={`py-1.5 px-2.5 text-[11px] font-bold rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer ${
                        expandedTelemetryId === act.id
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-neutral-900 text-neutral-300 hover:text-rose-400 border-neutral-700 hover:border-rose-500/40'
                      }`}
                      title="View Heart Rate Zones & Kilometer Splits"
                    >
                      <Heart className="w-3 h-3 text-rose-400" />
                      <span>{expandedTelemetryId === act.id ? 'Close Telemetry' : 'HR & Splits'}</span>
                    </button>

                    {/* Finisher Card Generator Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenFinisherCardForRun(act)}
                      className="py-1.5 px-2.5 text-[11px] font-bold rounded-xl border bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/40 flex items-center gap-1.5 transition-all cursor-pointer"
                      title="Generate 16-Bit Trading Finisher Card"
                    >
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span className="hidden sm:inline">Finisher Card</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fetchCoachAdviceForRun(act)}
                      disabled={isLoadingCoach}
                      className={`py-1.5 px-2.5 text-[11px] font-bold rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer ${
                        hasFeedback
                          ? 'bg-amber-500 text-neutral-950 border-amber-400'
                          : 'bg-neutral-900 text-neutral-300 hover:text-amber-400 border-neutral-700 hover:border-amber-500/50'
                      }`}
                      title="Get AI Coach advice on this workout"
                    >
                      <Sparkles className={`w-3 h-3 ${isLoadingCoach ? 'animate-spin' : ''}`} />
                      <span>{isLoadingCoach ? 'Analyzing...' : hasFeedback ? 'Hide Advice' : 'Coach Advice'}</span>
                    </button>
                  </div>
                </div>

                {/* Inline Heart Rate Zones & Kilometer Splits Telemetry */}
                {expandedTelemetryId === act.id && (
                  <div className="mt-2 pt-2 border-t border-neutral-800 animate-fadeIn">
                    <HeartRateZonesCard activity={act} />
                  </div>
                )}

                {/* Inline Coach Pixel Feedback Box */}
                {hasFeedback && (
                  <div className="mt-1 p-3.5 bg-neutral-900/90 border border-amber-500/30 rounded-xl flex items-start gap-3 animate-fadeIn text-xs">
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-neutral-950 font-black flex items-center justify-center text-xs flex-shrink-0">
                      🏃
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-[10px] text-amber-400">COACH PIXEL RUN AUDIT</span>
                        <span className="text-[10px] text-neutral-500 font-mono-runner">Gemini 3.8</span>
                      </div>
                      <p className="text-neutral-200 leading-relaxed">{runCoachFeedback[act.id]}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= MANUAL LOG MODAL ================= */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-700 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h3 className="text-base font-bold text-neutral-100">Log Manual Training Run</h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">Workout Title</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={manualDistance}
                    onChange={(e) => setManualDistance(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 rounded-xl px-3 py-2 font-mono-runner"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">Duration (min : sec)</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={manualMinutes}
                      onChange={(e) => setManualMinutes(e.target.value)}
                      className="w-1/2 bg-neutral-950 border border-neutral-700 text-xs text-center text-neutral-100 rounded-xl py-2 font-mono-runner"
                      placeholder="min"
                    />
                    <input
                      type="number"
                      value={manualSeconds}
                      onChange={(e) => setManualSeconds(e.target.value)}
                      className="w-1/2 bg-neutral-950 border border-neutral-700 text-xs text-center text-neutral-100 rounded-xl py-2 font-mono-runner"
                      placeholder="sec"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">Workout Type</label>
                <select
                  value={manualType}
                  onChange={(e) => setManualType(e.target.value as RunActivity['type'])}
                  className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 rounded-xl px-3 py-2"
                >
                  <option value="easy">Easy Recovery Run</option>
                  <option value="tempo">Tempo / Threshold Run</option>
                  <option value="intervals">Interval Speedwork</option>
                  <option value="long_run">Weekend Long Run</option>
                  <option value="trail">Trail Run</option>
                  <option value="race">Official Race</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 rounded-xl p-3"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="py-2 px-4 text-xs text-neutral-400 hover:text-neutral-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveManualRun}
                className="py-2.5 px-5 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl"
              >
                Save Run
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= COMPLETED RUN COACH CELEBRATION MODAL ================= */}
      {completedRunDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-neutral-900 border border-amber-500/40 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-neutral-950 font-black flex items-center justify-center text-lg shadow-lg shadow-amber-500/20">
                  🏆
                </div>
                <div>
                  <span className="font-pixel text-[10px] text-amber-400">RUN SESSION SAVED!</span>
                  <h3 className="text-lg font-black text-neutral-100">{completedRunDialog.run.title}</h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCompletedRunDialog(null)}
                className="text-neutral-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {/* Run Stats Ribbon */}
            <div className="grid grid-cols-3 gap-3 bg-neutral-950 p-3.5 rounded-2xl border border-neutral-800 text-center">
              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Distance</div>
                <div className="text-xl font-black text-amber-400 font-mono-runner">
                  {completedRunDialog.run.distanceKm} <span className="text-xs text-neutral-400 font-normal">km</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Duration</div>
                <div className="text-xl font-bold text-neutral-100 font-mono-runner">
                  {Math.floor(completedRunDialog.run.durationSeconds / 60)}m {completedRunDialog.run.durationSeconds % 60}s
                </div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-400 uppercase font-semibold">Pace</div>
                <div className="text-xl font-bold text-emerald-400 font-mono-runner">
                  {completedRunDialog.run.paceMinKm}
                </div>
              </div>
            </div>

            {/* Coach Pixel Feedback Banner */}
            <div className="p-4 bg-neutral-950/80 border border-amber-500/30 rounded-2xl space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="font-pixel text-xs text-amber-400">COACH PIXEL'S POST-RUN VERDICT</span>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed">
                {completedRunDialog.coachTip || 'Outstanding cadence discipline and steady pacing throughout this workout.'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              {onNavigateToAnalysis && (
                <button
                  type="button"
                  onClick={() => {
                    setCompletedRunDialog(null);
                    onNavigateToAnalysis();
                  }}
                  className="w-full sm:flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>View Full Performance Engine</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCompletedRunDialog(null)}
                className="w-full sm:w-auto py-3 px-6 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= GPX / TCX ACTIVITY FILE IMPORT MODAL ================= */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-700 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 relative">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-100">Import Workout File</h3>
                  <p className="text-xs text-neutral-400 font-mono-runner">GPX, TCX, Garmin, Apple Watch, Strava exports</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setImportedPreview(null);
                  setImportStatus(null);
                }}
                className="text-neutral-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {/* Drop Zone */}
            {!importedPreview ? (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    isDraggingFile
                      ? 'border-emerald-500 bg-emerald-950/20'
                      : 'border-neutral-700 bg-neutral-950/60 hover:border-emerald-500/50 hover:bg-neutral-950'
                  }`}
                  onClick={() => document.getElementById('gpx-file-input')?.click()}
                >
                  <input
                    id="gpx-file-input"
                    type="file"
                    accept=".gpx,.tcx,.xml,.fit,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                    }}
                  />
                  <FileText className="w-10 h-10 text-emerald-400 mb-2 animate-bounce" />
                  <p className="text-sm font-bold text-neutral-200">
                    Drop your <span className="text-emerald-400">.gpx</span> or <span className="text-emerald-400">.tcx</span> file here
                  </p>
                  <p className="text-xs text-neutral-400 mt-1 font-mono-runner">
                    or click to browse your computer
                  </p>
                </div>

                {importStatus && (
                  <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-amber-400 font-mono-runner text-center animate-pulse">
                    {importStatus}
                  </div>
                )}

                {/* 1-Click Sample File Testing Buttons */}
                <div className="bg-neutral-950 p-3.5 rounded-2xl border border-neutral-800 space-y-2">
                  <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-pixel">
                    TEST WITH SAMPLE GPS FILES:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadSampleFile('gpx')}
                      className="p-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-xl text-left transition-colors cursor-pointer group"
                    >
                      <div className="text-xs font-bold text-neutral-200 group-hover:text-emerald-400 flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Boulder 10K (.GPX)</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono-runner mt-0.5">
                        Elevation + HR telemetry
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLoadSampleFile('tcx')}
                      className="p-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-xl text-left transition-colors cursor-pointer group"
                    >
                      <div className="text-xs font-bold text-neutral-200 group-hover:text-emerald-400 flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-amber-400" />
                        <span>Berlin Marathon (.TCX)</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono-runner mt-0.5">
                        Kilometer splits + HR zones
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Parsed Preview Card */
              <div className="space-y-4">
                <div className="p-4 bg-neutral-950 border border-emerald-500/40 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                    <div>
                      <span className="font-pixel text-[10px] text-emerald-400">PARSED TELEMETRY</span>
                      <h4 className="text-sm font-bold text-neutral-100">{importedPreview.title}</h4>
                    </div>
                    <span className="text-[10px] font-mono-runner text-neutral-400 bg-neutral-900 px-2 py-1 rounded-md border border-neutral-800">
                      {importedPreview.date}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-neutral-900/80 p-2 rounded-xl">
                      <div className="text-[10px] text-neutral-500 uppercase">Distance</div>
                      <div className="text-base font-black text-amber-400 font-mono-runner">
                        {importedPreview.distanceKm.toFixed(2)} km
                      </div>
                    </div>
                    <div className="bg-neutral-900/80 p-2 rounded-xl">
                      <div className="text-[10px] text-neutral-500 uppercase">Duration</div>
                      <div className="text-base font-bold text-neutral-100 font-mono-runner">
                        {Math.floor(importedPreview.durationSeconds / 60)}m {importedPreview.durationSeconds % 60}s
                      </div>
                    </div>
                    <div className="bg-neutral-900/80 p-2 rounded-xl">
                      <div className="text-[10px] text-neutral-500 uppercase">Pace</div>
                      <div className="text-base font-bold text-emerald-400 font-mono-runner">
                        {importedPreview.paceMinKm}
                      </div>
                    </div>
                  </div>

                  {/* Splits & HR Summary */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-neutral-400 font-mono-runner">
                    {importedPreview.splits && (
                      <span className="bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-amber-300">
                        ✓ {importedPreview.splits.length} km splits detected
                      </span>
                    )}
                    {importedPreview.hrZones && (
                      <span className="bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-rose-300">
                        ✓ HR telemetry parsed (avg {importedPreview.hrZones.avgHeartRate} bpm)
                      </span>
                    )}
                    {importedPreview.elevationGainM && (
                      <span className="bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-cyan-300">
                        ✓ +{importedPreview.elevationGainM}m elevation
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setImportedPreview(null)}
                    className="text-xs text-neutral-400 hover:text-neutral-200"
                  >
                    ← Choose another file
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="py-2.5 px-6 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirm & Add to Training Log</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= FINISHER TRADING CARD MODAL ================= */}
      {finisherCardMedal && (
        <FinisherCardModal
          medal={finisherCardMedal}
          avatar={avatar}
          onClose={() => setFinisherCardMedal(null)}
        />
      )}
    </div>
  );
};
