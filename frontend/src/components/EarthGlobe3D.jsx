import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

// 1. Rotating Globe Component (Holographic Sci-Fi Earth)
function HolographicGlobe({ kpIndex }) {
  const globeRef = useRef();
  const gridRef = useRef();
  
  // Slowly rotate the Earth
  useFrame((state, delta) => {
    if (globeRef.current) globeRef.current.rotation.y += delta * 0.05;
    if (gridRef.current) gridRef.current.rotation.y += delta * 0.05;
    if (gridRef.current) gridRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.1) * 0.1;
  });

  // Calculate globe color based on KP Index (geomagnetic activity)
  // KP >= 5 is minor storm (yellow), KP >= 7 is severe storm (red)
  const globeColor = useMemo(() => {
    if (kpIndex >= 7.0) return '#ef4444'; // Red
    if (kpIndex >= 5.0) return '#f59e0b'; // Amber
    return '#06b6d4'; // Neon Cyan (Nominal)
  }, [kpIndex]);

  return (
    <group>
      {/* Central sphere acting as core */}
      <mesh ref={globeRef}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshBasicMaterial 
          color="#030214" 
          transparent 
          opacity={0.8}
        />
      </mesh>
      
      {/* Wireframe latitude/longitude lines for holographic feel */}
      <mesh ref={gridRef}>
        <sphereGeometry args={[1.52, 24, 24]} />
        <meshBasicMaterial 
          color={globeColor} 
          wireframe
          transparent 
          opacity={0.25}
        />
      </mesh>

      {/* Atmospheric glow ring */}
      <mesh>
        <sphereGeometry args={[1.65, 32, 32]} />
        <meshBasicMaterial 
          color={globeColor}
          transparent 
          opacity={0.06}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

// 2. Satellite in Orbit Component
function Satellite({ radius, speed, color, startAngle }) {
  const satRef = useRef();

  useFrame((state) => {
    const time = state.clock.getElapsedTime() * speed + startAngle;
    const x = Math.cos(time) * radius;
    const z = Math.sin(time) * radius;
    // Introduce a slight orbital inclination tilt
    const y = Math.sin(time * 0.5) * (radius * 0.25);
    
    if (satRef.current) {
      satRef.current.position.set(x, y, z);
      // Make satellite point rotate on its axis
      satRef.current.rotation.y += 0.02;
    }
  });

  return (
    <mesh ref={satRef}>
      <boxGeometry args={[0.08, 0.08, 0.08]} />
      <meshBasicMaterial color={color} />
      {/* Glowing point halo */}
      <pointLight distance={0.5} intensity={0.5} color={color} />
    </mesh>
  );
}

// 3. Orbit Line Component
function OrbitRing({ radius, color, opacity = 0.15 }) {
  const points = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= 64; i++) {
      const theta = (i / 64) * Math.PI * 2;
      arr.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
    }
    return arr;
  }, [radius]);

  const lineGeometry = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [points]);

  return (
    <line geometry={lineGeometry}>
      <lineBasicMaterial color={color} transparent opacity={opacity} linewidth={1} />
    </line>
  );
}

// 4. Solar Storm Particle Wind Component
// Emits particles rushing from left (-X) to right (+X) and deflects around the earth
function SolarWindParticles({ kpIndex, flareClass }) {
  const count = useMemo(() => {
    if (flareClass && flareClass !== 'None') return 300;
    if (kpIndex >= 5.0) return 200;
    return 80;
  }, [kpIndex, flareClass]);

  const particlesRef = useRef();

  // Create initial particle positions and speeds
  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -8 + Math.random() * 16;      // x
      pos[i * 3 + 1] = -5 + Math.random() * 10;  // y
      pos[i * 3 + 2] = -5 + Math.random() * 10;  // z
      spd[i] = 2.0 + Math.random() * 5.0;        // speed
    }
    return [pos, spd];
  }, [count]);

  useFrame((state, delta) => {
    if (!particlesRef.current) return;
    const geo = particlesRef.current.geometry;
    const posAttr = geo.attributes.position;
    
    // Modify positions
    for (let i = 0; i < count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);
      
      // Move left to right
      x += delta * speeds[i] * (kpIndex * 0.4 + 1.0);
      
      // Deflect around Earth core (radius 1.5)
      const dist = Math.sqrt(x*x + y*y + z*z);
      if (dist < 1.7) {
        // Simple magnetic push deflection
        y += y > 0 ? 0.05 : -0.05;
        z += z > 0 ? 0.05 : -0.05;
      }

      // Recycle particles that move off screen
      if (x > 8) {
        x = -8;
        y = -4 + Math.random() * 8;
        z = -4 + Math.random() * 8;
      }
      
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  });

  // Decide solar wind color: orange/red if severe storm, purple/yellow if medium, light cyan/green if nominal
  const windColor = useMemo(() => {
    if (flareClass && flareClass.startsWith('X')) return '#ec4899'; // Flare pink
    if (kpIndex >= 7.0) return '#ef4444'; // Red storm
    if (kpIndex >= 5.0) return '#f59e0b'; // Amber warning
    return '#8b5cf6'; // Normal solar wind violet
  }, [kpIndex, flareClass]);

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute 
          attach="attributes-position"
          args={[positions, 3]} 
        />
      </bufferGeometry>
      <pointsMaterial 
        color={windColor}
        size={0.06}
        transparent
        opacity={0.7}
      />
    </points>
  );
}

