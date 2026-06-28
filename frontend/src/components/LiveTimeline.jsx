import React from 'react';
import { Clock, Info, ShieldAlert, Zap, AlertTriangle } from 'lucide-react';

export default function LiveTimeline({ events = [] }) {
  const getSeverityStyles = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          bg: 'bg-red-500/10 border-red-500/30',
          text: 'text-neon-red glow-text-red',
          badge: 'bg-red-500/20 text-neon-red border-red-500/40',
          icon: AlertTriangle
        };
      case 'WARNING':
        return {
          bg: 'bg-amber-500/10 border-amber-500/30',
          text: 'text-neon-amber glow-text-amber',
          badge: 'bg-amber-500/20 text-neon-amber border-amber-500/40',
          icon: ShieldAlert
        };
      case 'INFO':
      default:
        return {
          bg: 'bg-cyan-500/5 border-cyan-500/20',
          text: 'text-neon-cyan',
          badge: 'bg-cyan-500/15 text-neon-cyan border-cyan-500/30',
          icon: Info
        };
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return 'JUST NOW';
    const seconds = Math.floor(Date.now() / 1000 - timestamp);
    if (seconds < 60) return 'JUST NOW';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}M AGO`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}H AGO`;
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  return (
    <div className="flex flex-col h-full border border-cyan-500/10 rounded-lg glass-panel overflow-hidden">
      <div className="px-4 py-3 border-b border-cyan-500/10 bg-space-gray/25 flex items-center justify-between shrink-0">
        <h2 className="font-sans font-bold text-xs tracking-wider text-white uppercase flex items-center gap-2">
          <Clock className="w-4 h-4 text-neon-cyan" />
          Mission Event Log
        </h2>
        <span className="font-mono text-[9px] text-neon-cyan/50 uppercase">LIVE_FEED</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 max-h-[350px]">
        {events.length === 0 ? (
          <div className="flex-1 flex items-center justify-center font-mono text-[10px] text-slate-500 py-12">
            NO ANOMALOUS SPACE WEATHER LOGGED
          </div>
        ) : (
          events.map((event, index) => {
            const styles = getSeverityStyles(event.severity);
            const Icon = styles.icon;

            return (
              <div 
                key={index} 
                className={`p-3 rounded border flex gap-3 transition-all duration-300 ${styles.bg}`}
              >
                <div className="mt-0.5">
                  <Icon className={`w-4 h-4 ${styles.text}`} />
                </div>
                <div className="flex-1 flex flex-col gap-1 font-mono text-[11px]">
                  <div className="flex justify-between items-center gap-2">
                    <span className={`font-bold uppercase ${styles.text}`}>{event.event_type}</span>
                    <span className="text-[9px] text-slate-500">{formatTime(event.timestamp)}</span>
                  </div>
                  <div className="text-slate-200 font-sans font-semibold text-xs mt-0.5">{event.title}</div>
                  <div className="text-slate-400 font-sans text-xs mt-0.5 leading-relaxed">{event.details}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
