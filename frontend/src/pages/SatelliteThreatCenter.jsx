import React, { useState } from 'react';
import { Search, ShieldAlert, Cpu, Settings, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';

export default function SatelliteThreatCenter({ satellites, onRefresh, user }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [orbitFilter, setOrbitFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [selectedSatId, setSelectedSatId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filter Satellites
  const filteredSatellites = satellites.filter(sat => {
    const matchesSearch = sat.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          sat.satellite_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          sat.operator.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesOrbit = orbitFilter === 'ALL' || sat.orbit === orbitFilter;
    const matchesRisk = riskFilter === 'ALL' || sat.risk_analysis?.risk_level.toUpperCase() === riskFilter;

    return matchesSearch && matchesOrbit && matchesRisk;
  });

  const getRiskBadge = (level) => {
    switch (level) {
      case 'Critical':
        return 'bg-red-500/10 border-red-500/40 text-neon-red shadow-glow-red/15';
      case 'High':
        return 'bg-amber-500/10 border-amber-500/40 text-neon-amber shadow-glow-amber/15';
      case 'Moderate':
        return 'bg-purple-500/10 border-purple-500/40 text-neon-purple shadow-glow-purple/15';
      case 'Nominal':
      default:
        return 'bg-cyan-500/10 border-cyan-500/40 text-neon-cyan shadow-glow-cyan/15';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Critical':
        return 'bg-red-500/20 text-neon-red border-red-500/30';
      case 'Degraded':
        return 'bg-amber-500/20 text-neon-amber border-amber-500/30';
      case 'Safe Mode':
        return 'bg-cyan-500/20 text-neon-cyan border-cyan-500/30';
      case 'Active':
      default:
        return 'bg-green-500/20 text-green-400 border-green-500/30';
    }
  };

  // Safe Mode Toggle Call
  const handleStateOverride = async (satId, newStatus) => {
    setActionLoading(true);
    try {
      await api.satellites.overrideStatus(satId, newStatus);
      onRefresh(); // reload data
    } catch (e) {
      alert(`Override command rejected: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetFleet = async () => {
    if (!window.confirm("Confirm reset of all satellites to NOMINAL operating state?")) return;
    setActionLoading(true);
    try {
      await api.satellites.resetAll();
      onRefresh();
    } catch (e) {
      alert(`Reset command failed: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const selectedSat = satellites.find(s => s.satellite_id === selectedSatId);

  return (
    <div className="flex flex-col gap-5 p-1 flex-1 overflow-y-auto max-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 shrink-0 select-none">
        <div>
          <h1 className="font-sans font-bold text-lg tracking-wider text-white uppercase glow-text-cyan">
            Satellite Threat Center
          </h1>
          <p className="text-[10px] font-mono text-neon-cyan/50 mt-0.5">ORBITAL_ASSET_INTELLIGENCE_MATRIX</p>
        </div>

        {/* Global Reset */}
        <button 
          onClick={handleResetFleet}
          disabled={actionLoading}
          className="flex items-center gap-2 px-3 py-1.5 rounded bg-space-gray/40 border border-cyan-500/15 font-mono text-[10px] text-slate-300 hover:text-white hover:border-cyan-500/30 transition-all duration-300 active:scale-95 disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>RESET_ASSET_STATUSES</span>
        </button>
      </div>

      {/* Grid Layout: Left List, Right Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-start min-h-0">
        
        {/* Left Side: Search, Filters, and List */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          
          {/* Controls Panel */}
          <div className="p-4 rounded-lg border border-cyan-500/10 bg-space-dark/60 glass-panel flex flex-col md:flex-row gap-3 select-none">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search satellite, operator..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-space-black/50 border border-cyan-500/15 rounded px-9 py-2 text-xs font-sans text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan/50 focus:shadow-glow-cyan/20 transition-all font-semibold"
              />
            </div>
            
            {/* Orbit Filter */}
            <div className="flex gap-1.5">
              {['ALL', 'LEO', 'MEO', 'GEO'].map(o => (
                <button
                  key={o}
                  onClick={() => setOrbitFilter(o)}
                  className={`px-3 py-2 rounded font-mono text-[10px] border tracking-wider transition-all duration-300 ${
                    orbitFilter === o 
                      ? 'bg-neon-cyan/15 text-neon-cyan border-neon-cyan/50 shadow-glow-cyan/10'
                      : 'bg-space-black/30 border-cyan-500/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>

            {/* Risk Filter */}
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-space-black/50 border border-cyan-500/15 rounded px-3 py-2 text-[10px] font-mono text-slate-300 focus:outline-none focus:border-neon-cyan/50 cursor-pointer"
            >
              <option value="ALL">ALL RISKS</option>
              <option value="NOMINAL">NOMINAL</option>
              <option value="MODERATE">MODERATE</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>

          {/* Satellite Table / Grid list */}
          <div className="flex flex-col gap-2 overflow-y-auto max-h-[500px] pr-1">
            {filteredSatellites.length === 0 ? (
              <div className="text-center font-mono text-xs text-slate-500 py-16 border border-cyan-500/5 rounded-lg glass-panel bg-space-dark/20">
                NO ASSETS MATCH CURRENT SEARCH CONSTRAINTS
              </div>
            ) : (
              filteredSatellites.map(sat => (
                <div 
                  key={sat.satellite_id}
                  onClick={() => setSelectedSatId(sat.satellite_id)}
                  className={`p-3.5 rounded-lg border cursor-pointer flex justify-between items-center transition-all duration-300 ${
                    selectedSatId === sat.satellite_id 
                      ? 'bg-neon-cyan/5 border-neon-cyan/50 shadow-glow-cyan/15'
                      : 'bg-space-dark/60 border-cyan-500/10 hover:border-cyan-500/25 hover:bg-space-gray/25'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Orbit tag indicator */}
                    <div className="w-12 text-center py-1 rounded bg-space-black border border-cyan-500/20 font-mono text-[9px] font-bold text-neon-cyan select-none">
                      {sat.orbit}
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-100">{sat.name}</h3>
                      <p className="text-[9px] font-mono text-slate-400 mt-0.5">ID: {sat.satellite_id} | OP: {sat.operator}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 select-none">
                    {/* ML Predicted Risk */}
                    <div className={`px-2.5 py-1 rounded border font-mono text-[9px] font-bold ${getRiskBadge(sat.risk_analysis?.risk_level)}`}>
                      RISK: {sat.risk_analysis?.risk_level.toUpperCase()}
                    </div>
                    {/* System Operating Status */}
                    <div className={`px-2.5 py-1 rounded border font-mono text-[9px] font-bold ${getStatusBadge(sat.status)}`}>
                      {sat.status.toUpperCase()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>

        {/* Right Side: Expansion Details Panel */}
        <div className="lg:col-span-5 h-full">
          {!selectedSat ? (
            <div className="h-[400px] border border-cyan-500/10 rounded-lg bg-space-dark/40 flex flex-col items-center justify-center p-6 text-center glass-panel select-none">
              <ShieldCheck className="w-12 h-12 text-neon-cyan/20 animate-pulse mb-3" />
              <h3 className="font-mono text-xs text-slate-400 font-bold uppercase tracking-wider">Asset Details Matrix</h3>
              <p className="font-sans text-xs text-slate-500 mt-1 max-w-[240px]">Select a satellite from the catalog to review its neural network prediction metrics and issue commands.</p>
            </div>
          ) : (
            <div className="border border-cyan-500/10 rounded-lg bg-space-dark/80 flex flex-col glass-panel overflow-hidden animate-fade-in">
              {/* Header */}
              <div className="px-4 py-3 border-b border-cyan-500/10 bg-space-gray/30 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white uppercase">{selectedSat.name}</h3>
                  <span className="text-[9px] font-mono text-neon-cyan/50">ASSET_SPECIFICATION_SHEET</span>
                </div>
                <span className="font-mono text-[10px] text-white font-bold bg-space-black px-2 py-0.5 rounded border border-cyan-500/10">
                  {selectedSat.satellite_id}
                </span>
              </div>

              {/* Specs Grid */}
              <div className="p-4 flex flex-col gap-4 border-b border-cyan-500/10">
                <div className="grid grid-cols-2 gap-3 font-mono text-[10px]">
                  <div className="flex flex-col gap-0.5 bg-space-black/30 p-2 rounded border border-cyan-500/5">
                    <span className="text-slate-500">ORBIT REGION</span>
                    <span className="text-neon-cyan font-bold">{selectedSat.orbit}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 bg-space-black/30 p-2 rounded border border-cyan-500/5">
                    <span className="text-slate-500">ALTITUDE</span>
                    <span className="text-white font-bold">{selectedSat.altitude} km</span>
                  </div>
                  <div className="flex flex-col gap-0.5 bg-space-black/30 p-2 rounded border border-cyan-500/5">
                    <span className="text-slate-500">INCLINATION</span>
                    <span className="text-white font-bold">{selectedSat.inclination}°</span>
                  </div>
                  <div className="flex flex-col gap-0.5 bg-space-black/30 p-2 rounded border border-cyan-500/5">
                    <span className="text-slate-500">SHIELDING GRADE</span>
                    <span className="text-neon-purple font-bold">{selectedSat.shielding}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 bg-space-black/30 p-2 rounded border border-cyan-500/5 col-span-2">
                    <span className="text-slate-500 font-sans">DESCRIPTION</span>
                    <span className="text-slate-300 font-sans font-medium leading-relaxed leading-normal mt-0.5">{selectedSat.description}</span>
                  </div>
                </div>
              </div>

              {/* AI Predictions */}
              <div className="p-4 flex flex-col gap-4 border-b border-cyan-500/10">
                <div className="flex items-center gap-2 select-none">
                  <Cpu className="w-4 h-4 text-neon-purple" />
                  <h4 className="font-mono text-[11px] font-bold text-white uppercase tracking-wider">AI Classification Output</h4>
                </div>

                {/* Score */}
                <div className="flex justify-between items-center font-mono text-xs">
                  <span className="text-slate-400">Classified Threat Risk:</span>
                  <span className={`font-bold px-2 py-0.5 rounded border text-[10px] ${getRiskBadge(selectedSat.risk_analysis?.risk_level)}`}>
                    {selectedSat.risk_analysis?.risk_level} ({selectedSat.risk_analysis?.confidence}%)
                  </span>
                </div>

                {/* Probability Bar Chart */}
                <div className="flex flex-col gap-2 font-mono text-[9px]">
                  <span className="text-slate-500 font-bold">PROBABILITY DISTRIBUTION MATRIX (RandomForest Classifier Output)</span>
                  
                  <div className="flex flex-col gap-2">
                    {Object.entries(selectedSat.risk_analysis?.probability_breakdown || {}).map(([level, val]) => {
                      let barColor = 'bg-neon-cyan';
                      if (level === 'Moderate') barColor = 'bg-neon-purple';
                      if (level === 'High') barColor = 'bg-neon-amber';
                      if (level === 'Critical') barColor = 'bg-neon-red';

                      return (
                        <div key={level} className="flex items-center gap-2">
                          <span className="w-16 text-slate-400 text-right uppercase tracking-wider">{level}</span>
                          <div className="flex-1 h-2.5 bg-space-black rounded border border-cyan-500/10 overflow-hidden relative">
                            <div 
                              className={`h-full ${barColor} transition-all duration-500`} 
                              style={{ width: `${val}%` }}
                            />
                          </div>
                          <span className="w-8 text-white text-right font-bold">{val}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Actions panel */}
              <div className="p-4 flex flex-col gap-3 bg-space-gray/10">
                <div className="flex items-center gap-2 select-none">
                  <Settings className="w-4 h-4 text-neon-cyan" />
                  <h4 className="font-mono text-[11px] font-bold text-white uppercase tracking-wider font-bold">Operational Command Overrides</h4>
                </div>

                <div className="flex gap-2">
                  {/* Transition to Safe Mode */}
                  {selectedSat.status !== 'Safe Mode' ? (
                    <button
                      onClick={() => handleStateOverride(selectedSat.satellite_id, 'Safe Mode')}
                      disabled={actionLoading}
                      className="flex-1 bg-neon-cyan/20 border border-neon-cyan/40 hover:bg-neon-cyan/35 text-white font-mono text-[10px] py-2 rounded tracking-widest uppercase font-bold transition-all duration-300 hover:shadow-glow-cyan/15 disabled:opacity-40 active:scale-95"
                    >
                      SAFE_HOLD_MODE (SHM)
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStateOverride(selectedSat.satellite_id, 'Active')}
                      disabled={actionLoading}
                      className="flex-1 bg-green-500/20 border border-green-500/40 hover:bg-green-500/35 text-white font-mono text-[10px] py-2 rounded tracking-widest uppercase font-bold transition-all duration-300 hover:shadow-glow-cyan/15 disabled:opacity-40 active:scale-95"
                    >
                      REACTIVATE_ASSET
                    </button>
                  )}
                  
                  {/* Decouple / Force Status Safe Mode */}
                  <button
                    onClick={() => handleStateOverride(selectedSat.satellite_id, 'Critical')}
                    disabled={actionLoading || selectedSat.status === 'Critical'}
                    className="bg-neon-red/10 border border-neon-red/30 hover:bg-neon-red/25 text-neon-red font-mono text-[10px] px-3 py-2 rounded tracking-widest uppercase font-bold transition-all duration-300 disabled:opacity-30 active:scale-95"
                  >
                    INJECT_FAIL
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
