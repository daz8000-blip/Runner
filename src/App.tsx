/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ChibiAvatarConfig,
  RaceMedal,
  RunActivity,
  MilestoneReward,
  TrophyRoomTheme,
  TrophyRoomDecorItem,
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
  Award,
  User,
  PlusCircle,
  Activity,
  Volume2,
  VolumeX,
  Sparkles,
  Trophy,
  Flame,
  Layers,
  Zap,
  Download,
} from 'lucide-react';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'trophy' | 'avatar' | 'convert' | 'tracker' | 'coach'>('trophy');

  // Persistence State
  const [avatar, setAvatar] = useState<ChibiAvatarConfig>(() => {
    try {
      const saved = localStorage.getItem('runner_mate_avatar');
      return saved ? JSON.parse(saved) : DEFAULT_AVATAR_CONFIG;
    } catch {
      return DEFAULT_AVATAR_CONFIG;
    }
  });

  const [medals, setMedals] = useState<RaceMedal[]>(() => {
    try {
      const saved = localStorage.getItem('runner_mate_medals');
      return saved ? JSON.parse(saved) : INITIAL_MEDALS;
    } catch {
      return INITIAL_MEDALS;
    }
  });

  const [activities, setActivities] = useState<RunActivity[]>(() => {
    try {
      const saved = localStorage.getItem('runner_mate_activities');
      return saved ? JSON.parse(saved) : INITIAL_ACTIVITIES;
    } catch {
      return INITIAL_ACTIVITIES;
    }
  });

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

  // Sound toggle
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setMuted(!next);
    if (next) sound.playBleep(880);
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
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans antialiased selection:bg-amber-500 selection:text-neutral-950">
      {/* ================= TOP NAVIGATION BAR ================= */}
      <header className="sticky top-0 z-40 bg-neutral-950/85 backdrop-blur-md border-b border-neutral-800 px-4 md:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500 flex items-center justify-center text-neutral-950 font-black shadow-lg shadow-amber-500/25 text-lg">
            🏃
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-pixel text-sm md:text-base font-black tracking-wide text-neutral-100">
                RUNNER MATE
              </h1>
              <span className="bg-amber-500/20 border border-amber-500/40 text-amber-400 font-mono-runner text-[10px] font-bold px-2 py-0.5 rounded-full hidden sm:inline-block">
                32-BIT VIRTUAL TROPHY ROOM
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 hidden sm:block">
              Turn your real-world race medals into pixel art for your chibi runner
            </p>
          </div>
        </div>

        {/* Center Nav Navigation Tabs */}
        <nav className="flex items-center bg-neutral-900/90 border border-neutral-800 p-1 rounded-2xl shadow-inner">
          <button
            type="button"
            onClick={() => { sound.playBleep(600); setActiveTab('trophy'); }}
            className={`flex items-center gap-2 py-2 px-3.5 md:px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'trophy'
                ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden md:inline">Trophy Room</span>
          </button>

          <button
            type="button"
            onClick={() => { sound.playBleep(650); setActiveTab('avatar'); }}
            className={`flex items-center gap-2 py-2 px-3.5 md:px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'avatar'
                ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span className="hidden md:inline">Chibi Avatar</span>
          </button>

          <button
            type="button"
            onClick={() => { sound.playBleep(700); setActiveTab('convert'); }}
            className={`flex items-center gap-2 py-2 px-3.5 md:px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'convert'
                ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden md:inline">Convert Medal</span>
          </button>

          <button
            type="button"
            onClick={() => { sound.playBleep(750); setActiveTab('tracker'); }}
            className={`flex items-center gap-2 py-2 px-3.5 md:px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'tracker'
                ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span className="hidden md:inline">Run Tracker</span>
          </button>

          <button
            type="button"
            onClick={() => { sound.playBleep(800); setActiveTab('coach'); }}
            className={`flex items-center gap-2 py-2 px-3.5 md:px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'coach'
                ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden md:inline">AI Coach</span>
          </button>
        </nav>

        {/* Right Metric Counter & Sound Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-xl text-xs font-mono-runner text-amber-400">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>{totalDistanceKm.toFixed(1)} km total</span>
          </div>

          {/* Direct Code Archive Download */}
          <a
            href="/chibi-runner-source.zip"
            download="chibi-runner-source.zip"
            title="Download full application source code (.zip)"
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">ZIP Code</span>
          </a>

          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute 8-bit sound effects' : 'Enable 8-bit sound effects'}
            className="w-9 h-9 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-neutral-500" />}
          </button>
        </div>
      </header>

      {/* ================= MAIN CONTENT VIEWPORT ================= */}
      <main className="flex-1 p-4 md:p-8 flex flex-col items-center">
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
          <MedalConverter
            onSaveMedal={handleSaveNewMedal}
            onCancel={() => setActiveTab('trophy')}
          />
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
    </div>
  );
}
