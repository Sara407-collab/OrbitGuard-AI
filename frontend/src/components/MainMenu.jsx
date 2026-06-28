import React, { useState, useEffect } from 'react';
import { Play, Settings, Trophy, Award, Key, Volume2, VolumeX, ShieldAlert, Sparkles } from 'lucide-react';
import { bikeGameService } from '../services/bikeGameService';

const TRACKS = [
  { id: 'city', name: 'Metropolitan Highway', desc: 'Asphalt roads, tight tunnels, and long straight bridges.', terrain: 'Asphalt' },
  { id: 'forest', name: 'Redwood Forest Trail', desc: 'Slippery mud, dirt ramps, and log bridges crossing rivers.', terrain: 'Mud' },
  { id: 'desert', name: 'Sahara Sand Dunes', desc: 'Vast sand drifts, steep ramp jumps, and rocky gaps.', terrain: 'Sand' },
  { id: 'snow', name: 'Alps Snow Mountain', desc: 'Icy curves, snowy cliffs, and massive high-air jumps.', terrain: 'Snow' },
  { id: 'cyberpunk', name: 'Neo Cyberpunk Loop', desc: 'Glowing neon loops, speed pads, and zero-gravity platforms.', terrain: 'Asphalt' },
  { id: 'space', name: 'Infinity Stunt Park', desc: 'Space-themed orbital tubes, anti-gravity vertical ramps, and huge black holes.', terrain: 'Zero-G' }
];

