import React, { useState } from 'react';
import { RaceMedal, ChibiAvatarConfig, TrophyRoomTheme, TrophyRoomDecorItem } from '../types';
import { ChibiAvatar } from './ChibiAvatar';
import { FinisherCardModal } from './FinisherCardModal';
import { sound } from '../utils/audio';
import {
  Award,
  Calendar,
  Clock,
  Compass,
  Sparkles,
  MapPin,
  Check,
  Zap,
  TrendingUp,
  Image as ImageIcon,
  RotateCw,
  Plus,
  Palette,
  X,
  Trash2,
  Share2,
  Layers,
  Grid,
  ArrowLeft,
  ArrowRight,
  Star,
  Tag,
  ArrowUpDown,
} from 'lucide-react';

interface TrophyRoomProps {
  medals: RaceMedal[];
  avatar: ChibiAvatarConfig;
  onEquipMedal: (medalId: string) => void;
  onDeleteMedal?: (medalId: string) => void;
  onAddNewMedal: () => void;
  onReorderMedals?: (newMedals: RaceMedal[]) => void;
  themes: TrophyRoomTheme[];
  activeThemeId: string;
  onChangeTheme: (themeId: string) => void;
  decorItems: TrophyRoomDecorItem[];
  totalDistanceKm: number;
}

