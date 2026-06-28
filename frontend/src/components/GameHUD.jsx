import React from 'react';
import { Shield, Flame, Compass, Coins, Award, AlertTriangle } from 'lucide-react';

export default function GameHUD({
  speed = 0,          // Current speed in km/h
  rpm = 1000,         // Current engine RPM (0 - 10000)
  nitro = 100,        // Remaining nitro (0 - 100)
  fuel = 100,         // Fuel (0 - 100)
  health = 100,       // Bike health (0 - 100)
  coins = 0,          // Total coins
  xp = 0,             // Total XP
  playerPos = { x: 0, z: 0 }, // Player world coordinates
  stuntCombo = [],    // Array of current stunts in combo
  stuntScore = 0,     // Stunt combo total score
  stuntMultiplier = 1,// Stunt multiplier
  wantedLevel = 0,    // Wanted level (0 - 5 stars)
  weatherMode = 'sunny',
  gameMode = 'freeroam',
  policeDistance = null, // Distance to closest police car
  isCrashed = false,
  onResetCrash = null
}) {
  const currentLevel = Math.floor(xp / 1000) + 1;
  const levelProgress = (xp % 1000) / 10; // Progress percentage (0 - 100)

  // Map wanted level to stars
  const starsArray = [1, 2, 3, 4, 5];

  // Minimap sector conversion
  // Map coordinates run roughly from -300 to +300
  const mapWidth = 140;
  const mapHeight = 140;
  const mapX = ((playerPos.x + 300) / 600) * mapWidth;
  const mapY = ((playerPos.z + 300) / 600) * mapHeight;

  // Calculate RPM angle for SVG dial (-120 to +120 degrees)
  const rpmPercent = Math.min(100, Math.max(0, rpm / 10000));
  const rpmAngle = -120 + rpmPercent * 240;

  // Speed angle (-120 to 120 deg for 0-220 km/h)
  const speedPercent = Math.min(100, Math.max(0, speed / 220));
  const speedAngle = -120 + speedPercent * 240;

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-10 font-sans">
      {/* Top HUD Row - Stats, Coins, XP */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
        {/* Left Side: XP and Level */}
        <div className="flex flex-col gap-2 p-3 rounded-2xl glass-hud pointer-events-auto shadow-lg border border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-cyan-950/40 text-cyan-400 border border-cyan-500/25">
              <Award className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-mono tracking-widest leading-none">RIDER LEVEL</div>
              <div className="text-sm font-bold text-white font-mono leading-tight">LVL {currentLevel}</div>
            </div>
          </div>
          {/* Level Progress Bar */}
          <div className="w-40 bg-slate-800/40 h-1.5 rounded-full overflow-hidden border border-slate-700/30">
            <div 
              className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 rounded-full transition-all duration-300"
              style={{ width: `${levelProgress}%` }}
            />
          </div>
          <div className="text-[9px] text-cyan-300 font-mono text-right mt-0.5">{xp % 1000} / 1000 XP</div>
        </div>

        {/* Center: Mode Indicator & Wanted Stars */}
        <div className="flex flex-col items-center gap-1.5">
          {/* Active Mode Banner */}
          <div className="px-4 py-1.5 rounded-full bg-slate-950/80 border border-slate-800/60 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
            <span className="text-[10px] uppercase font-mono tracking-[0.25em] text-cyan-400 font-extrabold animate-pulse">
              {gameMode === 'police_chase' ? 'POLICE PURSUIT ACTIVE' : 
               gameMode === 'stunt_challenge' ? 'STUNT SPECTACULAR' : 
               gameMode === 'time_trial' ? 'TIME TRIAL RUSH' : 'FREE ROAM EXTREME'}
            </span>
          </div>

          {/* Wanted Level Stars (flashing) */}
          {(wantedLevel > 0 || gameMode === 'police_chase') && (
            <div className="flex items-center gap-1 bg-black/40 px-3 py-1 rounded-full border border-amber-500/25 backdrop-blur-md">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mr-1 animate-pulse" />
              {starsArray.map(starVal => (
                <span 
                  key={starVal} 
                  className={`text-lg leading-none transition-all ${
                    starVal <= Math.max(1, wantedLevel) 
                      ? 'wanted-star-active' 
                      : 'text-slate-600 opacity-30'
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
          )}

          {/* Police Distance Warning */}
          {gameMode === 'police_chase' && policeDistance !== null && (
            <div className="mt-1 px-3 py-0.5 rounded-md bg-red-950/50 border border-red-500/30 font-mono text-[10px] text-red-300 animate-pulse">
              POLICE GAP: {Math.max(0, Math.floor(policeDistance))}m
            </div>
          )}
        </div>

        {/* Right Side: Coin Count */}
        <div className="flex items-center gap-2 p-3 rounded-2xl glass-hud pointer-events-auto shadow-lg border border-white/5 font-mono">
          <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-950/40 text-amber-400 border border-amber-500/25">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 tracking-widest leading-none">TOTAL BANK</div>
            <div className="text-base font-bold text-amber-300 font-mono leading-tight">
              ${coins.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Center: Stunt Combo Popups */}
      {stuntScore > 0 && (
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center stunt-pop">
          <div className="px-6 py-2 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-600/35 to-amber-500/15 border border-amber-500/40 backdrop-blur-md text-center shadow-[0_0_30px_rgba(245,158,11,0.25)]">
            {/* Stunt List */}
            <div className="flex gap-2 justify-center flex-wrap mb-1">
              {stuntCombo.map((stunt, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded-md bg-amber-500/20 text-[10px] uppercase font-bold text-amber-200 border border-amber-500/30">
                  {stunt}
                </span>
              ))}
            </div>
            {/* Current Score */}
            <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 font-mono leading-none tracking-tight">
              {stuntScore}
            </div>
            {/* Multiplier */}
            <div className="text-xs uppercase font-extrabold text-orange-400 font-mono mt-0.5 tracking-widest">
              MULTIPLIER: x{stuntMultiplier.toFixed(1)}
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD: Speedo & Gauges (Left) and Minimap (Right) */}
      <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
        {/* Bottom Left: Speedometer & RPM Gauges & Resource Bars */}
        <div className="flex items-end gap-4 pointer-events-auto">
          {/* Dial Gauge Container */}
          <div className="relative w-36 h-36 rounded-full glass-hud border border-white/5 flex items-center justify-center overflow-hidden shadow-2xl">
            {/* Circular Speed Ring Graphic */}
            <svg width="130" height="130" viewBox="0 0 140 140" className="absolute">
              {/* Outer track */}
              <circle cx="70" cy="70" r="56" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="6" />
              {/* Speed lines */}
              <path 
                d="M 21.6 102 A 56 56 0 1 1 118.4 102" 
                fill="none" 
                stroke="rgba(255, 255, 255, 0.1)" 
                strokeWidth="4" 
                strokeDasharray="2, 6" 
              />
              {/* RPM redline sector */}
              <path 
                d="M 97.5 40 A 56 56 0 0 1 118.4 102" 
                fill="none" 
                stroke="rgba(239, 68, 68, 0.45)" 
                strokeWidth="5" 
              />
              
              {/* Speed Pointer Needle */}
              <line 
                x1="70" y1="70" x2="70" y2="20" 
                stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round"
                className="speed-needle"
                style={{ transform: `rotate(${speedAngle}deg)` }}
              />
              
              {/* RPM Pointer Needle (Small Orange) */}
              <line 
                x1="70" y1="70" x2="70" y2="35" 
                stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round"
                className="speed-needle"
                style={{ transform: `rotate(${rpmAngle}deg)` }}
              />
              <circle cx="70" cy="70" r="6" fill="#03000b" stroke="#ffffff" strokeWidth="2" />
            </svg>

            {/* Telemetry text (overlayed in center of speedometer) */}
            <div className="absolute bottom-4 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-white font-mono leading-none tracking-tighter">
                {Math.floor(speed)}
              </span>
              <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-bold uppercase mt-0.5">
                KM/H
              </span>
              <span className="text-[8px] font-mono text-slate-500 mt-0.5">
                RPM {(rpm).toFixed(0)}
              </span>
            </div>
          </div>

          {/* Vertical Resource Bars (Health, Nitro, Fuel) */}
          <div className="flex flex-col gap-2 p-3 rounded-2xl glass-hud border border-white/5 w-44">
            {/* 1. Nitro Gauge */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[9px] font-mono text-slate-300">
                <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-cyan-400" /> NITRO</span>
                <span className="text-cyan-400 font-bold">{Math.floor(nitro)}%</span>
              </div>
              <div className="w-full bg-slate-800/40 h-2 rounded-full overflow-hidden border border-slate-700/20">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-pink-500 rounded-full transition-all duration-100 shadow-[0_0_8px_rgba(6,182,212,0.6)]"
                  style={{ width: `${nitro}%` }}
                />
              </div>
            </div>

            {/* 2. Bike Health Gauge */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[9px] font-mono text-slate-300">
                <span className="flex items-center gap-1"><Shield className="w-3 h-3 text-emerald-400" /> INTEGRITY</span>
                <span className="text-emerald-400 font-bold">{Math.floor(health)}%</span>
              </div>
              <div className="w-full bg-slate-800/40 h-2 rounded-full overflow-hidden border border-slate-700/20">
                <div 
                  className={`h-full rounded-full transition-all duration-150 ${
                    health > 50 ? 'bg-gradient-to-r from-emerald-500 to-green-400' :
                    health > 25 ? 'bg-gradient-to-r from-amber-500 to-orange-400 animate-pulse' :
                    'bg-gradient-to-r from-red-600 to-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]'
                  }`}
                  style={{ width: `${health}%` }}
                />
              </div>
            </div>

            {/* 3. Fuel Gauge */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[9px] font-mono text-slate-300">
                <span className="flex items-center gap-1"><Compass className="w-3 h-3 text-orange-400" /> FUEL RESERVE</span>
                <span className="text-orange-400 font-bold">{Math.floor(fuel)}%</span>
              </div>
              <div className="w-full bg-slate-800/40 h-2 rounded-full overflow-hidden border border-slate-700/20">
                <div 
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-300"
                  style={{ width: `${fuel}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Right: Minimap */}
        <div className="relative p-2 rounded-2xl glass-hud border border-white/5 w-40 h-40 shadow-2xl pointer-events-auto flex items-center justify-center">
          {/* Minimap SVG Frame */}
          <svg width={mapWidth} height={mapHeight} className="bg-slate-950/80 rounded-xl overflow-hidden border border-slate-800/80">
            {/* Grid overlay lines */}
            <line x1="0" y1="35" x2="140" y2="35" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="70" x2="140" y2="70" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="105" x2="140" y2="105" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="35" y1="0" x2="35" y2="140" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="70" y1="0" x2="70" y2="140" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="105" y1="0" x2="105" y2="140" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

            {/* Environmental sectors labels/sketches */}
            {/* City Road Network */}
            <rect x="10" y="80" width="40" height="40" rx="3" fill="none" stroke="rgba(6, 182, 212, 0.15)" strokeWidth="1.5" strokeDasharray="2, 2" />
            <text x="30" y="105" fill="rgba(6, 182, 212, 0.3)" fontSize="8" textAnchor="middle" fontFamily="monospace">CITY</text>
            
            {/* Cyber District (Center Left) */}
            <circle cx="35" cy="45" r="15" fill="none" stroke="rgba(139, 92, 246, 0.2)" strokeWidth="1" />
            <text x="35" y="47" fill="rgba(139, 92, 246, 0.3)" fontSize="7" textAnchor="middle" fontFamily="monospace">CYBER</text>
            
            {/* Forest Network (Top Center) */}
            <circle cx="70" cy="30" r="18" fill="none" stroke="rgba(16, 185, 129, 0.15)" strokeWidth="1.5" />
            <text x="70" y="32" fill="rgba(16, 185, 129, 0.25)" fontSize="7" textAnchor="middle" fontFamily="monospace">FOREST</text>

            {/* Desert sector (Bottom Right) */}
            <polygon points="90,130 130,90 130,130" fill="none" stroke="rgba(245, 158, 11, 0.15)" strokeWidth="1" />
            <text x="112" y="115" fill="rgba(245, 158, 11, 0.3)" fontSize="7" textAnchor="middle" fontFamily="monospace">DESERT</text>
            
            {/* Snow Mountains (Top Right) */}
            <polygon points="100,20 130,20 120,40" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            <text x="115" y="30" fill="rgba(255,255,255,0.3)" fontSize="7" textAnchor="middle" fontFamily="monospace">SNOW</text>
            
            {/* Space Stunt Park (Center) */}
            <rect x="55" y="60" width="30" height="25" rx="5" fill="none" stroke="rgba(236, 72, 153, 0.2)" strokeWidth="1" />
            <text x="70" y="75" fill="rgba(236, 72, 153, 0.35)" fontSize="7" textAnchor="middle" fontFamily="monospace">STUNT</text>

            {/* Flowing River Line */}
            <path d="M 0,60 C 30,70 60,50 85,90 C 110,130 140,140 140,140" fill="none" stroke="rgba(6, 182, 212, 0.25)" strokeWidth="2.5" opacity="0.6" />

            {/* Player Indicator (glowing green triangle) */}
            <polygon 
              points={`${mapX},${mapY - 4} ${mapX - 3.5},${mapY + 4.5} ${mapX + 3.5},${mapY + 4.5}`}
              fill="#10b981" 
              stroke="#ffffff"
              strokeWidth="1"
              style={{
                filter: 'drop-shadow(0 0 3px #10b981)',
                transformOrigin: `${mapX}px ${mapY}px`,
                // Point in direction of travel (using coordinate derivatives or heading)
                transform: `rotate(${Math.atan2(playerPos.x, playerPos.z) * (180 / Math.PI)}deg)`
              }}
            />
          </svg>
          <div className="absolute top-3 left-3 bg-slate-900/90 text-[8px] text-slate-400 px-1 py-0.5 rounded font-mono border border-slate-800/80">
            GPS MAP
          </div>
        </div>
      </div>

      {/* Crash Overlay Screen */}
      {isCrashed && (
        <div className="absolute inset-0 bg-red-950/60 backdrop-blur-sm pointer-events-auto flex flex-col items-center justify-center z-40">
          <div className="p-8 rounded-3xl bg-slate-950/90 border border-red-500/30 text-center shadow-[0_0_50px_rgba(239,68,68,0.45)] max-w-sm">
            <h2 className="text-3xl font-extrabold text-red-500 tracking-wider animate-pulse mb-2">
              BIKE WRECKED
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-6 font-mono">
              You suffered an extreme impact. The rider was thrown from the chassis.
            </p>
            {onResetCrash && (
              <button
                onClick={onResetCrash}
                className="px-6 py-3 bg-gradient-to-r from-red-600 to-orange-500 hover:brightness-110 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 hover:scale-105 shadow-[0_0_15px_rgba(239,68,68,0.4)]"
              >
                Respawn Rider
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