export default function MainMenu({
  profile,
  onStartGame,   // Callback when a game mode is started
  onEnterGarage, // Callback to open the garage
  musicVolume,
  sfxVolume,
  onMusicVolumeChange,
  onSFXVolumeChange
}) {
  const [menuView, setMenuView] = useState('main'); // 'main', 'modes', 'leaderboards', 'settings'
  const [selectedMode, setSelectedMode] = useState(null); // 'freeroam', 'career', 'time_trial', 'stunt', 'police'
  const [leaderboardMode, setLeaderboardMode] = useState('time_trial');
  const [leaderboardTrack, setLeaderboardTrack] = useState('city');
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  // Load Leaderboard entries when tabs are changed
  useEffect(() => {
    if (menuView === 'leaderboards') {
      const fetchScores = async () => {
        setLoadingLeaderboard(true);
        try {
          const scores = await bikeGameService.getLeaderboard(leaderboardMode, leaderboardTrack);
          setLeaderboardEntries(scores);
        } catch (e) {
          console.error(e);
        }
        setLoadingLeaderboard(false);
      };
      fetchScores();
    }
  }, [menuView, leaderboardMode, leaderboardTrack]);

  // Career/Story chapters
  const careerChapters = [
    { id: 'chap_1', name: 'Chapter 1: The Asphalt Rookie', target: 'Finish Highway under 40s', reward: 500, completed: profile.xp >= 400 },
    { id: 'chap_2', name: 'Chapter 2: Mud & Glory', target: 'Earn 3,000 stunt points in Forest', reward: 800, completed: profile.xp >= 1000 },
    { id: 'chap_3', name: 'Chapter 3: Dune Slider', target: 'Escape a 2-Star Police Chase in Desert', reward: 1200, completed: profile.xp >= 2000 },
    { id: 'chap_4', name: 'Chapter 4: Cyber Legend', target: 'Finish Neon Loop under 35s', reward: 2000, completed: profile.xp >= 3500 }
  ];

  // Achievements evaluation
  const achievementsList = [
    { name: 'Backflip Rookie', desc: 'Perform a single backflip stunt.', unlocked: profile.xp >= 150 },
    { name: 'Drift Apprentice', desc: 'Perform drifting maneuvers.', unlocked: profile.xp >= 500 },
    { name: 'High-Speed Flyer', desc: 'Jump higher than 15 meters.', unlocked: profile.xp >= 1200 },
    { name: 'Speed Demon 200', desc: 'Exceed 200 km/h on a superbike.', unlocked: profile.xp >= 2200 },
    { name: 'Stunt Legend 10K', desc: 'Score a 10,000+ points combo.', unlocked: profile.xp >= 3500 }
  ];

  const handleStartMode = (modeId, trackId = 'city') => {
    onStartGame(modeId, trackId);
  };

  return (
    <div className="absolute inset-0 bg-[#03000b]/80 backdrop-blur-md flex items-center justify-center font-sans z-10 text-slate-100 overflow-hidden">
      {/* Background Neon Grid */}
      <div className="absolute inset-0 grid-overlay opacity-30 pointer-events-none" />

      {/* Main glass panel */}
      <div className="relative w-full max-w-5xl h-[85vh] rounded-3xl glass-hud border border-white/10 flex flex-col overflow-hidden shadow-[0_0_50px_rgba(6,182,212,0.15)] mx-4">
        {/* Header */}
        <header className="p-6 border-b border-white/5 flex justify-between items-center bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-indigo-500">
                EXTREME BIKE RIDER 3D
              </h1>
              <p className="text-[10px] uppercase font-mono tracking-[0.3em] text-slate-400 mt-0.5">
                AAA 3D Motorcycle Physics Simulation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex flex-col text-right font-mono">
              <span className="text-[9px] text-slate-500">WALLET</span>
              <span className="text-sm font-bold text-amber-300">${profile.coins.toLocaleString()}</span>
            </div>
            <div className="h-6 w-px bg-white/5" />
            <div className="flex flex-col text-right font-mono">
              <span className="text-[9px] text-slate-500">XP SCORE</span>
              <span className="text-sm font-bold text-cyan-400">{profile.xp}</span>
            </div>
          </div>
        </header>

        {/* Inner Content Grid */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left Column: Menu Actions */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-white/5 flex flex-col bg-slate-950/20 p-6 overflow-y-auto">
            {menuView === 'main' && (
              <div className="space-y-4 my-auto">
                <button 
                  onClick={() => setMenuView('modes')}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-indigo-600 hover:brightness-110 text-white font-extrabold text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-transform hover:scale-[1.02] shadow-[0_0_20px_rgba(6,182,212,0.3)] shadow-cyan-500/10 pointer-events-auto"
                >
                  <Play className="w-5 h-5 fill-white" /> Start Riding
                </button>

                <button 
                  onClick={onEnterGarage}
                  className="w-full py-3.5 px-6 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-white/5 hover:border-cyan-500/30 text-slate-200 hover:text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-colors pointer-events-auto"
                >
                  <Settings className="w-4.5 h-4.5 text-cyan-400" /> Enter Garage
                </button>

                <button 
                  onClick={() => setMenuView('leaderboards')}
                  className="w-full py-3.5 px-6 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-white/5 hover:border-cyan-500/30 text-slate-200 hover:text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-colors pointer-events-auto"
                >
                  <Trophy className="w-4.5 h-4.5 text-amber-400" /> Leaderboards
                </button>

                <button 
                  onClick={() => setMenuView('settings')}
                  className="w-full py-3.5 px-6 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-white/5 hover:border-cyan-500/30 text-slate-200 hover:text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-colors pointer-events-auto"
                >
                  <Key className="w-4.5 h-4.5 text-indigo-400" /> Controls & Audio
                </button>
              </div>
            )}

            {/* Back button wrapper for subviews */}
            {menuView !== 'main' && (
              <div className="flex flex-col h-full justify-between">
                <button 
                  onClick={() => {
                    setMenuView('main');
                    setSelectedMode(null);
                  }}
                  className="mb-4 py-2 px-4 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors pointer-events-auto"
                >
                  &larr; Back to Menu
                </button>

                {/* Subview left panels */}
                {menuView === 'modes' && (
                  <div className="space-y-3 pointer-events-auto">
                    {[
                      { id: 'freeroam', name: 'Free Roam', desc: 'No limits. Explore the colorful open-world, pull off stunt jumps, and discover secret areas.' },
                      { id: 'career', name: 'Career / Story', desc: 'Complete chapters to progress. Earn bonus cash prizes and rank up.' },
                      { id: 'time_trial', name: 'Time Trials', desc: 'Race against the clock. Top speed and precise braking are key.' },
                      { id: 'stunt', name: 'Stunt Challenge', desc: 'Perform backflips, frontflips, supermans, and compile massive combo scores.' },
                      { id: 'police', name: 'Police Chase', desc: 'Outrun the cop patrols. Evade roadblocks and hold onto your coins!' }
                    ].map(mode => (
                      <button
                        key={mode.id}
                        onClick={() => setSelectedMode(mode.id)}
                        className={`w-full p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                          selectedMode === mode.id
                            ? 'bg-cyan-950/20 border-cyan-400 text-cyan-400'
                            : 'bg-slate-900/40 border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="font-extrabold text-xs uppercase tracking-wide">{mode.name}</span>
                        <span className="text-[10px] leading-snug opacity-75">{mode.desc}</span>
                      </button>
                    ))}
                  </div>
                )}
                
                <div /> {/* spacing spacer */}
              </div>
            )}
          </div>

          {/* Right Column: Detailed View Content */}
          <div className="flex-1 p-6 flex flex-col overflow-y-auto bg-slate-950/10">
            {/* V1: PROFILE OVERVIEW (shown on Main Menu View) */}
            {menuView === 'main' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                {/* Rider Stats Card */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-950/30 border border-slate-900">
                    <h3 className="text-xs font-mono tracking-widest text-indigo-400 uppercase mb-3 font-bold">
                      Rider Profile Status
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-cyan-950/30 border-2 border-cyan-500 flex items-center justify-center text-cyan-400 text-2xl font-black font-mono shadow-[0_0_15px_rgba(6,182,212,0.25)]">
                        R
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white">{profile.username}</h4>
                        <p className="text-[10px] font-mono text-slate-400">
                          Active Bike: <span className="text-cyan-300 font-bold capitalize">{profile.selected_bike}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/30 border border-slate-900 space-y-3">
                    <h3 className="text-xs font-mono tracking-widest text-cyan-400 uppercase font-bold">
                      Rider Achievements
                    </h3>
                    <div className="space-y-2.5">
                      {achievementsList.map((ach, idx) => (
                        <div key={idx} className="flex justify-between items-start text-xs border-b border-slate-900 pb-2 last:border-b-0 last:pb-0">
                          <div className="pr-2">
                            <h4 className={`font-bold ${ach.unlocked ? 'text-slate-200' : 'text-slate-500'}`}>
                              {ach.name}
                            </h4>
                            <p className="text-[10px] text-slate-500 leading-tight">{ach.desc}</p>
                          </div>
                          <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded ${
                            ach.unlocked 
                              ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-500/25' 
                              : 'bg-slate-900 text-slate-500 border border-slate-800'
                          }`}>
                            {ach.unlocked ? 'UNLOCKED' : 'LOCKED'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bike Collection Card */}
                <div className="p-4 rounded-2xl bg-slate-950/30 border border-slate-900 flex flex-col">
                  <h3 className="text-xs font-mono tracking-widest text-amber-500 uppercase mb-3 font-bold">
                    Garage Collection
                  </h3>
                  <div className="flex-1 grid grid-cols-2 gap-3">
                    {['sportbike', 'dirtbike', 'cruiser', 'chopper', 'hoverbike'].map(bikeId => {
                      const unlocked = profile.unlocked_bikes.includes(bikeId);
                      const active = profile.selected_bike === bikeId;
                      return (
                        <div 
                          key={bikeId}
                          className={`p-3 rounded-xl border flex flex-col justify-between ${
                            active ? 'bg-cyan-950/20 border-cyan-500/40 text-cyan-300' :
                            unlocked ? 'bg-slate-900/60 border-slate-800 text-slate-300' :
                            'bg-slate-950/40 border-slate-950 text-slate-600 opacity-60'
                          }`}
                        >
                          <span className="text-[9px] font-mono tracking-widest uppercase text-slate-500">
                            {bikeId === 'hoverbike' ? 'GRAV HOVER' : 'MOTORCYCLE'}
                          </span>
                          <span className="font-extrabold text-xs capitalize leading-tight mt-1">{bikeId}</span>
                          <span className="text-[9px] font-mono font-bold mt-2">
                            {active ? 'ACTIVE' : unlocked ? 'OWNED' : 'LOCKED'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* V2: START GAME SECTORS (shown under Start Riding -> Mode) */}
            {menuView === 'modes' && (
              <div className="flex-1 flex flex-col justify-between">
                {selectedMode === null ? (
                  <div className="my-auto text-center py-12 pointer-events-none">
                    <Award className="w-12 h-12 text-slate-500 mx-auto animate-pulse mb-3" />
                    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-widest">
                      Select a Game Mode
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Choose from the options on the left to begin your riding experience.
                    </p>
                  </div>
                ) : selectedMode === 'freeroam' || selectedMode === 'police' ? (
                  /* Free Roam and Police Modes just require clicking Play */
                  <div className="my-auto space-y-6 max-w-md mx-auto pointer-events-auto">
                    <div className="bg-slate-950/40 p-6 rounded-3xl border border-slate-900 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                        <ShieldAlert className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-black uppercase text-white">
                        {selectedMode === 'police' ? 'Wanted Pursuit' : 'Free Roam Explorer'}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {selectedMode === 'police' 
                          ? 'Start with a 2-Star Wanted level in the neon city. Dodge cops, jump ramp setups, and hold onto your bike wallet. Escaping raises rewards!' 
                          : 'Explore the vast 3D environment including mountains, beaches, forests, highway tunnels, and vertical stunt loops at your own leisure.'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleStartMode(selectedMode)}
                      className="w-full py-4 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-white font-extrabold text-sm uppercase tracking-widest rounded-xl transition-all hover:scale-102"
                    >
                      Launch Simulation
                    </button>
                  </div>
                ) : selectedMode === 'career' ? (
                  /* Career / Story Chapter list */
                  <div className="space-y-4 pointer-events-auto">
                    <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                      <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Career Story Progression</h4>
                    </div>
                    <div className="space-y-3">
                      {careerChapters.map(chap => (
                        <div key={chap.id} className="p-4 bg-slate-950/40 rounded-2xl border border-slate-900 flex justify-between items-center">
                          <div>
                            <span className="text-[9px] font-mono tracking-widest text-slate-500 block">STORY EVENT</span>
                            <h4 className="text-xs font-extrabold text-slate-200">{chap.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-1">Goal: {chap.target}</p>
                            <span className="text-[9px] font-mono text-amber-400 font-bold block mt-1">REWARD: ${chap.reward}</span>
                          </div>
                          
                          <button
                            onClick={() => handleStartMode('career', 'city')} // Runs under career logic
                            disabled={!chap.completed && profile.xp < (chap.id === 'chap_2' ? 400 : chap.id === 'chap_3' ? 1000 : 2000)}
                            className={`px-4 py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${
                              chap.completed 
                                ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-500/20 hover:brightness-110' 
                                : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed'
                            }`}
                          >
                            {chap.completed ? 'Replay' : 'Play'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Time Trials & Stunt Challenges: select Track */
                  <div className="space-y-4 pointer-events-auto">
                    <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                      <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                        {selectedMode === 'time_trial' ? 'Select Time Trial Course' : 'Select Stunt Arena'}
                      </h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {TRACKS.map(track => (
                        <button
                          key={track.id}
                          onClick={() => handleStartMode(selectedMode, track.id)}
                          className="p-4 bg-slate-950/40 hover:bg-slate-900/50 rounded-2xl border border-slate-900 hover:border-cyan-500/30 text-left flex flex-col justify-between gap-3 transition-all"
                        >
                          <div>
                            <span className="px-2 py-0.5 rounded bg-slate-900 text-[8px] font-mono font-bold text-indigo-400 border border-slate-800">
                              {track.terrain} SURFACE
                            </span>
                            <h4 className="text-xs font-black text-white uppercase tracking-wide mt-2">{track.name}</h4>
                            <p className="text-[10px] text-slate-400 leading-tight mt-1">{track.desc}</p>
                          </div>
                          <span className="text-[9px] font-mono font-bold text-cyan-400 tracking-wider">
                            RACE NOW &rarr;
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* V3: LEADERBOARD OVERVIEW */}
            {menuView === 'leaderboards' && (
              <div className="space-y-4 flex flex-col h-full pointer-events-auto">
                {/* Filters */}
                <div className="flex gap-4">
                  {/* Mode select */}
                  <select 
                    value={leaderboardMode} 
                    onChange={(e) => setLeaderboardMode(e.target.value)}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold font-mono text-slate-200 outline-none"
                  >
                    <option value="time_trial">Time Trial Times</option>
                    <option value="stunt_championship">Stunt Points</option>
                  </select>

                  {/* Track select */}
                  <select 
                    value={leaderboardTrack} 
                    onChange={(e) => setLeaderboardTrack(e.target.value)}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold font-mono text-slate-200 outline-none"
                  >
                    {TRACKS.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                {/* Score Listing Table */}
                <div className="flex-1 bg-slate-950/40 rounded-2xl border border-slate-900 p-4 overflow-y-auto">
                  {loadingLeaderboard ? (
                    <div className="h-full flex items-center justify-center text-xs font-mono text-cyan-400 animate-pulse">
                      Retrieving database records...
                    </div>
                  ) : leaderboardEntries.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs font-mono text-slate-500">
                      No records submitted for this sector yet. Be the first!
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-mono">
                          <th className="py-2">Rank</th>
                          <th className="py-2">Rider</th>
                          <th className="py-2 text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboardEntries.map((entry, idx) => (
                          <tr key={idx} className="border-b border-slate-900/50 last:border-b-0">
                            <td className="py-3 font-mono font-extrabold text-cyan-400">
                              #{idx + 1}
                            </td>
                            <td className="py-3 font-semibold text-slate-200">
                              {entry.username}
                            </td>
                            <td className="py-3 text-right font-mono font-bold text-amber-300">
                              {leaderboardMode === 'time_trial' 
                                ? `${entry.score.toFixed(2)}s` 
                                : `${Math.floor(entry.score).toLocaleString()} pts`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* V4: SETTINGS VIEW */}
            {menuView === 'settings' && (
              <div className="space-y-6 max-w-lg mx-auto pointer-events-auto w-full my-auto">
                <div className="p-5 bg-slate-950/40 rounded-3xl border border-slate-900 space-y-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-cyan-400 border-b border-slate-900 pb-2">
                    Audio Mix Levels
                  </h3>
                  
                  {/* Music Volume Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span>Ambient Synthesizer</span>
                      <span>{Math.round(musicVolume * 100)}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {musicVolume === 0 ? <VolumeX className="w-4.5 h-4.5 text-slate-500" /> : <Volume2 className="w-4.5 h-4.5 text-cyan-400" />}
                      <input 
                        type="range" 
                        min="0" max="1" step="0.05" 
                        value={musicVolume} 
                        onChange={(e) => onMusicVolumeChange(parseFloat(e.target.value))}
                        className="flex-1 accent-cyan-400 cursor-pointer h-1 bg-slate-800 rounded-full"
                      />
                    </div>
                  </div>

                  {/* SFX Volume Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span>Engine & Wind Effects</span>
                      <span>{Math.round(sfxVolume * 100)}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {sfxVolume === 0 ? <VolumeX className="w-4.5 h-4.5 text-slate-500" /> : <Volume2 className="w-4.5 h-4.5 text-cyan-400" />}
                      <input 
                        type="range" 
                        min="0" max="1" step="0.05" 
                        value={sfxVolume} 
                        onChange={(e) => onSFXVolumeChange(parseFloat(e.target.value))}
                        className="flex-1 accent-cyan-400 cursor-pointer h-1 bg-slate-800 rounded-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Keyboard configurations */}
                <div className="p-5 bg-slate-950/40 rounded-3xl border border-slate-900 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400 border-b border-slate-900 pb-2">
                    Keyboard Bindings
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Throttle</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">W / Up</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Rear Brake</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">S / Down</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Steer / Lean</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">A,D / Left,Right</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Nitro Boost</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">Left Shift</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Stunt: Superman</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">1</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Stunt: No-Hands</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">2</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Handbrake Drift</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">Space</kbd>
                    </div>
                    <div className="flex justify-between border-b border-slate-900/60 pb-1">
                      <span className="text-slate-400">Change Camera</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">C</kbd>
                    </div>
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