export const TrophyRoom: React.FC<TrophyRoomProps> = ({
  medals,
  avatar,
  onEquipMedal,
  onDeleteMedal,
  onAddNewMedal,
  onReorderMedals,
  themes,
  activeThemeId,
  onChangeTheme,
  decorItems,
  totalDistanceKm,
}) => {
  const [selectedMedal, setSelectedMedal] = useState<RaceMedal | null>(null);
  const [filterDistance, setFilterDistance] = useState<string>('ALL');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'shelves'>('grid');
  const [sortBy, setSortBy] = useState<'custom' | 'date_desc' | 'date_asc' | 'distance_desc' | 'pace_asc'>('custom');
  const [showPinnedBibs, setShowPinnedBibs] = useState(true);
  const [finisherCardMedal, setFinisherCardMedal] = useState<RaceMedal | null>(null);
  const [showPhotoInModal, setShowPhotoInModal] = useState(false);
  const [medalSpinAngle, setMedalSpinAngle] = useState(0);
  const [avatarActivity, setAvatarActivity] = useState<'idle' | 'running' | 'stretching' | 'celebrating'>('idle');
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);

  const activeTheme = themes.find((t) => t.id === activeThemeId) || themes[0];
  const activeEquippedMedal = medals.find((m) => m.id === avatar.activeMedalId) || null;

  // Filter medals
  let processedMedals = medals.filter((m) => {
    if (filterDistance === 'ALL') return true;
    return m.distanceType === filterDistance;
  });

  // Sort medals
  if (sortBy === 'date_desc') {
    processedMedals = [...processedMedals].sort((a, b) => new Date(b.raceDate).getTime() - new Date(a.raceDate).getTime());
  } else if (sortBy === 'date_asc') {
    processedMedals = [...processedMedals].sort((a, b) => new Date(a.raceDate).getTime() - new Date(b.raceDate).getTime());
  } else if (sortBy === 'distance_desc') {
    processedMedals = [...processedMedals].sort((a, b) => b.distanceKm - a.distanceKm);
  } else if (sortBy === 'pace_asc') {
    processedMedals = [...processedMedals].sort((a, b) => {
      const pA = a.finishTimeSeconds / Math.max(0.1, a.distanceKm);
      const pB = b.finishTimeSeconds / Math.max(0.1, b.distanceKm);
      return pA - pB;
    });
  }

  const handleOpenInspect = (medal: RaceMedal) => {
    sound.playBleep(750);
    setSelectedMedal(medal);
    setShowPhotoInModal(false);
    setMedalSpinAngle(0);
  };

  const handleEquipActive = (medalId: string) => {
    sound.playMedalEquip();
    onEquipMedal(medalId);
  };

  const handleMoveMedal = (medalId: string, direction: 'left' | 'right' | 'top') => {
    sound.playBleep(650);
    const index = medals.findIndex((m) => m.id === medalId);
    if (index === -1) return;

    const copy = [...medals];
    if (direction === 'top') {
      const [item] = copy.splice(index, 1);
      copy.unshift(item);
    } else if (direction === 'left' && index > 0) {
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
    } else if (direction === 'right' && index < copy.length - 1) {
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
    }
    setSortBy('custom');
    onReorderMedals?.(copy);
  };

  // Group medals for tiered shelves view
  const marathonMedals = processedMedals.filter((m) => m.distanceType === 'Marathon' || m.distanceType === 'Ultra');
  const halfMedals = processedMedals.filter((m) => m.distanceType === 'Half');
  const speedMedals = processedMedals.filter((m) => m.distanceType === '10K' || m.distanceType === '5K');
  const otherMedals = processedMedals.filter((m) => m.distanceType === 'Casual' || (!['Marathon', 'Ultra', 'Half', '10K', '5K'].includes(m.distanceType)));

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* ROOM TOP CONTROLS & STATS BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-4 md:px-6 backdrop-blur shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-pixel text-lg shadow-inner">
            🏆
          </div>
          <div>
            <h2 className="text-base font-extrabold text-neutral-100 flex items-center gap-2">
              <span>The Virtual Clubhouse & Medal Wall</span>
              <span className="text-xs text-amber-400 font-mono-runner bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full">
                {medals.length} Medals Hung
              </span>
            </h2>
            <p className="text-xs text-neutral-400">
              Interactive 2.5D trophy room displaying your converted pixel medals & chibi runner
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Distance Filter Pills */}
          <div className="flex items-center bg-neutral-950/80 border border-neutral-800 p-1 rounded-xl text-xs">
            {['ALL', 'Marathon', 'Half', '10K', '5K', 'Ultra'].map((dist) => (
              <button
                key={dist}
                type="button"
                onClick={() => { sound.playBleep(500); setFilterDistance(dist); }}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  filterDistance === dist
                    ? 'bg-amber-500 text-neutral-950 font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>

          {/* Pegboard Grid vs Tiered Shelves Mode */}
          <div className="flex items-center bg-neutral-950/80 border border-neutral-800 p-1 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => { sound.playBleep(550); setLayoutMode('grid'); }}
              className={`p-1.5 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium transition-all cursor-pointer ${
                layoutMode === 'grid' ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Pegboard Grid Mode"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pegboard</span>
            </button>
            <button
              type="button"
              onClick={() => { sound.playBleep(550); setLayoutMode('shelves'); }}
              className={`p-1.5 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium transition-all cursor-pointer ${
                layoutMode === 'shelves' ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Tiered Shelves Mode"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Shelves</span>
            </button>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center bg-neutral-950/80 border border-neutral-800 px-2.5 py-1.5 rounded-xl text-xs">
            <ArrowUpDown className="w-3 h-3 text-amber-400 mr-1.5 flex-shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => { sound.playBleep(600); setSortBy(e.target.value as typeof sortBy); }}
              className="bg-transparent text-neutral-300 text-xs border-none outline-none cursor-pointer pr-1"
            >
              <option value="custom" className="bg-neutral-900 text-neutral-200">Custom Order</option>
              <option value="date_desc" className="bg-neutral-900 text-neutral-200">Newest Date</option>
              <option value="date_asc" className="bg-neutral-900 text-neutral-200">Oldest Date</option>
              <option value="distance_desc" className="bg-neutral-900 text-neutral-200">Longest Distance</option>
              <option value="pace_asc" className="bg-neutral-900 text-neutral-200">Fastest PR Pace</option>
            </select>
          </div>

          {/* Pinned Bibs Toggle */}
          <button
            type="button"
            onClick={() => { sound.playBleep(500); setShowPinnedBibs(!showPinnedBibs); }}
            className={`py-1.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              showPinnedBibs
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
            title="Display authentic race bibs pinned under medals"
          >
            <Tag className="w-3.5 h-3.5 text-amber-400" />
            <span>Bibs: {showPinnedBibs ? 'ON' : 'OFF'}</span>
          </button>

          {/* Export Finisher Card Button */}
          <button
            type="button"
            onClick={() => {
              sound.playFanfare();
              setFinisherCardMedal(activeEquippedMedal || processedMedals[0] || medals[0] || null);
            }}
            className="py-1.5 px-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-neutral-950 text-xs font-black rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
            title="Export 16-Bit Retro Finisher Card"
          >
            <Sparkles className="w-4 h-4" />
            <span>Finisher Card</span>
          </button>

          {/* Theme Selector Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
              className="py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>Theme: {activeTheme.name}</span>
            </button>

            {themeDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-neutral-800 rounded-xl p-1.5 shadow-2xl z-40 space-y-1">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sound.playBleep(600);
                      onChangeTheme(t.id);
                      setThemeDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors flex items-center justify-between ${
                      activeThemeId === t.id ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    <span>{t.name}</span>
                    {activeThemeId === t.id && <Check className="w-3.5 h-3.5 text-amber-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add New Medal Button */}
          <button
            type="button"
            onClick={() => { sound.playBleep(800); onAddNewMedal(); }}
            className="py-1.5 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Hang Medal</span>
          </button>
        </div>
      </div>

      {/* ================= 2.5D INTERACTIVE TROPHY ROOM STAGE ================= */}
      <div
        className={`w-full min-h-[580px] rounded-3xl border border-neutral-800 p-6 md:p-8 relative overflow-hidden shadow-2xl ${activeTheme.wallBgClass} flex flex-col justify-between`}
      >
        {/* Background Spotlight Gradient */}
        <div className={`absolute inset-0 bg-gradient-to-b ${activeTheme.lightingEffect} pointer-events-none`} />

        {/* Ambient Room Header Banner */}
        <div className="relative z-10 flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-xs tracking-wider text-amber-400 bg-neutral-950/80 border border-amber-500/40 px-3 py-1.5 rounded-lg shadow-md">
              CLUBHOUSE MEDAL RACK
            </span>
          </div>

          {/* Avatar activity toggler in room */}
          <div className="flex items-center gap-1.5 bg-neutral-950/80 backdrop-blur border border-neutral-800 px-2 py-1 rounded-xl">
            <span className="text-[11px] text-neutral-400 mr-1">Chibi State:</span>
            {[
              { id: 'idle', label: 'Stand' },
              { id: 'running', label: 'Treadmill' },
              { id: 'stretching', label: 'Stretch' },
              { id: 'celebrating', label: 'Victory' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => { sound.playBleep(620); setAvatarActivity(st.id as typeof avatarActivity); }}
                className={`px-2 py-0.5 text-[10px] rounded-md font-medium transition-all ${
                  avatarActivity === st.id
                    ? 'bg-amber-500 text-neutral-950 font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* PEGBOARD / SHELVES MEDAL WALL */}
        <div
          className={`relative z-10 w-full min-h-[340px] rounded-2xl border ${activeTheme.shelfTexture} ${
            layoutMode === 'grid' ? activeTheme.pegboardClass : 'bg-neutral-950/60'
          } p-6 shadow-inner mb-6`}
        >
          {processedMedals.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6">
              <Award className="w-12 h-12 text-neutral-600 mb-2" />
              <h3 className="text-sm font-bold text-neutral-300">No medals matching this filter</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                Upload photos of your real race medals or test drive with sample finishes to fill this wall!
              </p>
              <button
                type="button"
                onClick={onAddNewMedal}
                className="mt-4 py-2 px-4 bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold rounded-xl cursor-pointer"
              >
                Upload Medal Photo
              </button>
            </div>
          ) : layoutMode === 'grid' ? (
            /* ================= PEGBOARD GRID MODE ================= */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {processedMedals.map((medal, idx) => {
                const isEquipped = avatar.activeMedalId === medal.id;
                return (
                  <div
                    key={medal.id}
                    className="flex flex-col items-center group relative"
                  >
                    {/* Metal Wall Peg Hook */}
                    <div className="w-3.5 h-3.5 rounded-full bg-neutral-950 border border-neutral-600 shadow-md mb-1 z-20 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    </div>

                    {/* Medal Card Container */}
                    <div
                      onClick={() => handleOpenInspect(medal)}
                      className={`w-full aspect-[4/5] rounded-2xl bg-neutral-900/90 border transition-all duration-300 p-3 flex flex-col items-center justify-between shadow-xl relative overflow-hidden group-hover:-translate-y-1 cursor-pointer ${
                        isEquipped
                          ? 'border-amber-500 ring-2 ring-amber-500/40 shadow-amber-500/20'
                          : 'border-neutral-800 group-hover:border-amber-500/50'
                      }`}
                    >
                      {/* Active Equipped Ribbon Badge */}
                      {isEquipped && (
                        <div className="absolute top-1.5 right-1.5 bg-amber-500 text-neutral-950 text-[9px] font-black px-1.5 py-0.5 rounded-md shadow z-10">
                          EQUIPPED
                        </div>
                      )}

                      {/* Distance Chip */}
                      <span className="text-[10px] font-mono-runner font-bold text-amber-400 bg-black/40 px-2 py-0.5 rounded-full border border-neutral-800">
                        {medal.distanceType}
                      </span>

                      {/* Pixel Medal Sprite */}
                      <div className="w-20 h-20 flex items-center justify-center my-1 relative">
                        <img
                          src={medal.pixelSpriteUrl}
                          alt={medal.raceName}
                          className="w-full h-full object-contain pixelated group-hover:scale-110 transition-transform duration-200 drop-shadow-md"
                        />
                      </div>

                      {/* Medal Footer Info */}
                      <div className="w-full text-center">
                        <h4 className="text-[11px] font-bold text-neutral-200 truncate group-hover:text-amber-300 transition-colors">
                          {medal.raceName}
                        </h4>
                        <p className="text-[10px] text-neutral-400 font-mono-runner truncate">
                          {medal.paceMinKm}
                        </p>
                      </div>

                      {/* Reorder & Finisher Quick Actions Bar (Hover) */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-0 bg-neutral-950/90 backdrop-blur border-t border-neutral-800 p-1.5 flex items-center justify-around opacity-0 group-hover:opacity-100 transition-opacity z-20"
                      >
                        <button
                          type="button"
                          onClick={() => handleMoveMedal(medal.id, 'left')}
                          className="p-1 hover:text-amber-400 text-neutral-400 transition-colors"
                          title="Move Left"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMedal(medal.id, 'top')}
                          className="p-1 hover:text-amber-400 text-neutral-400 transition-colors"
                          title="Pin as #1 Medal"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playFanfare();
                            setFinisherCardMedal(medal);
                          }}
                          className="p-1 hover:text-amber-400 text-neutral-400 transition-colors"
                          title="Export Finisher Card"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMedal(medal.id, 'right')}
                          className="p-1 hover:text-amber-400 text-neutral-400 transition-colors"
                          title="Move Right"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Authentic Pinned Race Bib Under Medal */}
                    {showPinnedBibs && (
                      <div
                        onClick={() => handleOpenInspect(medal)}
                        className="w-full mt-2.5 bg-neutral-100 text-neutral-900 rounded-lg p-2 border-2 border-neutral-300 shadow-lg relative overflow-hidden font-mono-runner select-none group-hover:scale-102 transition-transform cursor-pointer"
                      >
                        {/* Silver safety pin graphics */}
                        <div className="absolute top-1 left-2 w-2 h-2 rounded-full border border-neutral-500 bg-neutral-300 shadow-xs" />
                        <div className="absolute top-1 right-2 w-2 h-2 rounded-full border border-neutral-500 bg-neutral-300 shadow-xs" />
                        <div className="text-[8px] font-bold text-neutral-500 uppercase tracking-wider text-center truncate px-2">
                          {medal.raceName}
                        </div>
                        <div className="text-center font-black text-sm text-neutral-950 tracking-widest my-0.5">
                          BIB #{Math.abs(medal.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 1000) % 9000 + 1000)}
                        </div>
                        <div className="flex items-center justify-between text-[8px] font-bold text-neutral-600 border-t border-neutral-300 pt-0.5">
                          <span>{medal.distanceKm}KM</span>
                          <span className="text-amber-700 font-black">
                            {medal.finishTimeSeconds
                              ? `${Math.floor(medal.finishTimeSeconds / 3600)}h ${Math.floor((medal.finishTimeSeconds % 3600) / 60)}m`
                              : medal.paceMinKm}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* ================= TIERED SHELVES MODE ================= */
            <div className="space-y-8">
              {[
                { title: '🥇 Marathon & Ultra Ledge', medals: marathonMedals, subtitle: '42.195+ km' },
                { title: '🥈 Half Marathon Tier', medals: halfMedals, subtitle: '21.097 km' },
                { title: '🥉 10K & 5K Sprint Shelf', medals: speedMedals, subtitle: '5K - 15K' },
                { title: '🏃 Additional Races & Casual Runs', medals: otherMedals, subtitle: 'Training & Milestones' },
              ]
                .filter((shelf) => shelf.medals.length > 0)
                .map((shelf, sIdx) => (
                  <div key={sIdx} className="space-y-3">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-1.5">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-amber-400 font-pixel tracking-wide">
                          {shelf.title}
                        </h4>
                        <span className="text-[10px] text-neutral-400 font-mono-runner">({shelf.subtitle})</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-mono-runner">
                        {shelf.medals.length} medals
                      </span>
                    </div>

                    {/* Shelf Content */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 pb-2">
                      {shelf.medals.map((medal) => {
                        const isEquipped = avatar.activeMedalId === medal.id;
                        return (
                          <div
                            key={medal.id}
                            className="flex flex-col items-center group relative"
                          >
                            <div
                              onClick={() => handleOpenInspect(medal)}
                              className={`w-full aspect-[4/5] rounded-2xl bg-neutral-900/90 border transition-all duration-300 p-3 flex flex-col items-center justify-between shadow-xl relative overflow-hidden group-hover:-translate-y-1 cursor-pointer ${
                                isEquipped
                                  ? 'border-amber-500 ring-2 ring-amber-500/40 shadow-amber-500/20'
                                  : 'border-neutral-800 group-hover:border-amber-500/50'
                              }`}
                            >
                              {isEquipped && (
                                <div className="absolute top-1.5 right-1.5 bg-amber-500 text-neutral-950 text-[9px] font-black px-1.5 py-0.5 rounded-md shadow z-10">
                                  EQUIPPED
                                </div>
                              )}
                              <span className="text-[10px] font-mono-runner font-bold text-amber-400 bg-black/40 px-2 py-0.5 rounded-full border border-neutral-800">
                                {medal.distanceType}
                              </span>

                              <div className="w-20 h-20 flex items-center justify-center my-1 relative">
                                <img
                                  src={medal.pixelSpriteUrl}
                                  alt={medal.raceName}
                                  className="w-full h-full object-contain pixelated group-hover:scale-110 transition-transform duration-200 drop-shadow-md"
                                />
                              </div>

                              <div className="w-full text-center">
                                <h4 className="text-[11px] font-bold text-neutral-200 truncate group-hover:text-amber-300 transition-colors">
                                  {medal.raceName}
                                </h4>
                                <p className="text-[10px] text-neutral-400 font-mono-runner truncate">
                                  {medal.paceMinKm}
                                </p>
                              </div>
                            </div>

                            {/* Race Bib on Shelf */}
                            {showPinnedBibs && (
                              <div
                                onClick={() => handleOpenInspect(medal)}
                                className="w-full mt-2 bg-neutral-100 text-neutral-900 rounded-lg p-2 border-2 border-neutral-300 shadow-md relative font-mono-runner select-none cursor-pointer"
                              >
                                <div className="text-[8px] font-bold text-neutral-500 uppercase tracking-wider text-center truncate">
                                  {medal.raceName}
                                </div>
                                <div className="text-center font-black text-xs text-neutral-950 tracking-wider">
                                  BIB #{Math.abs(medal.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 1000) % 9000 + 1000)}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Physical Wood / Metal Shelf Ledge */}
                    <div className="w-full h-3 bg-gradient-to-r from-amber-900 via-amber-800 to-amber-950 rounded-full border-t border-amber-500/40 shadow-xl" />
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* CLUBHOUSE LOWER FLOOR: AVATAR STAGE & DECOR */}
        <div className="relative z-10 w-full border-t border-neutral-800/80 pt-6 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left: Clubhouse Decor Pedestals */}
          <div className="flex items-center gap-4">
            {/* Hydration Station */}
            <div className="p-3 bg-neutral-950/80 border border-neutral-800 rounded-2xl flex items-center gap-3">
              <div className="text-2xl">⚡</div>
              <div>
                <div className="text-xs font-bold text-neutral-200">Fuel & Electrolytes</div>
                <div className="text-[10px] text-neutral-400 font-mono-runner">Level {Math.max(1, Math.floor(totalDistanceKm / 25) + 1)} Runner Station</div>
              </div>
            </div>

            {/* Training Plant Decor */}
            <div className="p-3 bg-neutral-950/80 border border-neutral-800 rounded-2xl flex items-center gap-3">
              <div className="text-2xl">🌱</div>
              <div>
                <div className="text-xs font-bold text-neutral-200">Training Bonsai</div>
                <div className="text-[10px] text-emerald-400 font-mono-runner">{totalDistanceKm.toFixed(0)} km nourishment</div>
              </div>
            </div>
          </div>

          {/* Center/Right: CHIBI RUNNER WALKING IN CLUBHOUSE */}
          <div className="flex items-center gap-4 bg-neutral-950/90 border border-amber-500/30 rounded-2xl px-6 py-3 shadow-xl">
            <ChibiAvatar
              config={avatar}
              size={120}
              animationState={avatarActivity}
              activeMedal={activeEquippedMedal}
              showFloorShadow={true}
            />
            <div>
              <div className="text-xs font-bold text-neutral-100 flex items-center gap-1.5">
                <span>{avatar.bibNumber ? `Bib #${avatar.bibNumber}` : 'Chibi Runner'}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <p className="text-[11px] text-amber-400 font-mono-runner mt-0.5">
                {activeEquippedMedal ? `Wearing: ${activeEquippedMedal.raceName}` : 'Casual Training Gear'}
              </p>
              <div className="text-[10px] text-neutral-400 mt-1 flex items-center gap-2">
                <span>⚡ {totalDistanceKm.toFixed(1)} km total</span>
                <span>•</span>
                <span>🏅 {medals.length} medals</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MEDAL INSPECTION MODAL ================= */}
      {selectedMedal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-700 w-full max-w-2xl rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedMedal(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-2 mb-4">
              <span className="font-pixel text-xs text-amber-400 bg-amber-950/70 border border-amber-800 px-2.5 py-1 rounded-md">
                MEDAL INSPECTION
              </span>
              <span className="text-xs text-neutral-400 font-mono-runner">{selectedMedal.distanceType} Finisher</span>
            </div>

            {/* Main Inspection Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              {/* Left Column: Interactive Spin & Flip View */}
              <div className="sm:col-span-5 flex flex-col items-center bg-neutral-950 border border-neutral-800 rounded-2xl p-5 relative">
                {/* Flip Card Toggle */}
                {selectedMedal.originalPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playBleep(600);
                      setShowPhotoInModal(!showPhotoInModal);
                    }}
                    className="absolute top-3 right-3 text-[10px] bg-neutral-800 hover:bg-neutral-700 text-amber-400 px-2 py-1 rounded-md flex items-center gap-1 font-mono-runner cursor-pointer z-20"
                  >
                    <RotateCw className="w-3 h-3" />
                    {showPhotoInModal ? 'View Pixel Sprite' : 'View Real Photo'}
                  </button>
                )}

                {/* Display Area */}
                <div className="w-44 h-44 flex items-center justify-center my-3 relative">
                  {showPhotoInModal && selectedMedal.originalPhotoUrl ? (
                    <img
                      src={selectedMedal.originalPhotoUrl}
                      alt={selectedMedal.raceName}
                      className="w-full h-full object-cover rounded-xl shadow-lg border border-neutral-800"
                    />
                  ) : (
                    <img
                      src={selectedMedal.pixelSpriteUrl}
                      alt={selectedMedal.raceName}
                      className="w-full h-full object-contain pixelated drop-shadow-[0_8px_20px_rgba(234,179,8,0.3)] transition-transform duration-300 hover:scale-110"
                      style={{ transform: `rotate(${medalSpinAngle}deg)` }}
                    />
                  )}
                </div>

                {/* Spin 360 controller */}
                {!showPhotoInModal && (
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setMedalSpinAngle((prev) => prev - 45)}
                      className="text-[11px] text-neutral-400 hover:text-white bg-neutral-900 px-2.5 py-1 rounded-lg border border-neutral-800"
                    >
                      ↺ Spin Left
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedalSpinAngle((prev) => prev + 45)}
                      className="text-[11px] text-neutral-400 hover:text-white bg-neutral-900 px-2.5 py-1 rounded-lg border border-neutral-800"
                    >
                      Spin Right ↻
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Race Metadata & Stats */}
              <div className="sm:col-span-7 space-y-4">
                <div>
                  <h3 className="text-xl font-extrabold text-neutral-100">{selectedMedal.raceName}</h3>
                  <div className="flex items-center gap-3 text-xs text-neutral-400 font-mono-runner mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      {selectedMedal.raceDate}
                    </span>
                    {selectedMedal.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" />
                        {selectedMedal.location}
                      </span>
                    )}
                  </div>
                </div>

                {/* Metric Badges */}
                <div className="grid grid-cols-3 gap-2 bg-neutral-950 p-3 rounded-xl border border-neutral-800">
                  <div className="text-center">
                    <div className="text-[10px] text-neutral-500 uppercase font-semibold">Distance</div>
                    <div className="text-xs font-bold text-amber-400 font-mono-runner">
                      {selectedMedal.distanceKm} km
                    </div>
                  </div>
                  <div className="text-center border-x border-neutral-800">
                    <div className="text-[10px] text-neutral-500 uppercase font-semibold">Finish Time</div>
                    <div className="text-xs font-bold text-neutral-100 font-mono-runner">
                      {Math.floor(selectedMedal.finishTimeSeconds / 3600)}h{' '}
                      {Math.floor((selectedMedal.finishTimeSeconds % 3600) / 60)}m{' '}
                      {selectedMedal.finishTimeSeconds % 60}s
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-neutral-500 uppercase font-semibold">Avg Pace</div>
                    <div className="text-xs font-bold text-emerald-400 font-mono-runner">
                      {selectedMedal.paceMinKm}
                    </div>
                  </div>
                </div>

                {/* AI Coach Review */}
                {selectedMedal.aiReview && (
                  <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-xl">
                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                      <Sparkles className="w-3 h-3" /> Coach Pixel Recap
                    </div>
                    <p className="text-xs text-neutral-300 italic leading-relaxed">
                      "{selectedMedal.aiReview}"
                    </p>
                  </div>
                )}

                {/* Personal Notes */}
                {selectedMedal.notes && (
                  <div className="text-xs text-neutral-400 bg-neutral-950 p-3 rounded-xl border border-neutral-800/60">
                    <span className="font-semibold text-neutral-300 block mb-0.5">Race Log Notes:</span>
                    {selectedMedal.notes}
                  </div>
                )}
              </div>
            </div>

            {/* Splits Breakdown if available */}
            {selectedMedal.splits && selectedMedal.splits.length > 0 && (
              <div className="mt-6 pt-4 border-t border-neutral-800">
                <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                  <span>Race Kilometer Splits</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {selectedMedal.splits.map((s, i) => (
                    <div key={i} className="bg-neutral-950 border border-neutral-800 p-2 rounded-lg text-center">
                      <div className="text-[10px] text-neutral-500 font-mono-runner">{s.km} km</div>
                      <div className="text-xs font-bold text-neutral-200 font-mono-runner">{s.splitTime}</div>
                      <div className="text-[10px] text-emerald-400 font-mono-runner">{s.pace}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between">
              {onDeleteMedal && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Remove this medal from your trophy room?')) {
                      onDeleteMedal(selectedMedal.id);
                      setSelectedMedal(null);
                    }
                  }}
                  className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 py-2 px-3 rounded-lg hover:bg-rose-950/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}

              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    sound.playFanfare();
                    setFinisherCardMedal(selectedMedal);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                  title="Generate retro 16-bit trading card"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Export Finisher Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMedal(null)}
                  className="py-2.5 px-4 rounded-xl border border-neutral-700 text-neutral-300 text-xs font-semibold hover:bg-neutral-800 transition-colors"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleEquipActive(selectedMedal.id);
                    setSelectedMedal(null);
                  }}
                  className="py-2.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>{avatar.activeMedalId === selectedMedal.id ? 'Equipped on Chibi' : 'Equip on Chibi Avatar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= FINISHER CARD GENERATOR MODAL ================= */}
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
