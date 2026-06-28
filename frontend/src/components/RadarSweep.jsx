import React, { useRef, useEffect } from 'react';

export default function RadarSweep({ satellites = [] }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let animationId;
    let sweepAngle = 0;
    
    // Satellites with computed angles
    const radarSats = satellites.map((sat, idx) => {
      // Set fixed radius based on orbit LEO/MEO/GEO
      let radiusPct = 0.3; // LEO
      if (sat.orbit === 'MEO') radiusPct = 0.55;
      if (sat.orbit === 'GEO') radiusPct = 0.8;

      // Assign deterministic angles so they stay in orbit positions
      const angle = (idx * (2 * Math.PI)) / Math.max(1, satellites.length);

      // Status color
      let color = 'rgba(6, 182, 212, 0.8)'; // Cyan / nominal
      if (sat.status === 'Degraded') color = 'rgba(245, 158, 11, 0.9)'; // Orange
      if (sat.status === 'Critical') color = 'rgba(239, 68, 68, 0.95)'; // Red
      if (sat.status === 'Safe Mode') color = 'rgba(139, 92, 246, 0.85)'; // Purple

      return {
        id: sat.satellite_id,
        name: sat.name,
        orbit: sat.orbit,
        radiusPct,
        angle,
        color,
        status: sat.status
      };
    });

    const draw = () => {
      // Clear canvas
      ctx.fillStyle = 'rgba(3, 0, 11, 0.15)'; // Trail fade effect
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const maxRadius = Math.min(centerX, centerY) - 15;

      // Draw grid circles (LEO, MEO, GEO concentric bands)
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
      ctx.lineWidth = 1;
      
      const rings = [0.3, 0.55, 0.8, 1.0];
      rings.forEach(pct => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, maxRadius * pct, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Draw crosshairs (vertical and horizontal axes)
      ctx.beginPath();
      ctx.moveTo(centerX - maxRadius, centerY);
      ctx.lineTo(centerX + maxRadius, centerY);
      ctx.moveTo(centerX, centerY - maxRadius);
      ctx.lineTo(centerX, centerY + maxRadius);
      ctx.stroke();

      // Draw angular degree markers
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.font = '8px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      ctx.fillText('000°', centerX, centerY - maxRadius - 6);
      ctx.fillText('090°', centerX + maxRadius + 8, centerY);
      ctx.fillText('180°', centerX, centerY + maxRadius + 6);
      ctx.fillText('270°', centerX - maxRadius - 8, centerY);

      // Draw orbital zone texts
      ctx.fillStyle = 'rgba(6, 182, 212, 0.15)';
      ctx.fillText('LEO', centerX, centerY - maxRadius * 0.3 + 6);
      ctx.fillText('MEO', centerX, centerY - maxRadius * 0.55 + 6);
      ctx.fillText('GEO', centerX, centerY - maxRadius * 0.8 + 6);

      // Draw sweep radar scanner line
      sweepAngle += 0.008;
      if (sweepAngle > Math.PI * 2) sweepAngle = 0;

      const sweepX = centerX + Math.cos(sweepAngle) * maxRadius;
      const sweepY = centerY + Math.sin(sweepAngle) * maxRadius;

      // Draw sweeping sector gradient
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, maxRadius, sweepAngle - 0.15, sweepAngle);
      ctx.lineTo(centerX, centerY);
      const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, maxRadius);
      grad.addColorStop(0, 'rgba(6, 182, 212, 0.1)');
      grad.addColorStop(1, 'rgba(6, 182, 212, 0.01)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Main sweep line
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(sweepX, sweepY);
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw satellite blips
      radarSats.forEach(sat => {
        const satX = centerX + Math.cos(sat.angle) * (maxRadius * sat.radiusPct);
        const satY = centerY + Math.sin(sat.angle) * (maxRadius * sat.radiusPct);

        // Check angle proximity to sweep line for "echo ping" flash
        const angleDiff = Math.abs(sweepAngle - sat.angle);
        const isPinged = angleDiff < 0.15 || angleDiff > Math.PI * 2 - 0.15;

        // Draw blip halo if pinged
        if (isPinged) {
          ctx.beginPath();
          ctx.arc(satX, satY, 8, 0, Math.PI * 2);
          ctx.fillStyle = sat.color.replace('0.8', '0.2').replace('0.9', '0.2').replace('0.95', '0.2');
          ctx.fill();
        }

        // Draw satellite dot (blinks red if Critical)
        const isBlinking = sat.status === 'Critical' && Math.floor(Date.now() / 250) % 2 === 0;
        
        ctx.beginPath();
        ctx.arc(satX, satY, isPinged ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = isBlinking ? 'rgba(255, 255, 255, 0.9)' : sat.color;
        ctx.fill();

        // Draw label for degraded/critical or pinged satellites
        if (isPinged || sat.status === 'Critical' || sat.status === 'Degraded') {
          ctx.fillStyle = isBlinking ? '#ef4444' : 'rgba(255, 255, 255, 0.7)';
          ctx.font = '7px Share Tech Mono';
          ctx.fillText(sat.name.split(' (')[0], satX, satY - 7);
        }
      });

      animationId = requestAnimationFrame(draw);
    };

    // Make canvas responsive to its container size
    const handleResize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.width; // Keep square aspect ratio
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, [satellites]);

  return (
    <div className="w-full relative flex items-center justify-center p-3 rounded-lg border border-cyan-500/10 glass-panel">
      {/* Target scanning indicator overlay */}
      <div className="absolute top-4 left-4 font-mono text-[9px] text-neon-cyan/50 pointer-events-none select-none">
        SCANNING_MATRIX: REVOLUTION_ACTIVE
      </div>
      <canvas ref={canvasRef} className="w-full max-w-[320px] aspect-square block bg-space-black/30 rounded-full border border-cyan-500/10 shadow-inner" />
    </div>
  );
}
