import React from 'react';
import { 
  LayoutDashboard, 
  ShieldAlert, 
  Radio, 
  Cpu, 
  Terminal, 
  LogOut, 
  User,
  Activity
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'threats', name: 'Threat Center', icon: ShieldAlert },
    { id: 'radar', name: 'Weather Radar', icon: Radio },
    { id: 'predictor', name: 'AI Simulator', icon: Cpu },
    { id: 'admin', name: 'Admin Console', icon: Terminal },
  ];

  return (
    <aside className="w-64 h-screen bg-space-dark/95 border-r border-cyan-500/10 flex flex-col justify-between p-4 z-20 glass-panel shrink-0 select-none">
      <div className="flex flex-col gap-6">
        {/* Glowing Logo */}
        <div className="flex items-center gap-3 px-2 py-3 border-b border-cyan-500/15">
          <div className="relative flex items-center justify-center">
            <Activity className="w-6 h-6 text-neon-cyan animate-pulse" />
            <div className="absolute w-6 h-6 bg-neon-cyan/20 blur-md rounded-full"></div>
          </div>
          <div>
            <h1 className="font-sans font-bold text-sm tracking-widest text-white glow-text-cyan uppercase">
              OrbitGuard <span className="text-neon-cyan">AI</span>
            </h1>
            <span className="text-[9px] font-mono text-neon-cyan/50 tracking-wider">SPACEWEATHER_INTEL</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-lg font-mono text-xs tracking-wider transition-all duration-300 ${
                  isActive 
                    ? 'bg-neon-cyan/10 text-neon-cyan border-l-2 border-neon-cyan shadow-glow-cyan/25'
                    : 'text-slate-400 hover:bg-space-gray/50 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110' : ''}`} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Session Profile and Logout */}
      <div className="flex flex-col gap-3 py-2 border-t border-cyan-500/10 font-mono text-xs">
        {user ? (
          <div className="flex flex-col gap-3">
            {/* User Profile Card */}
            <div className="flex items-center gap-3 px-2 py-1.5 bg-space-gray/30 rounded-md border border-cyan-500/5">
              <div className="w-8 h-8 rounded-full bg-neon-purple/20 border border-neon-purple/30 flex items-center justify-center">
                <User className="w-4 h-4 text-neon-purple" />
              </div>
              <div className="overflow-hidden">
                <div className="text-[11px] text-slate-300 font-bold truncate">{user.username}</div>
                <div className="text-[9px] text-neon-cyan/60 font-bold uppercase">{user.role}</div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-slate-400 hover:bg-neon-red/10 hover:text-neon-red transition-all duration-300"
            >
              <LogOut className="w-4 h-4" />
              <span>TERMINATE_SESSION</span>
            </button>
          </div>
        ) : (
          <div className="text-center py-2 text-slate-500 text-[10px]">
            SESSION NOT INITIATED
          </div>
        )}
      </div>
    </aside>
  );
}
