import React from 'react';
import { 
  Zap, 
  Wind, 
  AlertTriangle, 
  Compass, 
  Activity, 
  RefreshCw 
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip 
} from 'recharts';
import EarthGlobe3D from '../components/EarthGlobe3D';
import LiveTimeline from '../components/LiveTimeline';
import RecommendationPanel from '../components/RecommendationPanel';
import AlertBanner from '../components/AlertBanner';

export default function Dashboard({ weatherState, weatherHistory, satellites, events, onRefresh }) {
  // Calculate aggregate metrics
  const maxRisk = React.useMemo(() => {
    let maxPct = 0;
    let level = 'Nominal';
    satellites.forEach(sat => {
      if (sat.risk_analysis) {
        const conf = sat.risk_analysis.confidence;
        const lvl = sat.risk_analysis.risk_level;
        // If critical or high, weight it higher
        let score = conf;
        if (lvl === 'Critical') score = conf + 100;
        if (lvl === 'High') score = conf + 50;
        
        if (score > maxPct) {
          maxPct = score;
          level = lvl;
        }
      }
    });
    // Return display risk level and max confidence
    return {
      level,
      score: Math.min(100, maxPct > 100 ? maxPct - 100 : maxPct)
    };
  }, [satellites]);

  const getRiskColor = (level) => {
    switch (level) {
      case 'Critical': return 'text-neon-red shadow-glow-red/25 border-neon-red/35';
      case 'High': return 'text-neon-amber shadow-glow-amber/25 border-neon-amber/35';
      case 'Moderate': return 'text-neon-purple shadow-glow-purple/25 border-neon-purple/35';
      case 'Nominal':
      default:
        return 'text-neon-cyan shadow-glow-cyan/25 border-neon-cyan/35';
    }
  };

  return (
    <div className="flex flex-col gap-5 p-1 flex-1 overflow-y-auto max-h-screen">
      {/* Dashboard Top Header Bar */}
      <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 shrink-0 select-none">
        <div>
          <h1 className="font-sans font-bold text-lg tracking-wider text-white uppercase glow-text-cyan">
            Mission Control Dashboard
          </h1>
          <p className="text-[10px] font-mono text-neon-cyan/50 mt-0.5">SECURE_OPERATIONAL_COMMAND_CENTER</p>
        </div>

        <button 
          onClick={onRefresh}
          className="flex items-center gap-2 px-3 py-1.5 rounded bg-space-gray/40 border border-cyan-500/15 font-mono text-[10px] text-slate-300 hover:text-white hover:border-cyan-500/30 transition-all duration-300 active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>RESYNC_TELEMETRY</span>
        </button>
      </div>

      {/* Flashing Alert Banner */}
      <AlertBanner 
        kpIndex={weatherState.kp_index} 
        flareClass={weatherState.flare_class} 
      />

      {/* TOP ROW: Live Telemetry Gauges / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0 select-none">
        
        {/* Card 1: KP Index */}
        <div className="p-4 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex justify-between items-center relative overflow-hidden">
          <div className="flex flex-col gap-1 z-10">
            <span className="font-mono text-[10px] text-neon-cyan/60 font-bold uppercase tracking-wider">Geomagnetic KP Index</span>
            <span className="text-2xl font-bold telemetry text-white">{weatherState.kp_index}</span>
            <span className={`text-[9px] font-bold font-mono uppercase ${
              weatherState.kp_index >= 7 ? 'text-neon-red' : 
              weatherState.kp_index >= 5 ? 'text-neon-amber' : 'text-neon-cyan'
            }`}>
              STATUS: {
                weatherState.kp_index >= 7 ? 'SEVERE STORM' : 
                weatherState.kp_index >= 5 ? 'ACTIVE STORM' : 'NOMINAL'
              }
            </span>
          </div>
          <Activity className="w-10 h-10 text-neon-cyan/15 z-0" />
          {/* Glowing particle dots based on intensity */}
          <div className={`absolute w-1.5 h-1.5 rounded-full top-3 right-3 animate-ping ${
            weatherState.kp_index >= 5 ? 'bg-neon-red' : 'bg-neon-cyan'
          }`} />
        </div>

        {/* Card 2: Solar Wind Speed */}
        <div className="p-4 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex justify-between items-center relative overflow-hidden">
          <div className="flex flex-col gap-1 z-10">
            <span className="font-mono text-[10px] text-neon-cyan/60 font-bold uppercase tracking-wider">Solar Wind Speed</span>
            <span className="text-2xl font-bold telemetry text-white">{weatherState.solar_wind_speed} <span className="text-xs text-slate-400">km/s</span></span>
            <span className="text-[9px] font-mono text-slate-400 uppercase">SPEED_COEFFICIENT</span>
          </div>
          <Wind className="w-10 h-10 text-neon-cyan/15 z-0" />
        </div>

        {/* Card 3: Solar Flare Status */}
        <div className="p-4 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex justify-between items-center relative overflow-hidden">
          <div className="flex flex-col gap-1 z-10">
            <span className="font-mono text-[10px] text-neon-cyan/60 font-bold uppercase tracking-wider">Active Solar Flare</span>
            <span className="text-2xl font-bold telemetry text-white uppercase">{weatherState.flare_class !== 'None' ? weatherState.flare_class : 'NONE'}</span>
            <span className={`text-[9px] font-bold font-mono uppercase ${
              weatherState.flare_class !== 'None' ? 'text-neon-pink animate-pulse' : 'text-slate-400'
            }`}>
              {weatherState.flare_class !== 'None' ? 'ENERGY_SPIKE_DETECTED' : 'QUIET_MAGNETOSPHERE'}
            </span>
          </div>
          <Zap className="w-10 h-10 text-neon-cyan/15 z-0" />
        </div>

        {/* Card 4: AI Prediction Risk Gauge */}
        <div className={`p-4 rounded-lg border bg-space-dark/60 glass-panel flex justify-between items-center relative overflow-hidden ${getRiskColor(maxRisk.level)}`}>
          <div className="flex flex-col gap-1 z-10">
            <span className="font-mono text-[10px] text-neon-cyan/60 font-bold uppercase tracking-wider">Max Outage Risk</span>
            <span className="text-2xl font-bold telemetry text-white">{maxRisk.score}%</span>
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider">
              LEVEL: {maxRisk.level}
            </span>
          </div>
          <AlertTriangle className="w-10 h-10 opacity-10 z-0" />
        </div>

      </div>

      {/* MIDDLE ROW: 3D Globe + Sidebar Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-[380px]">
        {/* 3D Earth Orbit Map */}
        <div className="lg:col-span-7 h-[380px] lg:h-auto flex flex-col">
          <EarthGlobe3D 
            kpIndex={weatherState.kp_index} 
            flareClass={weatherState.flare_class}
            satellites={satellites}
          />
        </div>

        {/* AI Recommendations Panel */}
        <div className="lg:col-span-5 h-[380px] lg:h-auto flex flex-col gap-4">
          <div className="flex-1 min-h-0">
            <RecommendationPanel satellites={satellites} kpIndex={weatherState.kp_index} />
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: Live Log Feed + Historical Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 shrink-0 select-none">
        
        {/* Events Feed */}
        <div className="lg:col-span-5">
          <LiveTimeline events={events} />
        </div>

        {/* Historic KP Index Trends */}
        <div className="lg:col-span-7 flex flex-col border border-cyan-500/10 rounded-lg p-4 bg-space-dark/60 glass-panel overflow-hidden">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="font-sans font-bold text-xs tracking-wider text-white uppercase flex items-center gap-2">
              <Compass className="w-4 h-4 text-neon-cyan" />
              Geomagnetic Activity History (24 Hours)
            </h3>
            <span className="font-mono text-[9px] text-neon-cyan/50">TIMELINE_ANALYTICS</span>
          </div>

          <div className="flex-1 w-full h-[180px] min-h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weatherHistory} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorKp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="time" 
                  stroke="rgba(6, 182, 212, 0.4)" 
                  tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 8, fontFamily: 'Share Tech Mono' }}
                />
                <YAxis 
                  domain={[0, 9]}
                  stroke="rgba(6, 182, 212, 0.4)" 
                  tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 8, fontFamily: 'Share Tech Mono' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: 'rgba(8, 10, 26, 0.9)', 
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                    borderRadius: '6px',
                    fontFamily: 'Share Tech Mono',
                    fontSize: '10px',
                    color: '#fff'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="kp_index" 
                  name="KP Index"
                  stroke="#06b6d4" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorKp)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}
