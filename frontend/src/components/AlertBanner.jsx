import React from 'react';
import { AlertOctagon, ShieldAlert, Zap } from 'lucide-react';

export default function AlertBanner({ kpIndex = 2.0, flareClass = 'None' }) {
  const isStorm = kpIndex >= 5.0;
  const isSevere = kpIndex >= 7.0;
  const isFlare = flareClass && flareClass !== 'None';
  
  if (!isStorm && !isFlare) return null;

  let bannerClass = "bg-amber-500/10 border-amber-500/40 text-neon-amber animate-pulse";
  let title = "SPACE WEATHER WARNING: ELEVATED MAG-STORM ACTIVITY DETECTED";
  let subtitle = `KP Index at ${kpIndex}. Geomagnetic particle flux increases risk of satellite communication degradation.`;
  let Icon = ShieldAlert;

  if (isSevere) {
    bannerClass = "bg-red-500/15 border-red-500/50 text-neon-red animate-glow-red-pulse";
    title = "CRITICAL EMERGENCY: SEVERE GEOMAGNETIC STORM ACTIVE";
    subtitle = `KP Index at ${kpIndex}. High probability of electrostatic discharge, orbital drag spikes, and GPS navigation failures.`;
    Icon = AlertOctagon;
  } else if (flareClass.startsWith('X')) {
    bannerClass = "bg-pink-500/15 border-pink-500/50 text-neon-pink animate-pulse";
    title = "CRITICAL WARNING: CLASS X HIGH-ENERGY SOLAR FLARE RUNNING";
    subtitle = `Solar flare class ${flareClass} detected. Direct radiation storm impact imminent. LEO/GEO satellites should orient arrays.`;
    Icon = Zap;
  }

  return (
    <div className={`w-full border p-3 rounded-lg flex items-center justify-between gap-4 font-mono text-xs ${bannerClass}`}>
      <div className="flex items-center gap-3">
        <div className="p-1 rounded bg-black/40 border border-current shrink-0">
          <Icon className="w-5 h-5 animate-bounce" />
        </div>
        <div>
          <div className="font-bold tracking-wider text-sm text-white">{title}</div>
          <div className="text-[11px] opacity-80 mt-0.5 font-sans font-medium">{subtitle}</div>
        </div>
      </div>
      
      {/* Sci-fi blinker badge */}
      <div className="px-3 py-1 border border-current rounded bg-black/30 text-[10px] font-bold tracking-widest shrink-0 select-none">
        THREAT_LEVEL: {isSevere ? 'CRITICAL' : 'ELEVATED'}
      </div>
    </div>
  );
}
