/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ChibiAvatarConfig,
  RaceMedal,
  RunActivity,
} from './types';
import {
  DEFAULT_AVATAR_CONFIG,
  INITIAL_MEDALS,
  INITIAL_ACTIVITIES,
  MILESTONE_REWARDS,
  TROPHY_ROOM_THEMES,
  INITIAL_DECOR_ITEMS,
} from './data/initialData';
import { TrophyRoom } from './components/TrophyRoom';
import { AvatarCreator } from './components/AvatarCreator';
import { MedalConverter } from './components/MedalConverter';
import { RunTracker } from './components/RunTracker';
import { PerformanceAnalysis } from './components/PerformanceAnalysis';
import { RaceCountdownWidget } from './components/RaceCountdownWidget';
import { sound } from './utils/audio';
import {
  Activity,
  Award,
  Download,
  Flame,
  PlusCircle,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';

type TabId = 'trophy' | 'avatar' | 'convert' | 'tracker' | 'coach';

const NAV_ITEMS: { id: TabId; label: string; short: string; icon: React.ElementType; tone: number }[] = [
  { id: 'trophy', label: 'Trophy Room', short: 'Trophies', icon: Trophy, tone: 600 },
  { id: 'avatar', label: 'Chibi Avatar', short: 'Avatar', icon: User, tone: 650 },
  { id: 'convert', label: 'Convert Medal', short: 'Convert', icon: PlusCircle, tone: 700 },
  { id: 'tracker', label: 'Run Tracker', short: 'Runs', icon: Activity, tone: 750 },
  { id: 'coach', label: 'AI Coach', short: 'Coach', icon: Sparkles, tone: 800 },
];

/** Read a persisted value, falling back to a default when storage is unusable. */
function loadStored<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('trophy');

  const [avatar, setAvatar] = useState<ChibiAvatarConfig>(() =>
    loadStored('runner_mate_avatar', DEFAULT_AVATAR_CONFIG),
  );
  const [medals, setMedals] = useState<RaceMedal[]>(() => loadStored('runner_mate_medals', INITIAL_MEDALS));
  const [activities, setActivities] = useState<RunActivity[]>(() =>
    loadStored('runner_mate_activities', INITIAL_ACTIVITIES),
  );
  const [activeThemeId, setActiveThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem('runner_mate_theme') || 'timber_pegboard';
    } catch {
      return 'timber_pegboard';
    }
  });

  const [soundEnabled, setSoundEnabled] = useState(true);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem('runner_mate_avatar', JSON.stringify(avatar));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }, [avatar]);

  useEffect(() => {
    try {
      localStorage.setItem('runner_mate_medals', JSON.stringify(medals));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }, [medals]);

  useEffect(() => {
    try {
      localStorage.setItem('runner_mate_activities', JSON.stringify(activities));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem('runner_mate_theme', activeThemeId);
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }, [activeThemeId]);

  // Total Lifetime Distance
  const totalDistanceKm =
    activities.reduce((acc, act) => acc + act.distanceKm, 0) +
    medals.reduce((acc, med) => acc + med.distanceKm, 0);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setMuted(!next);
    if (next) sound.playBleep(880);
  };

  const goToTab = (tab: TabId, tone: number) => {
    sound.playBleep(tone);
    setActiveTab(tab);
  };

  // Medal actions
  const handleSaveNewMedal = (newMedal: RaceMedal, shouldEquip: boolean) => {
    setMedals((prev) => [newMedal, ...prev]);
    if (shouldEquip) {
      setAvatar((prev) => ({ ...prev, activeMedalId: newMedal.id }));
    }
    setActiveTab('trophy');
  };

  const handleEquipMedal = (medalId: string) => {
    setAvatar((prev) => ({
      ...prev,
      activeMedalId: prev.activeMedalId === medalId ? null : medalId,
    }));
  };

  const handleDeleteMedal = (medalId: string) => {
    setMedals((prev) => prev.filter((m) => m.id !== medalId));
    if (avatar.activeMedalId === medalId) {
      setAvatar((prev) => ({ ...prev, activeMedalId: null }));
    }
  };

  const handleAddActivity = (activity: RunActivity) => {
    setActivities((prev) => [activity, ...prev]);
  };

  const activeEquippedMedal = medals.find((m) => m.id === avatar.activeMedalId) || null;

  return (
    <div className="flex min-h-screen flex-col font-sans text-neutral-100 antialiased">
      {/* ================= TOP NAVIGATION BAR ================= */}
      <header className="sticky top-0 z-40 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          {/* Brand */}
          <a href="#main" className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-lg shadow-lg shadow-amber-500/25">
              🏃
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="whitespace-nowrap font-pixel text-sm tracking-wide text-neutral-50 md:text-base">
                  RUNNER MATE
                </span>
                <span className="hidden whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-runner text-[10px] font-bold text-amber-400 2xl:inline-block">
                  32-BIT TROPHY ROOM
                </span>
              </span>
              <span className="hidden truncate text-[11px] text-neutral-400 sm:block md:hidden 2xl:block">
                Turn real race medals into pixel art for your chibi runner
              </span>
            </span>
          </a>

          {/* Primary navigation — hidden on small screens in favour of the bottom bar */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-2xl border border-neutral-800 bg-neutral-900/80 p-1 shadow-inner md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => goToTab(item.id, item.tone)}
                  className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors lg:px-4 ${
                    isActive
                      ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                      : 'text-neutral-400 hover:bg-neutral-800/80 hover:text-neutral-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Utilities */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-1.5 font-mono-runner text-xs text-amber-400 xl:flex">
              <Flame className="h-3.5 w-3.5" />
              <span>{totalDistanceKm.toFixed(1)} km</span>
            </div>

            <div className="hidden items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-1.5 font-mono-runner text-xs text-neutral-300 xl:flex">
              <Award className="h-3.5 w-3.5 text-amber-400" />
              <span>{medals.length} medals</span>
            </div>

            <a
              href="/chibi-runner-source.zip"
              download="chibi-runner-source.zip"
              title="Download the full application source code (.zip)"
              className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Source</span>
            </a>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Mute 8-bit sound effects' : 'Enable 8-bit sound effects'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:bg-neutral-800"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-neutral-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT VIEWPORT ================= */}
      <main id="main" className="flex flex-1 flex-col items-center px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
        {activeTab === 'trophy' && (
          <div className="w-full max-w-6xl space-y-6">
            <RaceCountdownWidget />
            <TrophyRoom
              medals={medals}
              avatar={avatar}
              onEquipMedal={handleEquipMedal}
              onDeleteMedal={handleDeleteMedal}
              onAddNewMedal={() => setActiveTab('convert')}
              onReorderMedals={setMedals}
              themes={TROPHY_ROOM_THEMES}
              activeThemeId={activeThemeId}
              onChangeTheme={setActiveThemeId}
              decorItems={INITIAL_DECOR_ITEMS}
              totalDistanceKm={totalDistanceKm}
            />
          </div>
        )}

        {activeTab === 'avatar' && (
          <AvatarCreator
            avatar={avatar}
            onUpdateAvatar={setAvatar}
            medals={medals}
            milestones={MILESTONE_REWARDS}
            totalDistanceKm={totalDistanceKm}
          />
        )}

        {activeTab === 'convert' && (
          <MedalConverter onSaveMedal={handleSaveNewMedal} onCancel={() => setActiveTab('trophy')} />
        )}

        {activeTab === 'tracker' && (
          <div className="w-full max-w-6xl space-y-6">
            <RaceCountdownWidget />
            <RunTracker
              activities={activities}
              onAddActivity={handleAddActivity}
              avatar={avatar}
              activeMedal={activeEquippedMedal}
              totalDistanceKm={totalDistanceKm}
              onNavigateToAnalysis={() => setActiveTab('coach')}
            />
          </div>
        )}

        {activeTab === 'coach' && (
          <PerformanceAnalysis
            activities={activities}
            medals={medals}
            avatar={avatar}
            totalDistanceKm={totalDistanceKm}
            onNavigateToTracker={() => setActiveTab('tracker')}
          />
        )}
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="hidden border-t border-neutral-800/80 px-4 py-6 md:block md:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 text-[11px] text-neutral-500">
          <span>
            Runner Mate — {totalDistanceKm.toFixed(1)} km logged across {activities.length} activities and{' '}
            {medals.length} medals.
          </span>
          <span className="font-mono-runner">Everything is stored locally in this browser.</span>
        </div>
      </footer>

      {/* ================= MOBILE BOTTOM NAVIGATION ================= */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-950/95 backdrop-blur-xl md:hidden"
      >
        <div className="flex items-stretch justify-around px-1 pb-[env(safe-area-inset-bottom)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => goToTab(item.id, item.tone)}
                className={`flex flex-1 cursor-pointer flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-amber-400' : 'text-neutral-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.short}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
