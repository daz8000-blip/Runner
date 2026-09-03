import React, { useState, useEffect } from 'react';
import {
  RunActivity,
  RaceMedal,
  ChibiAvatarConfig,
  PerformanceAnalysisResult,
  CoachChatMessage,
} from '../types';
import { ChibiAvatar } from './ChibiAvatar';
import { sound } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  TrendingUp,
  Activity,
  Flame,
  Zap,
  Clock,
  Heart,
  Calendar,
  Check,
  AlertTriangle,
  Info,
  MessageSquare,
  Send,
  RefreshCw,
  Target,
  Dumbbell,
  Shield,
  HelpCircle,
  BarChart2,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface PerformanceAnalysisProps {
  activities: RunActivity[];
  medals: RaceMedal[];
  avatar: ChibiAvatarConfig;
  totalDistanceKm: number;
  onNavigateToTracker?: () => void;
}

const PRESET_GOALS = [
  'Improve 10K & Half Marathon Speed',
  'Sub-4 Hour Marathon Breakthrough',
  'Build Strong Aerobic Base & Avoid Injury',
  '5K Speed & High-Cadence Turnover',
  'Mountain & Trail Ultra Endurance',
];

const QUICK_COACH_QUESTIONS = [
  'How should I structure my taper week before race day?',
  'What heart rate zone should I stay in for easy recovery runs?',
  'How do I safely increase my cadence from 165 to 180 SPM?',
  'What is the best fueling and gel strategy for my half marathon?',
];

