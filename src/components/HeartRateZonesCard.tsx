import React, { useState } from 'react';
import { RunActivity, RaceSplit } from '../types';
import { sound } from '../utils/audio';
import {
  Heart,
  TrendingUp,
  Activity,
  Zap,
  CheckCircle,
  AlertCircle,
  Clock,
  Gauge,
  Info,
} from 'lucide-react';

interface HeartRateZonesCardProps {
  activity?: RunActivity | null;
  activities?: RunActivity[];
}

const ZONE_DEFINITIONS = [
  {
    zone: 'Z1',
    name: 'Active Recovery',
    range: '<68% HRmax (<125 BPM)',
    color: 'bg-blue-500',
    borderColor: 'border-blue-500',
    textColor: 'text-blue-400',
    benefit: 'Clears lactic acid, builds capillary networks, promotes injury-free recovery.',
  },
  {
    zone: 'Z2',
    name: 'Aerobic Base Building',
    range: '69–78% HRmax (126–144 BPM)',
    color: 'bg-emerald-500',
    borderColor: 'border-emerald-500',
    textColor: 'text-emerald-400',
    benefit: 'Maximal fat oxidation & mitochondrial biogenesis. 75-80% of weekly volume should live here!',
  },
  {
    zone: 'Z3',
    name: 'Aerobic Tempo',
    range: '79–87% HRmax (145–160 BPM)',
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    textColor: 'text-amber-400',
    benefit: 'Marathon goal race pace. Develops glycogen efficiency and muscular stamina.',
  },
  {
    zone: 'Z4',
    name: 'Lactate Threshold',
    range: '88–93% HRmax (161–172 BPM)',
    color: 'bg-orange-500',
    borderColor: 'border-orange-500',
    textColor: 'text-orange-400',
    benefit: 'Raises the tipping point before lactate accumulates in the bloodstream.',
  },
  {
    zone: 'Z5',
    name: 'VO2 Max & Anaerobic',
    range: '>94% HRmax (>173 BPM)',
    color: 'bg-rose-500',
    borderColor: 'border-rose-500',
    textColor: 'text-rose-400',
    benefit: 'Expands maximum cardiac stroke volume and neuromuscular turnover speed.',
  },
];

