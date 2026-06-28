import React, { useState } from 'react';
import { Settings, Shield, Flame, Palette, ChevronLeft, ChevronRight, Check, Lock, ShieldAlert } from 'lucide-react';

const BIKES = [
  {
    id: 'sportbike',
    name: 'Ninja ZX-10R Superbike',
    type: 'Sport',
    description: 'Ultra-fast, aerodynamic road racer. Built for high top speeds and carving up highway asphalt.',
    cost: 0,
    stats: { speed: 85, grip: 70, weight: 65, suspension: 55 }
  },
  {
    id: 'dirtbike',
    name: 'KTM 450 SX-F Dirtbike',
    type: 'Off-road',
    description: 'Lightweight motocross legend. Long-travel suspension and knobby tires make mud, sand, and high ramp jumps easy.',
    cost: 1500,
    stats: { speed: 60, grip: 90, weight: 45, suspension: 85 }
  },
  {
    id: 'cruiser',
    name: 'Harley-Davidson V-Rod',
    type: 'Cruiser',
    description: 'Heavy, low-slung cruiser. Stable at high speeds on straightaways with a deep, roaring twin-cylinder exhaust note.',
    cost: 2500,
    stats: { speed: 70, grip: 60, weight: 85, suspension: 50 }
  },
  {
    id: 'chopper',
    name: 'Custom Hardtail Chopper',
    type: 'Custom',
    description: 'Extended front forks, chrome exhausts, and custom rims. Designed for showing off stunts in style.',
    cost: 4000,
    stats: { speed: 65, grip: 55, weight: 80, suspension: 45 }
  },
  {
    id: 'hoverbike',
    name: 'Cyberpunk Arc-Hover 3000',
    type: 'Hover',
    description: 'Gravity-defying quantum hoverbike. Floats above the ground on magnetic field generators, immune to sand, mud, and snow speed penalties.',
    cost: 7500,
    stats: { speed: 95, grip: 80, weight: 50, suspension: 90 }
  }
];

const BODY_COLORS = [
  { name: 'Neon Pink', value: '#ff0055' },
  { name: 'Electric Cyan', value: '#00f0ff' },
  { name: 'Lime Green', value: '#39ff14' },
  { name: 'Cyber Purple', value: '#9d00ff' },
  { name: 'Volcano Orange', value: '#ff4d00' },
  { name: 'Chrome Silver', value: '#e2e8f0' },
  { name: 'Gold Dust', value: '#f59e0b' },
  { name: 'Matte Black', value: '#0f172a' }
];

const RIMS_COLORS = [
  { name: 'Chrome White', value: '#ffffff' },
  { name: 'Volt Yellow', value: '#eab308' },
  { name: 'Hot Orange', value: '#f97316' },
  { name: 'Deep Blue', value: '#2563eb' },
  { name: 'Acid Green', value: '#22c55e' },
  { name: 'Pitch Black', value: '#000000' }
];

const UNDERGLOW_COLORS = [
  { name: 'Neon Cyan', value: '#00ffff' },
  { name: 'Hot Pink', value: '#ff0077' },
  { name: 'Nuclear Green', value: '#00ff00' },
  { name: 'Electro Purple', value: '#8a2be2' },
  { name: 'Inferno Red', value: '#ff0000' }
];

const UPGRADE_LEVELS = [1, 2, 3, 4, 5];
const UPGRADE_COSTS = { 2: 500, 3: 1000, 4: 1800, 5: 3000 };