export const PerformanceAnalysis: React.FC<PerformanceAnalysisProps> = ({
  activities,
  medals,
  avatar,
  totalDistanceKm,
  onNavigateToTracker,
}) => {
  // Goal & profile settings
  const [selectedGoal, setSelectedGoal] = useState(PRESET_GOALS[0]);
  const [experienceLevel, setExperienceLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<PerformanceAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Selected single run inspection
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  // Coach Pixel Chat
  const [chatMessages, setChatMessages] = useState<CoachChatMessage[]>([
    {
      id: 'welcome',
      sender: 'coach',
      text: `Greetings Runner! I'm Coach Pixel. I examine your recorded strides, paces, heart rate, and cadence to build your optimal training pathway. Click "Run Performance Analysis" or ask me any tactical training question below!`,
      timestamp: 'Just now',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isCoachThinking, setIsCoachThinking] = useState(false);

  // Run initial analysis automatically if none exists
  useEffect(() => {
    runPerformanceAnalysis();
  }, [activities.length]);

  const runPerformanceAnalysis = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    sound.playBleep(800);

    try {
      const response = await fetch('/api/gemini/analyze-performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activities,
          medals,
          runnerGoal: selectedGoal,
          experienceLevel,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      setAnalysisResult(data);
      sound.playFanfare();
      confetti({ particleCount: 50, spread: 55, origin: { y: 0.6 } });
    } catch (err: unknown) {
      console.warn('Performance analysis fetch error:', err);
      setAnalysisError('Could not connect to analysis service. Running local heuristics.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendChat = async (questionText?: string) => {
    const q = (questionText || chatInput).trim();
    if (!q || isCoachThinking) return;

    sound.playBleep(620);
    const userMsg: CoachChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: 'Now',
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!questionText) setChatInput('');
    setIsCoachThinking(true);

    try {
      const response = await fetch('/api/gemini/ask-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          runnerContext: {
            totalKm: totalDistanceKm.toFixed(1),
            avgPace: activities[0]?.paceMinKm || '4:55 /km',
            goal: selectedGoal,
            runsCount: activities.length,
            recentRuns: activities.slice(0, 3).map((r) => `${r.title} (${r.distanceKm}km at ${r.paceMinKm})`).join(', '),
          },
        }),
      });

      const data = await response.json();
      sound.playBleep(880);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `coach-${Date.now()}`,
          sender: 'coach',
          text: data.answer || 'Keep up the solid mileage!',
          timestamp: 'Just now',
        },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `coach-${Date.now()}`,
          sender: 'coach',
          text: `Great question! Focus on progressive aerobic overload, keeping 80% of your runs in Zone 2, and ensuring you get 8 hours of sleep for cellular repair!`,
          timestamp: 'Just now',
        },
      ]);
    } finally {
      setIsCoachThinking(false);
    }
  };

  // Compute live averages across activities
  const avgCadence = activities.length > 0
    ? Math.round(activities.reduce((acc, a) => acc + (a.cadenceAvg || 176), 0) / activities.length)
    : 176;

  const avgHeartRate = activities.length > 0
    ? Math.round(activities.reduce((acc, a) => acc + (a.heartRateAvg || 155), 0) / activities.length)
    : 155;

  const selectedRun = activities.find((a) => a.id === selectedRunId) || activities[0] || null;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-fadeIn">
      {/* ================= HERO PERFORMANCE OVERVIEW BANNER ================= */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[480px] h-[480px] bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Chibi Runner Coach Persona */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center bg-neutral-950/80 border border-neutral-800 rounded-2xl p-6 relative">
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="font-pixel text-[10px] text-emerald-400">AI COACH PIXEL</span>
            </div>

            <ChibiAvatar
              config={avatar}
              size={180}
              animationState={isAnalyzing ? 'stretching' : 'idle'}
              showFloorShadow={true}
            />

            <div className="w-full text-center mt-3">
              <span className="text-[11px] font-mono-runner text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                {activities.length} RUNS ANALYZED • {totalDistanceKm.toFixed(1)} KM
              </span>
            </div>
          </div>

          {/* Right: Score, Goal Configuration & Trigger Button */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-pixel text-xs text-amber-400 bg-amber-950/80 border border-amber-800/80 px-2.5 py-1 rounded-md">
                  BIOMETRIC & PACE INTELLIGENCE
                </span>
                <h2 className="text-2xl md:text-3xl font-black text-neutral-100 tracking-tight mt-1">
                  Runner Performance Engine
                </h2>
              </div>

              <button
                type="button"
                onClick={runPerformanceAnalysis}
                disabled={isAnalyzing}
                className="py-2.5 px-5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-black text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50 active:scale-98 uppercase tracking-wider"
              >
                <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                <span>{isAnalyzing ? 'Analyzing Runs...' : 'Re-Analyze Performance'}</span>
              </button>
            </div>

            {/* Goal & Experience Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
              <div className="sm:col-span-8">
                <label className="text-[11px] font-semibold text-neutral-400 block mb-1">Current Runner Objective</label>
                <select
                  value={selectedGoal}
                  onChange={(e) => setSelectedGoal(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-200 rounded-xl px-3 py-2 focus:border-amber-500 focus:outline-none"
                >
                  {PRESET_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="text-[11px] font-semibold text-neutral-400 block mb-1">Experience Level</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as typeof experienceLevel)}
                  className="w-full bg-neutral-950 border border-neutral-700 text-xs text-neutral-200 rounded-xl px-3 py-2 focus:border-amber-500 focus:outline-none"
                >
                  <option value="Beginner">Beginner (1-2 yrs)</option>
                  <option value="Intermediate">Intermediate (3-5 yrs)</option>
                  <option value="Advanced">Advanced (Marathon / Sub-40)</option>
                </select>
              </div>
            </div>

            {/* Overall Score & Fitness Archetype */}
            {analysisResult && (
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-[10px] text-neutral-400 uppercase font-semibold">Aerobic Fitness Index</div>
                  <div className="text-3xl font-black text-amber-400 font-mono-runner flex items-baseline gap-1">
                    {analysisResult.overallScore}
                    <span className="text-xs text-neutral-500 font-normal">/ 100</span>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-neutral-400 uppercase font-semibold">Runner Category</div>
                  <div className="text-sm font-bold text-neutral-100 mt-1">
                    {analysisResult.fitnessCategory}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-neutral-400 uppercase font-semibold">Avg Turnover</div>
                  <div className="text-2xl font-bold text-emerald-400 font-mono-runner">
                    {avgCadence} <span className="text-xs text-neutral-400 font-normal">SPM</span>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-neutral-400 uppercase font-semibold">Heart Rate Baseline</div>
                  <div className="text-2xl font-bold text-rose-400 font-mono-runner">
                    {avgHeartRate} <span className="text-xs text-neutral-400 font-normal">BPM</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Coach Motto / Quote Bar */}
        {analysisResult && (
          <div className="mt-5 p-3.5 bg-neutral-950/70 border border-amber-500/20 rounded-xl flex items-center gap-3">
            <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <p className="text-xs text-amber-200 italic font-medium">
              "{analysisResult.coachMotto}"
            </p>
          </div>
        )}
      </div>

      {/* ================= STRENGTHS VS. AREAS TO IMPROVE ================= */}
      {analysisResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths Card */}
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-4">
            <div className="flex items-center gap-2.5 text-emerald-400 border-b border-neutral-800 pb-3">
              <Check className="w-5 h-5 stroke-[2.5]" />
              <h3 className="text-base font-bold text-neutral-100">Observed Runner Strengths</h3>
            </div>

            <ul className="space-y-3">
              {analysisResult.strengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs text-neutral-300">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                    ✓
                  </span>
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Areas for Growth Card */}
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400 border-b border-neutral-800 pb-3">
              <Target className="w-5 h-5" />
              <h3 className="text-base font-bold text-neutral-100">Tactical Areas to Focus</h3>
            </div>

            <ul className="space-y-3">
              {analysisResult.areasForImprovement.map((area, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs text-neutral-300">
                  <span className="w-5 h-5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                    →
                  </span>
                  <span>{area}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ================= 4 STRUCTURED PERFORMANCE INSIGHTS ================= */}
      {analysisResult && (
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-neutral-100">Biomechanics & Physiological Breakdown</h3>
            </div>
            <span className="text-xs text-neutral-400 font-mono-runner">Sports Science Calibration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analysisResult.insights.map((insight, idx) => {
              const statusColor =
                insight.status === 'positive'
                  ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400'
                  : insight.status === 'warning'
                  ? 'border-rose-500/30 bg-rose-950/20 text-rose-400'
                  : 'border-amber-500/30 bg-amber-950/20 text-amber-400';

              return (
                <div
                  key={idx}
                  className="p-4 bg-neutral-950/80 border border-neutral-800 rounded-2xl space-y-2 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400">
                        {insight.category}
                      </span>
                      <span className={`text-[9px] font-mono-runner uppercase px-2 py-0.5 rounded-full border ${statusColor}`}>
                        {insight.status}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-neutral-200">{insight.title}</h4>
                    <p className="text-[11px] text-neutral-400 leading-relaxed mt-1">{insight.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= RACE PREDICTIONS MATRIX ================= */}
      {analysisResult && (
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-neutral-100">Calculated Race Time Predictions</h3>
            </div>
            <span className="text-xs text-neutral-400">Riegel Sports-Science Formula</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analysisResult.racePredictions.map((pred) => (
              <div
                key={pred.distance}
                className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-xs text-amber-400 font-bold">{pred.distance}</span>
                  <span
                    className={`text-[9px] font-mono-runner px-2 py-0.5 rounded-full ${
                      pred.confidence === 'High'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {pred.confidence}
                  </span>
                </div>

                <div>
                  <div className="text-2xl font-black text-neutral-100 font-mono-runner tracking-tight">
                    {pred.predictedTime}
                  </div>
                  <div className="text-xs text-emerald-400 font-mono-runner">{pred.targetPace}</div>
                </div>

                <p className="text-[10px] text-neutral-400 border-t border-neutral-800/80 pt-2 leading-relaxed">
                  {pred.strategyTip}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 7-DAY TAILORED WORKOUT BLUEPRINT ================= */}
      {analysisResult && (
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-neutral-100">Recommended Weekly Training Blueprint</h3>
            </div>
            <span className="text-xs text-neutral-400 font-mono-runner">
              Goal: {selectedGoal}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analysisResult.weeklyPlan.map((workout, idx) => (
              <div
                key={idx}
                className="p-4 bg-neutral-950/70 border border-neutral-800 hover:border-neutral-700 rounded-2xl space-y-2 flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-amber-400">{workout.day}</span>
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 font-mono-runner px-2 py-0.5 rounded-md">
                      {workout.type}
                    </span>
                  </div>

                  <div className="text-base font-black text-neutral-100 font-mono-runner">
                    {workout.distanceKm} km{' '}
                    <span className="text-xs font-normal text-emerald-400">@ {workout.targetPace}</span>
                  </div>

                  <p className="text-[11px] text-neutral-300 mt-2 leading-relaxed">{workout.description}</p>
                </div>

                <div className="pt-2 border-t border-neutral-800/80 text-[10px] font-mono-runner text-neutral-400">
                  Focus: {workout.focus}
                </div>
              </div>
            ))}
          </div>

          {/* Recovery and Injury Prevention Box */}
          <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-2xl flex items-start gap-3">
            <Shield className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-emerald-300">Coach's Recovery & Durability Protocol</h4>
              <p className="text-xs text-neutral-300 mt-1 leading-relaxed">{analysisResult.recoveryAdvice}</p>
            </div>
          </div>
        </div>
      )}

      {/* ================= INTERACTIVE RUN INSPECTOR ================= */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-neutral-100">Inspect Individual Recorded Runs</h3>
          </div>
          {onNavigateToTracker && (
            <button
              type="button"
              onClick={onNavigateToTracker}
              className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
            >
              <span>View Full Tracker</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {activities.slice(0, 6).map((act) => {
            const isSelected = selectedRun?.id === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedRunId(act.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30'
                    : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
                }`}
              >
                <div className="text-xs font-bold text-neutral-200 truncate">{act.title}</div>
                <div className="text-[11px] font-mono-runner text-amber-400 mt-1">
                  {act.distanceKm} km • {act.paceMinKm}
                </div>
                <div className="text-[10px] text-neutral-400 flex items-center justify-between mt-1">
                  <span>{act.date}</span>
                  <span className="capitalize text-neutral-300">{act.type}</span>
                </div>
              </button>
            );
          })}
        </div>

        {selectedRun && (
          <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-800/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-2">
              <div>
                <h4 className="text-sm font-bold text-neutral-100">{selectedRun.title}</h4>
                <div className="text-xs text-neutral-400 font-mono-runner">
                  Logged on {selectedRun.date} • {selectedRun.distanceKm} km in{' '}
                  {Math.floor(selectedRun.durationSeconds / 60)} minutes
                </div>
              </div>
              <span className="text-xs font-mono-runner text-emerald-400 font-bold bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-800/60">
                Pace: {selectedRun.paceMinKm}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
              <div>
                <span className="text-neutral-500 block text-[10px]">Cadence:</span>
                <span className="font-mono-runner font-bold text-neutral-200">
                  {selectedRun.cadenceAvg || 178} SPM
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[10px]">Avg Heart Rate:</span>
                <span className="font-mono-runner font-bold text-neutral-200">
                  {selectedRun.heartRateAvg || 155} BPM
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[10px]">Calories Burned:</span>
                <span className="font-mono-runner font-bold text-neutral-200">
                  {selectedRun.caloriesBurned || Math.round(selectedRun.distanceKm * 64)} kcal
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[10px]">Runner Feeling:</span>
                <span className="font-mono-runner font-bold capitalize text-amber-400">
                  {selectedRun.feeling || 'Strong'}
                </span>
              </div>
            </div>

            {selectedRun.notes && (
              <div className="text-[11px] text-neutral-300 italic pt-2 border-t border-neutral-800/60">
                "{selectedRun.notes}"
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= ASK COACH PIXEL INTERACTIVE CHAT ================= */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur space-y-5">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-neutral-100">Ask Coach Pixel Anything</h3>
              <p className="text-[11px] text-neutral-400">
                Live interactive coaching advice tailored directly to your recorded runs
              </p>
            </div>
          </div>
          <span className="text-xs bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-full font-mono-runner">
            Gemini 3.8 Sports Intelligence
          </span>
        </div>

        {/* Quick Question Pills */}
        <div>
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">
            Suggested Coaching Inquiries:
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_COACH_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSendChat(q)}
                className="text-[11px] bg-neutral-950 hover:bg-neutral-800 text-neutral-300 hover:text-amber-400 border border-neutral-800 px-3 py-1.5 rounded-xl transition-colors cursor-pointer text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat History Box */}
        <div className="bg-neutral-950/90 border border-neutral-800 rounded-2xl p-4 max-h-[340px] overflow-y-auto space-y-3.5 shadow-inner">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'coach' && (
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-neutral-950 font-black flex items-center justify-center text-sm flex-shrink-0 shadow">
                  🏃
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-amber-500 text-neutral-950 font-medium rounded-tr-none shadow-md'
                    : 'bg-neutral-900 border border-neutral-800 text-neutral-200 rounded-tl-none whitespace-pre-line'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {isCoachThinking && (
            <div className="flex items-center gap-2 text-xs text-amber-400 font-mono-runner animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Coach Pixel is calculating physiological data...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendChat();
            }}
            placeholder="Ask about pacing, intervals, tapering, heart rate zones, recovery..."
            className="flex-1 bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 rounded-xl px-4 py-3 focus:outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={() => handleSendChat()}
            disabled={!chatInput.trim() || isCoachThinking}
            className="py-3 px-5 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask Coach</span>
          </button>
        </div>
      </div>
    </div>
  );
};