export const HeartRateZonesCard: React.FC<HeartRateZonesCardProps> = ({
  activity,
  activities = [],
}) => {
  const [selectedZone, setSelectedZone] = useState<number | null>(null);

  // Derive zones from current activity or calculate aggregate from all activities
  const zones = activity?.hrZones || {
    z1Percent: 12,
    z2Percent: 54,
    z3Percent: 22,
    z4Percent: 9,
    z5Percent: 3,
  };

  const zonePercentages = [
    zones.z1Percent,
    zones.z2Percent,
    zones.z3Percent,
    zones.z4Percent,
    zones.z5Percent,
  ];

  // Splits Analysis
  const splits = activity?.splits || [];
  const hasSplits = splits.length > 1;

  // Split pace calculations
  let firstHalfPaceSec = 0;
  let secondHalfPaceSec = 0;
  let isNegativeSplit = false;
  let paceDeltaSec = 0;

  if (hasSplits) {
    const half = Math.floor(splits.length / 2);
    const parsePaceToSec = (pStr: string) => {
      const clean = pStr.replace('/km', '').trim();
      const [m, s] = clean.split(':').map(Number);
      return (m || 5) * 60 + (s || 0);
    };

    const firstHalfSecs = splits.slice(0, half).map((s) => parsePaceToSec(s.pace));
    const secondHalfSecs = splits.slice(half).map((s) => parsePaceToSec(s.pace));

    firstHalfPaceSec = Math.round(firstHalfSecs.reduce((a, b) => a + b, 0) / Math.max(1, firstHalfSecs.length));
    secondHalfPaceSec = Math.round(secondHalfSecs.reduce((a, b) => a + b, 0) / Math.max(1, secondHalfSecs.length));

    paceDeltaSec = firstHalfPaceSec - secondHalfPaceSec;
    isNegativeSplit = paceDeltaSec > 2; // Second half is faster
  }

  // Format sec to mm:ss
  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl space-y-6">
      {/* CARD HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Heart className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="font-pixel text-[10px] text-rose-400">CARDIOVASCULAR TELEMETRY</span>
            <h3 className="text-base font-extrabold text-neutral-100">
              5-Zone Heart Rate & Pacing Split Engine
            </h3>
          </div>
        </div>

        {activity && (
          <div className="flex items-center gap-3 text-xs font-mono-runner bg-neutral-950 px-3 py-1.5 rounded-xl border border-neutral-800">
            <span className="text-neutral-400">Avg HR:</span>
            <span className="text-rose-400 font-bold">{activity.heartRateAvg || 156} BPM</span>
            <span className="text-neutral-600">•</span>
            <span className="text-neutral-400">Cadence:</span>
            <span className="text-amber-400 font-bold">{activity.cadenceAvg || 176} SPM</span>
          </div>
        )}
      </div>

      {/* 5-ZONE CONTINUOUS PROGRESS BAR */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-rose-400" /> Cardiovascular Zone Breakdown
          </span>
          <span className="text-[11px] text-neutral-400 font-mono-runner">
            Base Aerobic (Z1+Z2): <strong className="text-emerald-400 font-bold">{zones.z1Percent + zones.z2Percent}%</strong>
          </span>
        </div>

        {/* Stacked Percentage Bar */}
        <div className="h-6 w-full rounded-xl bg-neutral-950 p-0.5 border border-neutral-800 flex overflow-hidden">
          {zonePercentages.map((pct, idx) => (
            <div
              key={idx}
              style={{ width: `${Math.max(4, pct)}%` }}
              onClick={() => {
                sound.playBleep(500 + idx * 80);
                setSelectedZone(selectedZone === idx ? null : idx);
              }}
              className={`${ZONE_DEFINITIONS[idx].color} h-full transition-all cursor-pointer hover:opacity-90 relative group flex items-center justify-center`}
              title={`${ZONE_DEFINITIONS[idx].zone}: ${pct}%`}
            >
              {pct >= 8 && (
                <span className="text-[10px] font-black text-neutral-950 font-mono-runner">
                  {pct}%
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Interactive Zone Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {ZONE_DEFINITIONS.map((zd, idx) => {
            const isSelected = selectedZone === idx;
            return (
              <button
                key={zd.zone}
                type="button"
                onClick={() => {
                  sound.playBleep(500 + idx * 80);
                  setSelectedZone(isSelected ? null : idx);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? `${zd.borderColor} bg-neutral-800 ring-1 ring-amber-500/30`
                    : 'border-neutral-800/80 bg-neutral-950/60 hover:bg-neutral-800/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-pixel text-[10px] ${zd.textColor}`}>{zd.zone}</span>
                  <span className="text-xs font-mono-runner font-bold text-neutral-200">
                    {zonePercentages[idx]}%
                  </span>
                </div>
                <div className="text-[11px] font-bold text-neutral-300 truncate mt-0.5">{zd.name}</div>
                <div className="text-[9px] text-neutral-500 font-mono-runner truncate mt-0.5">{zd.range}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Zone Deep Dive Callout */}
        {selectedZone !== null && (
          <div className="p-3.5 bg-neutral-950 border border-neutral-700 rounded-2xl animate-fadeIn space-y-1">
            <div className="flex items-center justify-between">
              <span className={`font-bold text-xs ${ZONE_DEFINITIONS[selectedZone].textColor}`}>
                {ZONE_DEFINITIONS[selectedZone].zone} - {ZONE_DEFINITIONS[selectedZone].name}
              </span>
              <span className="text-[10px] text-neutral-400 font-mono-runner">
                {ZONE_DEFINITIONS[selectedZone].range}
              </span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              {ZONE_DEFINITIONS[selectedZone].benefit}
            </p>
          </div>
        )}
      </div>

      {/* SPLIT PACING & NEGATIVE SPLIT ANALYSIS */}
      {hasSplits && (
        <div className="space-y-3 pt-4 border-t border-neutral-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-neutral-200 uppercase tracking-wider">
                Kilometer Split Breakdown & Pacing Delta
              </h4>
            </div>

            {/* Negative Split Verdict */}
            <div
              className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                isNegativeSplit
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {isNegativeSplit ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Negative Split Achieved (-{paceDeltaSec}s/km in 2nd half)</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Even / Positive Split Execution (+{Math.abs(paceDeltaSec)}s/km in 2nd half)</span>
                </>
              )}
            </div>
          </div>

          {/* Split Chart Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-2">
            {splits.map((s, i) => {
              const isFastest = splits.every((other) => s.splitTime <= other.splitTime);
              return (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    isFastest
                      ? 'bg-amber-500/15 border-amber-400 shadow-md shadow-amber-500/10'
                      : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="text-[10px] text-neutral-400 font-mono-runner">
                    KM {s.km} {isFastest && '⚡'}
                  </div>
                  <div className="text-xs font-black text-neutral-100 font-mono-runner mt-0.5">
                    {s.splitTime}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono-runner">{s.pace}</div>
                  {s.heartRate && (
                    <div className="text-[9px] text-rose-400 font-mono-runner mt-0.5">
                      {s.heartRate} bpm
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
