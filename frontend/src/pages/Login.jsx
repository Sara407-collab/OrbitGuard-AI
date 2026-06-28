import React, { useState, useEffect, useRef } from 'react';
import { Shield, Lock, User, Terminal, KeyRound } from 'lucide-react';
import { api } from '../services/api';

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Operator');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const canvasRef = useRef(null);

  // Neon starfield animation for the login screen background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let animationId;
    const count = 75;
    const particles = [];

    // Initialize particles
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.4,
        color: Math.random() > 0.5 ? 'rgba(6, 182, 212, 0.45)' : 'rgba(139, 92, 246, 0.45)'
      });
    }

    const draw = () => {
      ctx.fillStyle = 'rgba(3, 0, 11, 0.25)'; // slight trail
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw background grid lines (subtle sci-fi scanning mesh)
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.02)';
      ctx.lineWidth = 0.5;
      const step = 60;
      for (let x = 0; x < canvas.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw particles
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Move
        p.x += p.speedX;
        p.y += p.speedY;

        // Boundaries
        if (p.x < 0 || p.x > canvas.width) p.speedX *= -1;
        if (p.y < 0 || p.y > canvas.height) p.speedY *= -1;
      });

      animationId = requestAnimationFrame(draw);
    };

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isRegister) {
        await api.auth.register(username, password, role);
        alert("Registration successful! Initiating login session...");
        // Auto login after registration
        const authData = await api.auth.login(username, password);
        onLoginSuccess(authData);
      } else {
        const authData = await api.auth.login(username, password);
        onLoginSuccess(authData);
      }
    } catch (err) {
      setError(err.message || "Authentication command rejected by security mainframe.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-screen h-screen flex items-center justify-center overflow-hidden font-sans">
      {/* Dynamic Starfield Canvas Background */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0" />

      {/* Grid Scanline Scan Effect overlay */}
      <div className="absolute inset-0 grid-overlay scanline opacity-30 pointer-events-none z-1"></div>

      {/* Glowing atmospheric dust */}
      <div className="absolute w-[450px] h-[450px] bg-neon-purple/10 blur-[120px] rounded-full top-1/4 left-1/4 animate-float"></div>
      <div className="absolute w-[450px] h-[450px] bg-neon-cyan/8 blur-[120px] rounded-full bottom-1/4 right-1/4 animate-pulse-slow"></div>

      {/* Login Box */}
      <div className="relative z-10 w-full max-w-[380px] p-8 rounded-xl border border-cyan-500/25 bg-space-dark/80 shadow-glow-purple/20 glass-panel flex flex-col gap-6 animate-fade-in mx-4">
        
        {/* Logo and Headings */}
        <div className="text-center flex flex-col items-center select-none">
          <div className="relative flex items-center justify-center p-3 rounded-full bg-cyan-500/10 border border-cyan-500/20 mb-3 shadow-glow-cyan/15 animate-float">
            <Shield className="w-8 h-8 text-neon-cyan" />
          </div>
          <h1 className="font-bold text-lg tracking-widest text-white uppercase glow-text-cyan">
            OrbitGuard <span className="text-neon-cyan">AI</span>
          </h1>
          <p className="font-mono text-[9px] text-neon-cyan/50 tracking-widest mt-1 uppercase">GEOMAGNETIC_RISK_MAINFRAME</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 border border-neon-red/30 bg-red-500/10 rounded text-neon-red font-mono text-[10px] uppercase leading-normal tracking-wide text-center">
              ACCESS_DENIED: {error}
            </div>
          )}

          {/* Username */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <label className="text-slate-400 font-bold">OPERATOR_ID (USERNAME)</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter operator code..."
                className="w-full bg-space-black/60 border border-cyan-500/15 rounded px-9 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-neon-cyan/50 focus:shadow-glow-cyan/15 font-sans font-semibold transition-all"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            <label className="text-slate-400 font-bold">SECURITY_CYPHER (PASSWORD)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter passcode..."
                className="w-full bg-space-black/60 border border-cyan-500/15 rounded px-9 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-neon-cyan/50 focus:shadow-glow-cyan/15 font-sans transition-all"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Role (Only for Register Mode) */}
          {isRegister && (
            <div className="flex flex-col gap-1.5 font-mono text-[10px] animate-fade-in">
              <label className="text-slate-400 font-bold">CLEARANCE_RANK</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-space-black/60 border border-cyan-500/15 rounded px-9 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50 focus:shadow-glow-cyan/15 font-sans transition-all cursor-pointer font-bold"
                  disabled={loading}
                >
                  <option value="Operator">Operator (Standard Clearance)</option>
                  <option value="Admin">System Director (Full Override Access)</option>
                </select>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-neon-cyan hover:bg-neon-cyan/85 text-space-black font-mono text-xs py-3 rounded tracking-widest uppercase font-black transition-all duration-300 hover:shadow-glow-cyan/20 active:scale-95 disabled:opacity-40 select-none"
          >
            {loading 
              ? (isRegister ? 'COMPILING_CREDENTIALS...' : 'DECRYPTING_CLEARENCE...') 
              : (isRegister ? 'REGISTER_ACCOUNT' : 'INITIATE_OPERATION')}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="text-center font-mono text-[10px]">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
            }}
            className="text-slate-400 hover:text-neon-cyan transition-all underline decoration-dotted"
            disabled={loading}
          >
            {isRegister ? 'RETURN_TO_SECURE_LOGIN' : 'ENROLL_NEW_OPERATOR'}
          </button>
        </div>

      </div>
    </div>
  );
}
