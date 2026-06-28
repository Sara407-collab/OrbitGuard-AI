import React, { useState, useEffect } from 'react';
import { Terminal, ShieldAlert, Play, AlertTriangle, ShieldCheck, Trash2, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export default function AdminConsole({ weatherState, onRefresh }) {
  // Input fields for injection
  const [kpIndex, setKpIndex] = useState(weatherState.kp_index);
  const [windSpeed, setWindSpeed] = useState(weatherState.solar_wind_speed);
  const [windDensity, setWindDensity] = useState(weatherState.solar_wind_density);
  const [flareClass, setFlareClass] = useState(weatherState.flare_class);
  const [eventType, setEventType] = useState('Geomagnetic Storm');
  const [simName, setSimName] = useState('Coronal Mass Ejection (CME) Impact');

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);

  // Sync state if weatherState changes when simulation is not active
  useEffect(() => {
    if (!weatherState.is_simulation_active) {
      setKpIndex(weatherState.kp_index);
      setWindSpeed(weatherState.solar_wind_speed);
      setWindDensity(weatherState.solar_wind_density);
      setFlareClass(weatherState.flare_class);
    }
  }, [weatherState]);

  // Load backend logs
  const fetchLogs = async () => {
    setLogsLoading(true);
    try {
      const data = await api.simulation.getLogs(50);
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    // Poll logs every 5 seconds
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleInject = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.simulation.updateState({
        is_simulation_active: true,
        simulation_name: simName,
        solar_wind_speed: windSpeed,
        solar_wind_density: windDensity,
        kp_index: kpIndex,
        flare_class: flareClass,
        injected_event_type: eventType
      });
      fetchLogs();
      onRefresh();
      alert("Space weather simulation override injected successfully!");
    } catch (err) {
      alert(`Simulation injection failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleStopSim = async () => {
    setLoading(true);
    try {
      await api.simulation.reset();
      fetchLogs();
      onRefresh();
      alert("Simulation stopped. Reverted to automatic sensor feeds.");
    } catch (err) {
      alert(`Simulation stop failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm("Are you sure you want to purge all backend system logs?")) return;
    try {
      await api.simulation.clearLogs();
      fetchLogs();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleClearEvents = async () => {
    if (!window.confirm("Are you sure you want to purge all space weather timeline events?")) return;
    try {
      await api.simulation.clearEvents();
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  };

  const getLogSeverityColor = (severity) => {
    if (severity === 'CRITICAL') return 'text-neon-red font-bold';
    if (severity === 'WARNING') return 'text-neon-amber font-semibold';
    return 'text-neon-cyan/80';
  };

  return (
    <div className="flex flex-col gap-5 p-1 flex-1 overflow-y-auto max-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 shrink-0 select-none">
        <div>
          <h1 className="font-sans font-bold text-lg tracking-wider text-white uppercase glow-text-cyan">
            Admin Simulation Console
          </h1>
          <p className="text-[10px] font-mono text-neon-cyan/50 mt-0.5">OPERATOR_HARDWARE_OVERRIDE_INTERFACE</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 items-start">
        
        {/* Left column: Simulation controllers */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          
          {/* Active Sim Banner */}
          {weatherState.is_simulation_active ? (
            <div className="p-4 border border-neon-red/35 bg-red-500/10 rounded-lg flex justify-between items-center select-none animate-pulse">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-neon-red animate-bounce" />
                <div className="font-mono text-xs">
                  <span className="font-bold text-white uppercase tracking-wider block">SIMULATION MODE ACTIVE</span>
                  <span className="text-slate-400 text-[10px]">Active override: {weatherState.simulation_name}</span>
                </div>
              </div>
              <button
                onClick={handleStopSim}
                disabled={loading}
                className="bg-neon-red text-white font-mono text-[9px] font-bold px-3 py-1.5 rounded border border-neon-red hover:bg-neon-red/80 hover:shadow-glow-red/20 transition-all uppercase select-none"
              >
                TERMINATE_OVERRIDE
              </button>
            </div>
          ) : (
            <div className="p-4 border border-green-500/35 bg-green-500/10 rounded-lg flex items-center gap-3 select-none">
              <ShieldCheck className="w-5 h-5 text-green-400" />
              <div className="font-mono text-xs text-slate-300">
                <span className="font-bold text-green-400 uppercase tracking-wider block">AUTOMATIC FLUX SENSING</span>
                <span className="text-slate-500 text-[10px]">Monitoring live simulated geomagnetic drifts</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleInject} className="p-5 border border-cyan-500/10 rounded-lg bg-space-dark/60 glass-panel flex flex-col gap-4">
            <div className="flex items-center gap-2 select-none border-b border-cyan-500/10 pb-2.5">
              <ShieldAlert className="w-5 h-5 text-neon-red" />
              <h2 className="font-mono text-xs text-white font-bold uppercase tracking-wider">Inject Severe Solar Weather</h2>
            </div>

            {/* Sim Name */}
            <div className="flex flex-col gap-1 font-mono text-[10px]">
              <label className="text-slate-400">SCENARIO TITLE / LABEL</label>
              <input 
                type="text" 
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                placeholder="e.g. Carrington Event Simulation"
                className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs font-sans text-white focus:outline-none focus:border-neon-cyan/50"
                required
              />
            </div>

            {/* Event Type */}
            <div className="flex flex-col gap-1 font-mono text-[10px]">
              <label className="text-slate-400">EVENT CLASSIFICATION</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50 cursor-pointer"
              >
                <option value="Solar Flare Eruption">Solar Flare Eruption</option>
                <option value="Coronal Mass Ejection">Coronal Mass Ejection (CME)</option>
                <option value="Geomagnetic Storm">Geomagnetic Storm</option>
                <option value="Solar Proton Event">Solar Proton Event (SPE)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* KP */}
              <div className="flex flex-col gap-1 font-mono text-[10px]">
                <label className="text-slate-400">KP INDEX (0 - 9)</label>
                <input 
                  type="number" 
                  min="0.0" 
                  max="9.0" 
                  step="0.1"
                  value={kpIndex}
                  onChange={(e) => setKpIndex(parseFloat(e.target.value))}
                  className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                  required
                />
              </div>

              {/* Flare Class */}
              <div className="flex flex-col gap-1 font-mono text-[10px]">
                <label className="text-slate-400">FLARE CLASS</label>
                <select
                  value={flareClass}
                  onChange={(e) => setFlareClass(e.target.value)}
                  className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="None">None</option>
                  <option value="B1.2">B-Class (Minor)</option>
                  <option value="C3.4">C-Class (Medium)</option>
                  <option value="M5.6">M-Class (Elevated)</option>
                  <option value="X2.8">X-Class (Severe)</option>
                  <option value="X9.2">X9.2 (Extreme outbreak)</option>
                </select>
              </div>

              {/* Speed */}
              <div className="flex flex-col gap-1 font-mono text-[10px]">
                <label className="text-slate-400">WIND SPEED (km/s)</label>
                <input 
                  type="number" 
                  min="300" 
                  max="2000" 
                  value={windSpeed}
                  onChange={(e) => setWindSpeed(parseInt(e.target.value))}
                  className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>

              {/* Density */}
              <div className="flex flex-col gap-1 font-mono text-[10px]">
                <label className="text-slate-400">WIND DENSITY (p/cm³)</label>
                <input 
                  type="number" 
                  min="1.0" 
                  max="100.0" 
                  step="0.1"
                  value={windDensity}
                  onChange={(e) => setWindDensity(parseFloat(e.target.value))}
                  className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 bg-neon-red hover:bg-neon-red/80 text-white font-mono text-xs py-3 rounded tracking-widest uppercase font-bold transition-all duration-300 hover:shadow-glow-red/20 active:scale-95 disabled:opacity-40 select-none"
            >
              {loading ? 'TRANSMITTING_VECTORS...' : 'INJECT_GEOMAGNETIC_STORM'}
            </button>
          </form>

          {/* Database maintenance */}
          <div className="p-4 border border-cyan-500/10 rounded-lg bg-space-dark/60 glass-panel flex flex-col gap-3 font-mono text-xs select-none">
            <span className="text-slate-400 font-bold tracking-wider">DATABASE MAINTENANCE UTILITIES</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleClearLogs}
                className="flex items-center justify-center gap-2 px-3 py-2 border border-neon-amber/30 hover:border-neon-amber bg-neon-amber/5 hover:bg-neon-amber/15 text-neon-amber rounded text-[10px] font-bold uppercase transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Purge System Logs
              </button>
              <button
                onClick={handleClearEvents}
                className="flex items-center justify-center gap-2 px-3 py-2 border border-neon-amber/30 hover:border-neon-amber bg-neon-amber/5 hover:bg-neon-amber/15 text-neon-amber rounded text-[10px] font-bold uppercase transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Purge Events Timeline
              </button>
            </div>
          </div>

        </div>

        {/* Right column: Terminal window displaying logs */}
        <div className="lg:col-span-6 flex flex-col border border-cyan-500/10 rounded-lg bg-space-black/80 glass-panel overflow-hidden h-[540px]">
          {/* Header */}
          <div className="px-4 py-3 border-b border-cyan-500/10 bg-space-gray/35 flex items-center justify-between shrink-0 select-none">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-neon-cyan animate-pulse" />
              <h3 className="font-mono text-xs text-white font-bold uppercase tracking-wider">Mission Control Terminal Output</h3>
            </div>
            
            <div className="flex items-center gap-3">
              {logsLoading && <RefreshCw className="w-3.5 h-3.5 text-neon-cyan animate-spin" />}
              <span className="font-mono text-[9px] text-neon-cyan/50 font-bold uppercase">LOGS_COUNT: {logs.length}</span>
            </div>
          </div>

          {/* Scrolling output window */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-1.5 font-mono text-[10px] leading-relaxed max-h-[500px]">
            {logs.length === 0 ? (
              <div className="text-slate-600 text-center py-20 select-none">
                NO TERMINAL LOGGER EMISSIONS RECORDED
              </div>
            ) : (
              logs.map((log, index) => {
                const dateStr = new Date(log.timestamp * 1000).toLocaleTimeString();
                return (
                  <div key={index} className="flex gap-2.5 items-start hover:bg-space-gray/10 p-0.5 rounded transition-colors duration-150">
                    <span className="text-slate-500 shrink-0 select-none">[{dateStr}]</span>
                    <span className={`shrink-0 font-bold uppercase tracking-wider select-none ${getLogSeverityColor(log.severity)}`}>
                      {log.severity}
                    </span>
                    <span className="text-slate-300 font-sans text-xs break-all leading-normal font-medium">{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
