import React, { useState, useEffect } from 'react';
import { TargetRaceGoal } from '../types';
import { sound } from '../utils/audio';
import {
  Flag,
  Calendar,
  Clock,
  CheckSquare,
  Square,
  AlertCircle,
  Zap,
  Sparkles,
  Settings,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface RaceCountdownWidgetProps {
  initialGoal?: TargetRaceGoal;
  onUpdateGoal?: (goal: TargetRaceGoal) => void;
}

const DEFAULT_GOAL: TargetRaceGoal = {
  id: 'goal-1',
  name: 'World Championship Marathon',
  date: '2026-10-18',
  distanceKm: 42.2,
  distanceType: 'Marathon',
  targetTimeString: '03:45:00',
  targetPace: '5:20 /km',
  notes: 'Focus on disciplined negative split and hydration at every 5km station.',
  checklist: [
    { id: 'c1', label: 'Race Bib & 4 Safety Pins', done: true },
    { id: 'c2', label: 'Carbon Racing Shoes (laced & broken in)', done: true },
    { id: 'c3', label: 'GPS Running Watch (charged 100%)', done: true },
    { id: 'c4', label: '5x Energy Gels + 1 Caffeine Gel for KM 32', done: false },
    { id: 'c5', label: 'Anti-Chafe Balm applied to shoulders/feet', done: false },
    { id: 'c6', label: 'Electrolyte hydration flask mixed', done: false },
    { id: 'c7', label: 'Post-race warm jacket & dry socks', done: false },
  ],
};

export const RaceCountdownWidget: React.FC<RaceCountdownWidgetProps> = ({
  initialGoal = DEFAULT_GOAL,
  onUpdateGoal,
}) => {
  const [goal, setGoal] = useState<TargetRaceGoal>(() => {
    const saved = localStorage.getItem('runner_mate_target_race');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return initialGoal;
  });

  const [isEditing, setIsEditing] = useState(false);
  const [showTaperProtocol, setShowTaperProtocol] = useState(false);

  // Form edit states
  const [editName, setEditName] = useState(goal.name);
  const [editDate, setEditDate] = useState(goal.date);
  const [editTime, setEditTime] = useState(goal.targetTimeString);
  const [editDistance, setEditDistance] = useState(goal.distanceKm);

  // Live countdown timer state
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalSeconds: 0,
  });

  useEffect(() => {
    const calculateTime = () => {
      const targetTime = new Date(`${goal.date}T08:00:00`).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, targetTime - now);
      const totalSeconds = Math.floor(diff / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ days, hours, minutes, seconds, totalSeconds });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [goal.date]);

  const saveGoal = (newGoal: TargetRaceGoal) => {
    setGoal(newGoal);
    localStorage.setItem('runner_mate_target_race', JSON.stringify(newGoal));
    onUpdateGoal?.(newGoal);
  };

  const handleToggleChecklist = (id: string) => {
    sound.playBleep(700);
    const updated = {
      ...goal,
      checklist: goal.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    };
    saveGoal(updated);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playBleep(880);

    let distType: TargetRaceGoal['distanceType'] = 'Marathon';
    if (editDistance <= 5.5) distType = '5K';
    else if (editDistance <= 11) distType = '10K';
    else if (editDistance <= 22) distType = 'Half';

    // Calculate pace
    const [h, m, s] = editTime.split(':').map(Number);
    const totSec = (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
    const secPerKm = Math.round(totSec / Math.max(1, editDistance));
    const pm = Math.floor(secPerKm / 60);
    const ps = secPerKm % 60;
    const calcPace = `${pm}:${ps < 10 ? '0' : ''}${ps} /km`;

    const updated: TargetRaceGoal = {
      ...goal,
      name: editName || 'Target Championship Race',
      date: editDate,
      distanceKm: editDistance,
      distanceType: distType,
      targetTimeString: editTime,
      targetPace: calcPace,
    };

    saveGoal(updated);
    setIsEditing(false);
  };

  const completedCount = goal.checklist.filter((i) => i.done).length;
  const checklistPercent = Math.round((completedCount / goal.checklist.length) * 100);

  // Determine Taper Phase
  const daysUntilRace = timeLeft.days;
  let taperStage = 'Peak Training Block';
  let taperAdvice = 'High aerobic volume with targeted weekly tempo efforts. Build durable aerobic stamina.';
  let volumeReduction = '100% Volume';

  if (daysUntilRace <= 7) {
    taperStage = 'Race Week (Sharpening)';
    taperAdvice = 'Volume reduced by 60%. Only short 4km easy runs with 4x100m strides. Prioritize sleep & carb loading (7-8g carbs per kg body weight).';
    volumeReduction = '40% Volume';
  } else if (daysUntilRace <= 14) {
    taperStage = 'Taper Phase 2 (Carb Storage)';
    taperAdvice = 'Volume reduced by 40%. Long run capped at 14-16km. Maintain target race pace strides to preserve neuromuscular muscle memory.';
    volumeReduction = '60% Volume';
  } else if (daysUntilRace <= 21) {
    taperStage = 'Taper Phase 1 (Recovery)';
    taperAdvice = 'Volume reduced by 20-25%. Begin muscle repair. Increase daily hydration with mineral electrolytes.';
    volumeReduction = '75-80% Volume';
  }

  return (
    <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl space-y-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER WITH EDIT BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <span className="font-pixel text-[10px] text-amber-400">TARGET RACE ENGINE</span>
            <h3 className="text-base font-extrabold text-neutral-100 flex items-center gap-2">
              <span>{goal.name}</span>
              <span className="text-xs text-amber-400 font-mono-runner bg-amber-950/70 border border-amber-800/60 px-2 py-0.5 rounded-full">
                {goal.distanceType} ({goal.distanceKm} km)
              </span>
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => { sound.playBleep(600); setIsEditing(!isEditing); }}
          className="py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Settings className="w-3.5 h-3.5 text-amber-400" />
          <span>{isEditing ? 'Cancel Edit' : 'Edit Target Race'}</span>
        </button>
      </div>

      {/* EDIT MODAL / FORM */}
      {isEditing && (
        <form onSubmit={handleSaveEdit} className="p-4 bg-neutral-950 rounded-2xl border border-amber-500/30 space-y-3 animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] font-bold text-neutral-400 uppercase">Race Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 focus:outline-none focus:border-amber-400"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-neutral-400 uppercase">Race Date</label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 focus:outline-none focus:border-amber-400"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-neutral-400 uppercase">Distance (KM)</label>
              <input
                type="number"
                step="0.1"
                value={editDistance}
                onChange={(e) => setEditDistance(parseFloat(e.target.value) || 42.2)}
                className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 font-mono-runner focus:outline-none focus:border-amber-400"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-neutral-400 uppercase">Goal Time (HH:MM:SS)</label>
              <input
                type="text"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                placeholder="03:45:00"
                className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-100 font-mono-runner focus:outline-none focus:border-amber-400"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="py-1.5 px-3 bg-neutral-800 text-neutral-300 text-xs rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-1.5 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-lg cursor-pointer"
            >
              Save Race Goal
            </button>
          </div>
        </form>
      )}

      {/* RETRO 16-BIT DIGITAL COUNTDOWN TIMER */}
      <div className="bg-neutral-950 p-5 rounded-2xl border border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left: Digital Clock Blocks */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center w-full md:w-auto">
          {[
            { label: 'DAYS', val: timeLeft.days },
            { label: 'HOURS', val: timeLeft.hours },
            { label: 'MINUTES', val: timeLeft.minutes },
            { label: 'SECONDS', val: timeLeft.seconds },
          ].map((c) => (
            <div
              key={c.label}
              className="bg-neutral-900/90 border border-neutral-800 p-3 sm:px-5 rounded-2xl shadow-inner min-w-[65px] sm:min-w-[85px]"
            >
              <div className="text-2xl sm:text-4xl font-black text-amber-400 font-mono-runner tracking-wider">
                {String(c.val).padStart(2, '0')}
              </div>
              <div className="text-[10px] text-neutral-500 uppercase font-bold tracking-widest mt-1">
                {c.label}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Target Pace & Race Distance */}
        <div className="flex items-center gap-4 bg-neutral-900/60 border border-neutral-800 p-4 rounded-2xl w-full md:w-auto justify-around">
          <div>
            <div className="text-[10px] text-neutral-400 uppercase font-semibold">Goal Finish Time</div>
            <div className="text-lg font-black text-neutral-100 font-mono-runner">
              {goal.targetTimeString}
            </div>
          </div>
          <div className="w-px h-8 bg-neutral-800" />
          <div>
            <div className="text-[10px] text-neutral-400 uppercase font-semibold">Target Race Pace</div>
            <div className="text-lg font-black text-emerald-400 font-mono-runner">
              {goal.targetPace}
            </div>
          </div>
        </div>
      </div>

      {/* ADAPTIVE TAPER PROTOCOL BANNER */}
      <div className="p-4 bg-neutral-950/80 border border-amber-500/30 rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-neutral-200">
              Active Taper Phase: <span className="text-amber-400">{taperStage}</span>
            </span>
            <span className="text-[10px] font-mono-runner bg-neutral-900 border border-neutral-800 text-neutral-400 px-2 py-0.5 rounded-md">
              {volumeReduction}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTaperProtocol(!showTaperProtocol)}
            className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold cursor-pointer"
          >
            <span>{showTaperProtocol ? 'Hide Taper Guide' : 'View Full Taper Plan'}</span>
            {showTaperProtocol ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        <p className="text-xs text-neutral-300 leading-relaxed">
          {taperAdvice}
        </p>

        {showTaperProtocol && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-neutral-800 text-xs animate-fadeIn">
            <div className="bg-neutral-900 p-3 rounded-xl border border-neutral-800">
              <div className="font-bold text-amber-400 mb-1">3 Weeks Out (-25% Volume)</div>
              <p className="text-neutral-400 text-[11px]">
                Maintain cadence. Long run cut from 32km to 24km. Keep race pace strides in Tuesday tempo sessions.
              </p>
            </div>
            <div className="bg-neutral-900 p-3 rounded-xl border border-neutral-800">
              <div className="font-bold text-amber-400 mb-1">2 Weeks Out (-40% Volume)</div>
              <p className="text-neutral-400 text-[11px]">
                Rest & recover. Long run capped at 16km. Glycogen stores replenish; avoid strength lifting or heavy leg strain.
              </p>
            </div>
            <div className="bg-neutral-900 p-3 rounded-xl border border-neutral-800">
              <div className="font-bold text-amber-400 mb-1">Race Week (-60% Volume)</div>
              <p className="text-neutral-400 text-[11px]">
                Carb-load 3 days prior (rice, oats, sweet potatoes). Shakeout run 4km with 4x100m strides 2 days before gun.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* PRE-RACE GEAR PACKING CHECKLIST */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-neutral-200 uppercase tracking-wider">
              Race-Day Gear & Nutrition Checklist
            </h4>
          </div>

          <div className="text-xs font-mono-runner text-neutral-400">
            {completedCount} of {goal.checklist.length} Packed ({checklistPercent}%)
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${checklistPercent}%` }}
          />
        </div>

        {/* Checklist Items */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {goal.checklist.map((item) => (
            <div
              key={item.id}
              onClick={() => handleToggleChecklist(item.id)}
              className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                item.done
                  ? 'bg-neutral-950 border-neutral-800/60 opacity-60'
                  : 'bg-neutral-950/90 border-neutral-800 hover:border-amber-500/50'
              }`}
            >
              {item.done ? (
                <CheckSquare className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-neutral-600 flex-shrink-0" />
              )}
              <span
                className={`text-xs font-medium truncate ${
                  item.done ? 'line-through text-neutral-500' : 'text-neutral-200'
                }`}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