export default function Garage({
  profile,
  onBack,
  onUnlockBike,
  onSelectBike,
  onUpgradeBike,
  onSaveCustomization
}) {
  const [activeTab, setActiveTab] = useState('bikes'); // 'bikes', 'paint', 'upgrades', 'rider'
  const [bikeIndex, setBikeIndex] = useState(
    BIKES.findIndex(b => b.id === profile.selected_bike) === -1 ? 0 : BIKES.findIndex(b => b.id === profile.selected_bike)
  );

  const currentBike = BIKES[bikeIndex];
  const isUnlocked = profile.unlocked_bikes.includes(currentBike.id);
  const isSelected = profile.selected_bike === currentBike.id;

  // Handle bike index pagination
  const nextBike = () => setBikeIndex((prev) => (prev + 1) % BIKES.length);
  const prevBike = () => setBikeIndex((prev) => (prev - 1 + BIKES.length) % BIKES.length);

  // Upgrade handlers
  const handleUpgrade = async (type) => {
    try {
      await onUpgradeBike(type);
    } catch (e) {
      alert(e.message);
    }
  };

  // Customization helpers
  const updateCustomization = (key, value) => {
    const updated = {
      ...profile.customization,
      [key]: value
    };
    onSaveCustomization(updated);
  };

  return (
    <div className="absolute inset-0 bg-space-black/90 backdrop-blur-md flex flex-col font-sans z-20 text-slate-100 overflow-hidden">
      {/* Header */}
      <header className="p-4 border-b border-space-gray/50 flex justify-between items-center bg-space-dark/80">
        <div>
          <h1 className="text-xl font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-400 to-indigo-500">
            EXTREME GARAGE
          </h1>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">
            Customize and optimize your performance
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-amber-500/20 font-mono text-xs text-amber-400">
            BANK: ${profile.coins.toLocaleString()}
          </div>
          <button 
            onClick={onBack}
            className="px-4 py-1.5 text-xs font-bold uppercase tracking-wider bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-500/30 rounded-lg transition-colors"
          >
            Exit Garage
          </button>
        </div>
      </header>

      {/* Main split dashboard layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: 3D Preview instructions / Visual Spacer */}
        <div className="flex-1 relative flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-space-gray/30 bg-radial-gradient">
          <div className="absolute inset-0 pointer-events-none opacity-30 flex items-center justify-center">
            <div className="w-80 h-80 rounded-full border border-cyan-500/10 animate-ping" />
            <div className="absolute w-64 h-64 rounded-full border border-indigo-500/15" />
          </div>
          <div className="text-center max-w-sm pointer-events-none z-10 select-none">
            <span className="text-[9px] uppercase tracking-[0.25em] font-mono text-cyan-400 font-bold block mb-1">
              Live Preview
            </span>
            <h2 className="text-2xl font-black uppercase text-white mb-2 leading-tight">
              {currentBike.name}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed font-mono">
              [PROT TYPE: {currentBike.type.toUpperCase()} CLASS]
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded bg-black/60 border border-slate-800 text-[10px] text-slate-400 font-mono">
              Use arrow keys in menu to rotate camera view
            </div>
          </div>
        </div>

        {/* Right Side: Customizer Controls Panel */}
        <div className="w-full md:w-96 flex flex-col bg-space-dark/60 overflow-y-auto">
          {/* Navigation Tabs */}
          <div className="flex border-b border-space-gray/40 bg-space-dark/80 text-xs font-bold uppercase tracking-wider">
            <button 
              onClick={() => setActiveTab('bikes')}
              className={`flex-1 py-3 text-center border-b-2 transition-all ${
                activeTab === 'bikes' 
                  ? 'border-cyan-400 text-cyan-400 bg-cyan-950/10' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Bikes
            </button>
            <button 
              onClick={() => setActiveTab('paint')}
              className={`flex-1 py-3 text-center border-b-2 transition-all ${
                activeTab === 'paint' 
                  ? 'border-cyan-400 text-cyan-400 bg-cyan-950/10' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Paint
            </button>
            <button 
              onClick={() => setActiveTab('upgrades')}
              className={`flex-1 py-3 text-center border-b-2 transition-all ${
                activeTab === 'upgrades' 
                  ? 'border-cyan-400 text-cyan-400 bg-cyan-950/10' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Upgrades
            </button>
            <button 
              onClick={() => setActiveTab('rider')}
              className={`flex-1 py-3 text-center border-b-2 transition-all ${
                activeTab === 'rider' 
                  ? 'border-cyan-400 text-cyan-400 bg-cyan-950/10' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Rider
            </button>
          </div>

          {/* Tab Contents */}
          <div className="flex-1 p-6">
            {/* T1: BIKE SELECTOR CAROUSEL */}
            {activeTab === 'bikes' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 p-2 bg-slate-900/60 rounded-xl border border-slate-800">
                  <button onClick={prevBike} className="p-2 hover:bg-slate-800 rounded-lg text-cyan-400">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-xs uppercase font-mono font-bold tracking-widest text-slate-300">
                    BIKE {bikeIndex + 1} OF {BIKES.length}
                  </span>
                  <button onClick={nextBike} className="p-2 hover:bg-slate-800 rounded-lg text-cyan-400">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 bg-slate-950/40 p-4 rounded-2xl border border-slate-900">
                  <span className="text-[9px] font-mono tracking-widest text-indigo-400 font-extrabold uppercase">
                    CLASSIFICATION
                  </span>
                  <h3 className="text-lg font-black uppercase tracking-wide text-white leading-tight">
                    {currentBike.name}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {currentBike.description}
                  </p>
                </div>

                {/* Performance stats bar */}
                <div className="space-y-3 bg-slate-950/40 p-4 rounded-2xl border border-slate-900 text-xs">
                  <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-extrabold uppercase">
                    CHASSIS RATINGS
                  </span>
                  {Object.entries(currentBike.stats).map(([statName, statVal]) => (
                    <div key={statName} className="space-y-1">
                      <div className="flex justify-between font-mono text-[10px] text-slate-300 capitalize">
                        <span>{statName}</span>
                        <span>{statVal}/100</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 rounded-full"
                          style={{ width: `${statVal}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Purchase/Select action button */}
                <div className="pt-2">
                  {isUnlocked ? (
                    isSelected ? (
                      <div className="w-full py-3 rounded-xl bg-cyan-950/20 border border-cyan-500/40 text-cyan-400 text-center font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2">
                        <Check className="w-4 h-4" /> Selected & Ready
                      </div>
                    ) : (
                      <button
                        onClick={() => onSelectBike(currentBike.id)}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider transition-all"
                      >
                        Equip Ride
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => onUnlockBike(currentBike.id)}
                      disabled={profile.coins < currentBike.cost}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Lock className="w-4 h-4" /> Unlock for ${currentBike.cost.toLocaleString()}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* T2: PAINT SHOP */}
            {activeTab === 'paint' && (
              <div className="space-y-6">
                {/* Paint finish style */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold">
                    Paint Finish
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                    {['metallic', 'matte', 'chrome', 'glow'].map(style => (
                      <button
                        key={style}
                        onClick={() => updateCustomization('paint_style', style)}
                        className={`py-2 rounded-lg border text-center capitalize transition-colors ${
                          profile.customization.paint_style === style
                            ? 'bg-cyan-950/20 border-cyan-400 text-cyan-400'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Body color picker */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold">
                    Body color
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {BODY_COLORS.map(color => (
                      <button
                        key={color.value}
                        onClick={() => updateCustomization('body_color', color.value)}
                        className="aspect-square rounded-full border border-white/10 relative transition-transform hover:scale-110 flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {profile.customization.body_color === color.value && (
                          <div className="w-2.5 h-2.5 rounded-full bg-white mix-blend-difference" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rims color picker */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold">
                    Wheel Rims color
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {RIMS_COLORS.map(color => (
                      <button
                        key={color.value}
                        onClick={() => updateCustomization('rims_color', color.value)}
                        className="w-8 h-8 rounded-full border border-white/10 relative transition-transform hover:scale-110 flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {profile.customization.rims_color === color.value && (
                          <div className="w-2 h-2 rounded-full bg-white mix-blend-difference" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Underglow Toggle and Color */}
                <div className="space-y-4 bg-slate-950/40 p-4 rounded-2xl border border-slate-900">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-cyan-400" /> Neon Underglow
                    </span>
                    <input 
                      type="checkbox"
                      checked={profile.customization.underglow_enabled}
                      onChange={(e) => updateCustomization('underglow_enabled', e.target.checked)}
                      className="w-4 h-4 text-cyan-500 accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  {profile.customization.underglow_enabled && (
                    <div className="space-y-2 border-t border-slate-800/60 pt-3">
                      <label className="text-[9px] font-mono tracking-widest uppercase text-slate-400 block">
                        Underglow color
                      </label>
                      <div className="flex gap-2.5">
                        {UNDERGLOW_COLORS.map(color => (
                          <button
                            key={color.value}
                            onClick={() => updateCustomization('underglow_color', color.value)}
                            className="w-6 h-6 rounded-full relative border border-white/10 transition-transform hover:scale-110 flex items-center justify-center"
                            style={{ backgroundColor: color.value }}
                            title={color.name}
                          >
                            {profile.customization.underglow_color === color.value && (
                              <div className="w-1.5 h-1.5 rounded-full bg-white mix-blend-difference" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Exhaust system */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold">
                    Exhaust Outflow
                  </label>
                  <div className="flex gap-2 text-xs font-semibold">
                    {['stock', 'racing'].map(ex => (
                      <button
                        key={ex}
                        onClick={() => updateCustomization('exhaust', ex)}
                        className={`flex-1 py-2 rounded-lg border text-center capitalize transition-colors ${
                          profile.customization.exhaust === ex
                            ? 'bg-cyan-950/20 border-cyan-400 text-cyan-400'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {ex} exhaust
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* T3: PERFORMANCE UPGRADES */}
            {activeTab === 'upgrades' && (
              <div className="space-y-5">
                {['engine', 'brakes', 'suspension', 'nitro'].map(upgradeName => {
                  const currentLvl = profile.upgrades[upgradeName] || 1;
                  const isMax = currentLvl >= 5;
                  const nextLvl = currentLvl + 1;
                  const cost = UPGRADE_COSTS[nextLvl];
                  const hasEnough = profile.coins >= cost;

                  return (
                    <div key={upgradeName} className="p-3 bg-slate-950/50 rounded-xl border border-slate-900 flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded bg-indigo-950/40 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                            {upgradeName === 'engine' ? <Settings className="w-4 h-4" /> :
                             upgradeName === 'brakes' ? <Shield className="w-4 h-4" /> :
                             upgradeName === 'nitro' ? <Flame className="w-4 h-4" /> :
                             <Palette className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="text-xs uppercase font-extrabold tracking-wide text-white capitalize leading-tight">
                              {upgradeName}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              LVL {currentLvl} / 5
                            </div>
                          </div>
                        </div>

                        {/* Upgrade button */}
                        {!isMax ? (
                          <button
                            onClick={() => handleUpgrade(upgradeName)}
                            disabled={!hasEnough}
                            className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-extrabold text-[10px] uppercase rounded transition-all disabled:opacity-30 disabled:cursor-not-allowed font-mono"
                          >
                            ${cost.toLocaleString()}
                          </button>
                        ) : (
                          <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-wider px-2 py-1 rounded bg-cyan-950/20 border border-cyan-500/20">
                            MAXED
                          </span>
                        )}
                      </div>

                      {/* Bar indicator */}
                      <div className="flex gap-1">
                        {UPGRADE_LEVELS.map(lvl => (
                          <div 
                            key={lvl} 
                            className={`flex-1 h-2.5 rounded-sm border ${
                              lvl <= currentLvl
                                ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 border-indigo-400/25'
                                : 'bg-slate-900 border-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* T4: RIDER CUSTOMIZATION */}
            {activeTab === 'rider' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold">
                    Rider Suit Style
                  </label>
                  <div className="flex flex-col gap-2.5 text-xs">
                    {[
                      { id: 'racing', name: 'Alpinestars Leather Racing', desc: 'Aerodynamic leather sport suit with neon piping.' },
                      { id: 'cyber', name: 'Cyberpunk Emissive Rig', desc: 'Futuristic suit integrated with glowing LED fibers.' },
                      { id: 'dirt', name: 'Fox Racing Off-Road Gear', desc: 'Light padded MX gear for dirt bike maneuvers.' }
                    ].map(outfit => (
                      <button
                        key={outfit.id}
                        onClick={() => updateCustomization('outfit', outfit.id)}
                        className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                          profile.customization.outfit === outfit.id
                            ? 'bg-cyan-950/20 border-cyan-400 text-cyan-400 shadow-md'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="font-bold">{outfit.name}</span>
                        <span className="text-[10px] leading-tight opacity-75">{outfit.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