export default function EarthGlobe3D({ kpIndex = 2.0, flareClass = 'None', satellites = [] }) {
  // Define orbits & split satellites
  const orbitConfig = useMemo(() => {
    return {
      LEO: { radius: 2.2, color: '#06b6d4', speed: 0.15 },
      MEO: { radius: 3.2, color: '#8b5cf6', speed: 0.09 },
      GEO: { radius: 4.2, color: '#ec4899', speed: 0.05 }
    };
  }, []);

  // Map backend satellites to Three.js orbit meshes
  const satItems = useMemo(() => {
    return satellites.map((sat, idx) => {
      const config = orbitConfig[sat.orbit] || orbitConfig.LEO;
      
      // Compute status-based color
      let color = '#10b981'; // Green (Active)
      if (sat.status === 'Degraded') color = '#f59e0b'; // Orange
      if (sat.status === 'Critical') color = '#ef4444'; // Red
      if (sat.status === 'Safe Mode') color = '#06b6d4'; // Cyan (Idle)

      return {
        id: sat.satellite_id,
        radius: config.radius,
        speed: config.speed * (1 + (idx % 3) * 0.1), // slightly vary speeds
        color: color,
        startAngle: (idx * (2 * Math.PI)) / Math.max(1, satellites.length)
      };
    });
  }, [satellites, orbitConfig]);

  return (
    <div className="w-full h-full relative bg-space-black/40 border border-cyan-500/10 rounded-lg overflow-hidden glass-panel">
      {/* Holographic scanner UI frame decoration */}
      <div className="absolute top-3 left-3 font-mono text-xs text-neon-cyan/60 z-10 flex flex-col gap-1 pointer-events-none">
        <div>ORBITAL_SCANNER: ONLINE</div>
        <div>TARGET: EARTH_ORBITS</div>
        <div>KP_INDEX: <span className="text-white font-bold">{kpIndex}</span></div>
      </div>
      
      <div className="absolute bottom-3 right-3 font-mono text-xs text-neon-cyan/50 z-10 pointer-events-none">
        FOV: 45deg | ROT: ACTIVE
      </div>

      {/* Grid crosshair corner decorations for retro sci-fi command center */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-neon-cyan/40"></div>
      <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-neon-cyan/40"></div>
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-neon-cyan/40"></div>
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-neon-cyan/40"></div>

      <Canvas camera={{ position: [0, 0, 7.5], fov: 45 }}>
        <ambientLight intensity={1.2} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        
        {/* Starfield Particles */}
        <Stars radius={100} depth={50} count={2500} factor={4} saturation={0.5} fade speed={1.5} />
        
        {/* Central Holographic Globe */}
        <HolographicGlobe kpIndex={kpIndex} />
        
        {/* Static Orbit Ring Paths */}
        <OrbitRing radius={2.2} color="#06b6d4" opacity={0.15} />
        <OrbitRing radius={3.2} color="#8b5cf6" opacity={0.15} />
        <OrbitRing radius={4.2} color="#ec4899" opacity={0.15} />

        {/* Solar Wind Particle Flow */}
        <SolarWindParticles kpIndex={kpIndex} flareClass={flareClass} />

        {/* Orbiting Satellites */}
        {satItems.map((sat) => (
          <Satellite 
            key={sat.id}
            radius={sat.radius}
            speed={sat.speed}
            color={sat.color}
            startAngle={sat.startAngle}
          />
        ))}
        
        <OrbitControls 
          enableZoom={true} 
          enablePan={false}
          maxDistance={12}
          minDistance={3.5}
        />
      </Canvas>
    </div>
  );
}
