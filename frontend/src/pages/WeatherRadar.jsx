import React from 'react';
import { Radio, Wind, ShieldAlert, Thermometer, Database } from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';
import RadarSweep from '../components/RadarSweep';

export default function WeatherRadar({ weatherState, weatherHistory, satellites }) {
  // Generate random magnetic fields for presentation detail
  const bzField = React.useMemo(() => {
    // Bz negative = storm activity
    if (weatherState.kp_index >= 7) return -14.2;
    if (weatherState.kp_index >= 5) return -6.8;
    return 1.4;
  }, [weatherState.kp_index]);

  return (
    <div className="flex flex-col gap-5 p-1 flex-1 overflow-y-auto max-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 shrink-0 select-none">
        <div>
          <h1 className="font-sans font-bold text-lg tracking-wider text-white uppercase glow-text-cyan">
            Space Weather Radar
          </h1>
          <p className="text-[10px] font-mono text-neon-cyan/50 mt-0.5">HELIOPHYSICS_ATMOSPHERIC_SENSING_GRID</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 items-start">
        
        {/* Left: 2D Radar sweep component */}
        <div className="lg:col-span-5 flex flex-col gap-4 select-none">
          <div className="border border-cyan-500/10 rounded-lg bg-space-dark/60 p-4 glass-panel flex flex-col gap-3">
            <h3 className="font-mono text-xs text-white font-bold uppercase tracking-wider flex items-center gap-2">
              <Radio className="w-4 h-4 text-neon-cyan animate-pulse" />
              Constellation Radar Sweep
            </h3>
            <p className="text-xs text-slate-400">Tactical 2D representation of LEO, MEO, and GEO orbits. Blips represent active orbital units; blinking indicators represent degraded or critical states.</p>
            <RadarSweep satellites={satellites} />
          </div>
        </div>

        {/* Right: Telemetry grid logs and Gauges */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          
          {/* Detailed Solar Wind Sensor Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono select-none">
            
            {/* Sensor 1: Solar wind density */}
            <div className="p-3.5 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex flex-col gap-1.5 relative overflow-hidden">
              <span className="text-slate-500 text-[9px] uppercase tracking-wider">Proton Density</span>
              <span className="text-xl font-bold text-white telemetry">{weatherState.solar_wind_density} <span className="text-xs text-slate-400">p/cm³</span></span>
              <div className="w-full h-1 bg-space-black rounded-full overflow-hidden mt-1 border border-cyan-500/5">
                <div 
                  className="h-full bg-neon-cyan transition-all duration-300"
                  style={{ width: `${Math.min(100, (weatherState.solar_wind_density / 50) * 100)}%` }}
                />
              </div>
            </div>

            {/* Sensor 2: Interplanetary Magnetic Field (IMF Bz) */}
            <div className={`p-3.5 rounded-lg border bg-space-dark/60 glass-panel flex flex-col gap-1.5 relative overflow-hidden ${
              bzField < 0 ? 'border-neon-red/25 text-neon-red' : 'border-cyan-500/10 text-neon-cyan'
            }`}>
              <span className="text-slate-500 text-[9px] uppercase tracking-wider">IMF Bz Field Strength</span>
              <span className="text-xl font-bold text-white telemetry">{bzField} <span className="text-xs text-slate-400">nT</span></span>
              <span className="text-[8px] font-bold mt-1 uppercase">
                {bzField < 0 ? 'MAGNETIC_FIELD_OPEN' : 'SHIELDING_NOMINAL'}
              </span>
            </div>

            {/* Sensor 3: Radiative Solar Flux */}
            <div className="p-3.5 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex flex-col gap-1.5 relative overflow-hidden">
              <span className="text-slate-500 text-[9px] uppercase tracking-wider">Solar Flux (F10.7)</span>
              <span className="text-xl font-bold text-white telemetry">{weatherState.flare_class !== 'None' ? '285.4' : '112.8'} <span className="text-xs text-slate-400">sfu</span></span>
              <span className="text-[8px] text-slate-400 mt-1 uppercase font-bold">EMISSION_FACTOR</span>
            </div>

          </div>

          {/* Time Series chart: Solar Wind Speed */}
          <div className="p-4 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex flex-col gap-3">
            <div className="flex items-center justify-between font-mono select-none">
              <h3 className="text-xs text-white font-bold uppercase tracking-wider flex items-center gap-2">
                <Wind className="w-4 h-4 text-neon-cyan" />
                Solar Wind Velocity History (24h)
              </h3>
              <span className="text-[9px] text-neon-cyan/50">SENSOR: W-V-99</span>
            </div>

            <div className="w-full h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weatherHistory} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSpeed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#a78bfa" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(6, 182, 212, 0.05)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="rgba(6, 182, 212, 0.3)" 
                    tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 8, fontFamily: 'Share Tech Mono' }}
                  />
                  <YAxis 
                    domain={[300, 1500]}
                    stroke="rgba(6, 182, 212, 0.3)" 
                    tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 8, fontFamily: 'Share Tech Mono' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'rgba(8, 10, 26, 0.9)', 
                      border: '1px solid rgba(139, 92, 246, 0.3)',
                      borderRadius: '6px',
                      fontFamily: 'Share Tech Mono',
                      fontSize: '10px',
                      color: '#fff'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="solar_wind_speed" 
                    name="Wind Speed"
                    stroke="#8b5cf6" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorSpeed)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
