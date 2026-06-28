import React from 'react';
import { Sparkles, CheckSquare, ShieldCheck, AlertCircle } from 'lucide-react';

export default function RecommendationPanel({ satellites = [], kpIndex = 2.0 }) {
  // Extract all recommendations and deduplicate them
  const recommendations = React.useMemo(() => {
    const recs = new Set();
    satellites.forEach(sat => {
      if (sat.risk_analysis && sat.risk_analysis.recommendations) {
        sat.risk_analysis.recommendations.forEach(r => recs.add(r));
      }
    });
    return Array.from(recs);
  }, [satellites]);

  // Determine system urgency status
  const urgency = React.useMemo(() => {
    if (kpIndex >= 7.0) return { label: 'CRITICAL SHIELDING INSTRUCTIONS', color: 'text-neon-red glow-text-red border-red-500/30 bg-red-500/5', icon: AlertCircle };
    if (kpIndex >= 5.0) return { label: 'ELEVATED ADVISORY PROCEDURES', color: 'text-neon-amber glow-text-amber border-amber-500/30 bg-amber-500/5', icon: AlertCircle };
    return { label: 'STANDARD OPERATION PROTOCOLS', color: 'text-neon-cyan glow-text-cyan border-cyan-500/20 bg-cyan-500/5', icon: ShieldCheck };
  }, [kpIndex]);

  const UrgencyIcon = urgency.icon;

  return (
    <div className="flex flex-col h-full border border-cyan-500/10 rounded-lg glass-panel overflow-hidden">
      <div className="px-4 py-3 border-b border-cyan-500/10 bg-space-gray/25 flex items-center justify-between shrink-0">
        <h2 className="font-sans font-bold text-xs tracking-wider text-white uppercase flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-neon-purple animate-pulse" />
          AI Tactical Advisor
        </h2>
        <span className="font-mono text-[9px] text-neon-purple/75 uppercase">COGNITIVE_CO-PILOT</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {/* System state alert badge */}
        <div className={`p-3 rounded border flex items-center gap-3 font-mono text-[11px] ${urgency.color}`}>
          <UrgencyIcon className="w-4 h-4 shrink-0" />
          <div className="font-bold tracking-wider">{urgency.label}</div>
        </div>

        {/* Action checklist */}
        <div className="flex flex-col gap-2.5">
          {recommendations.length === 0 ? (
            <div className="text-center font-mono text-[10px] text-slate-500 py-12">
              WAITING FOR SYSTEM STATE INITIALIZATION...
            </div>
          ) : (
            recommendations.map((rec, index) => (
              <div 
                key={index} 
                className="flex gap-3 items-start p-2.5 rounded bg-space-gray/20 border border-cyan-500/5 hover:border-cyan-500/20 transition-colors duration-300"
              >
                <div className="mt-0.5 select-none cursor-pointer">
                  <CheckSquare className="w-4 h-4 text-neon-cyan hover:text-white transition-colors" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans font-medium">
                  {rec}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
