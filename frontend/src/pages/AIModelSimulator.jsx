import React, { useState } from 'react';
import { Cpu, HelpCircle, Activity, Sparkles } from 'lucide-react';
import { api } from '../services/api';

export default function AIModelSimulator() {
  // Input parameters
  const [kpIndex, setKpIndex] = useState(2.0);
  const [windSpeed, setWindSpeed] = useState(400);
  const [windDensity, setWindDensity] = useState(5.0);
  const [flareClass, setFlareClass] = useState('None');
  const [orbit, setOrbit] = useState('LEO');
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRunInference = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api.prediction.analyze(
        kpIndex,
        windSpeed,
        windDensity,
        flareClass,
        orbit
      );
      setResult(data.analysis);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (level) => {
    switch (level) {
      case 'Critical': return 'bg-red-500/10 border-red-500/40 text-neon-red shadow-glow-red/20';
      case 'High': return 'bg-amber-500/10 border-amber-500/40 text-neon-amber shadow-glow-amber/20';
      case 'Moderate': return 'bg-purple-500/10 border-purple-500/40 text-neon-purple shadow-glow-purple/20';
      case 'Nominal':
      default:
        return 'bg-cyan-500/10 border-cyan-500/40 text-neon-cyan shadow-glow-cyan/20';
    }
  };

  return (
    <div className="flex flex-col gap-5 p-1 flex-1 overflow-y-auto max-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 shrink-0 select-none">
        <div>
          <h1 className="font-sans font-bold text-lg tracking-wider text-white uppercase glow-text-cyan">
            AI Risk Simulator
          </h1>
          <p className="text-[10px] font-mono text-neon-cyan/50 mt-0.5">NEURAL_NETWORK_PREDICTIVE_ANALYTICS</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 items-start">
        
        {/* Left Side: Simulation Inputs Form */}
        <form onSubmit={handleRunInference} className="lg:col-span-6 flex flex-col gap-4 border border-cyan-500/10 rounded-lg p-5 bg-space-dark/60 glass-panel">
          
          <div className="flex items-center gap-2 select-none border-b border-cyan-500/10 pb-2.5">
            <Cpu className="w-5 h-5 text-neon-cyan" />
            <h2 className="font-mono text-xs text-white font-bold uppercase tracking-wider">Configure Telemetry Vector</h2>
          </div>

          {/* Slider 1: KP Index */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5">
                GEOMAGNETIC KP INDEX 
                <span className="text-[8px] text-slate-500 cursor-help" title="Index of geomagnetic storm activity (0 to 9)">[?]</span>
              </span>
              <span className="text-neon-cyan font-bold text-xs">{kpIndex}</span>
            </div>
            <input 
              type="range" 
              min="0.0" 
              max="9.0" 
              step="0.1"
              value={kpIndex}
              onChange={(e) => setKpIndex(parseFloat(e.target.value))}
              className="w-full accent-neon-cyan h-1 bg-space-black rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Slider 2: Solar Wind Speed */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <div className="flex justify-between items-center text-slate-300">
              <span>SOLAR WIND SPEED (km/s)</span>
              <span className="text-neon-purple font-bold text-xs">{windSpeed} km/s</span>
            </div>
            <input 
              type="range" 
              min="300" 
              max="1500" 
              step="10"
              value={windSpeed}
              onChange={(e) => setWindSpeed(parseInt(e.target.value))}
              className="w-full accent-neon-purple h-1 bg-space-black rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Slider 3: Solar Wind Density */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <div className="flex justify-between items-center text-slate-300">
              <span>SOLAR WIND PROTON DENSITY (p/cm³)</span>
              <span className="text-white font-bold text-xs">{windDensity} p/cm³</span>
            </div>
            <input 
              type="range" 
              min="1.0" 
              max="60.0" 
              step="0.5"
              value={windDensity}
              onChange={(e) => setWindDensity(parseFloat(e.target.value))}
              className="w-full accent-white h-1 bg-space-black rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Flare Class Dropdown */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <label className="text-slate-300 uppercase">Solar Flare Class Intensity</label>
            <select
              value={flareClass}
              onChange={(e) => setFlareClass(e.target.value)}
              className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50 cursor-pointer"
            >
              <option value="None">None (Quiet Sun)</option>
              <option value="B">Class B (Sub-flare)</option>
              <option value="C">Class C (Common / Minor)</option>
              <option value="M">Class M (Moderate Storm Spike)</option>
              <option value="X">Class X (Severe Earth-Facing Eruption)</option>
            </select>
          </div>

          {/* Target Orbit Buttons */}
          <div className="flex flex-col gap-2 font-mono text-[10px] select-none">
            <span className="text-slate-300">TARGET ORBIT SEGMENTATION</span>
            <div className="grid grid-cols-3 gap-2">
              {['LEO', 'MEO', 'GEO'].map(o => (
                <button
                  type="button"
                  key={o}
                  onClick={() => setOrbit(o)}
                  className={`py-2 rounded border tracking-wider font-bold transition-all duration-300 ${
                    orbit === o 
                      ? 'bg-neon-cyan/15 text-neon-cyan border-neon-cyan/50 shadow-glow-cyan/15'
                      : 'bg-space-black/35 border-cyan-500/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-neon-purple hover:bg-neon-purple/80 text-white font-mono text-xs py-3 rounded tracking-widest uppercase font-bold transition-all duration-300 hover:shadow-glow-purple/20 active:scale-95 disabled:opacity-40 select-none"
          >
            {loading ? 'CALCULATING_RISK_MATRICES...' : 'EXECUTE_ML_INFERENCE'}
          </button>

        </form>

        {/* Right Side: Inference Result Readout */}
        <div className="lg:col-span-6 h-full">
          {error && (
            <div className="p-4 border border-neon-red/35 bg-red-500/10 rounded-lg text-neon-red font-mono text-xs">
              ERROR: {error}
            </div>
          )}

          {!result ? (
            <div className="h-[380px] border border-cyan-500/10 rounded-lg bg-space-dark/40 flex flex-col items-center justify-center p-6 text-center glass-panel select-none">
              <Activity className="w-12 h-12 text-neon-purple/25 animate-pulse mb-3" />
              <h3 className="font-mono text-xs text-slate-400 font-bold uppercase tracking-wider">Inference Output Stream</h3>
              <p className="font-sans text-xs text-slate-500 mt-1 max-w-[240px]">Configure your input vector sliders and trigger the neural network prediction model.</p>
            </div>
          ) : (
            <div className="border border-cyan-500/10 rounded-lg bg-space-dark/80 p-5 flex flex-col gap-4 glass-panel animate-fade-in">
              <div className="flex items-center gap-2 select-none border-b border-cyan-500/10 pb-2.5">
                <Sparkles className="w-5 h-5 text-neon-purple" />
                <h2 className="font-mono text-xs text-white font-bold uppercase tracking-wider">Classification Report</h2>
              </div>

              {/* Threat class output */}
              <div className="flex justify-between items-center border-b border-cyan-500/5 pb-3">
                <span className="font-sans text-xs text-slate-400 font-semibold">Predicted Outage Risk Level:</span>
                <span className={`px-3 py-1 rounded border font-mono text-xs font-bold ${getRiskBadge(result.risk_level)}`}>
                  {result.risk_level.toUpperCase()}
                </span>
              </div>

              {/* Confidence score */}
              <div className="flex justify-between items-center border-b border-cyan-500/5 pb-3 font-mono text-xs">
                <span className="text-slate-400">Model Prediction Confidence:</span>
                <span className="text-white font-bold text-sm glow-text-cyan">{result.confidence}%</span>
              </div>

              {/* Probability distribution */}
              <div className="flex flex-col gap-2 font-mono text-[9px] border-b border-cyan-500/5 pb-3">
                <span className="text-slate-500 font-bold">CLASSIFICATION PROBABILITY BREAKDOWN</span>
                <div className="flex flex-col gap-2">
                  {Object.entries(result.probability_breakdown).map(([lvl, val]) => {
                    let color = 'bg-neon-cyan';
                    if (lvl === 'Moderate') color = 'bg-neon-purple';
                    if (lvl === 'High') color = 'bg-neon-amber';
                    if (lvl === 'Critical') color = 'bg-neon-red';

                    return (
                      <div key={lvl} className="flex items-center gap-2">
                        <span className="w-16 text-slate-400 text-right uppercase font-bold tracking-wider">{lvl}</span>
                        <div className="flex-1 h-2.5 bg-space-black rounded border border-cyan-500/10 overflow-hidden">
                          <div 
                            className={`h-full ${color} transition-all duration-500`}
                            style={{ width: `${val}%` }}
                          />
                        </div>
                        <span className="w-8 text-white text-right font-bold">{val}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recommendations */}
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[9px] text-slate-500 font-bold uppercase">AI Mitigation Recommendations</span>
                <div className="flex flex-col gap-2">
                  {result.recommendations.map((rec, idx) => (
                    <div key={idx} className="p-2.5 rounded bg-space-gray/30 border border-cyan-500/5 text-xs text-slate-300 font-sans font-medium leading-relaxed leading-normal">
                      • {rec}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
