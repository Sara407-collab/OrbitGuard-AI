import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import BikeEntity, { getTerrainHeight } from './BikeEntity';

// Simple procedural Tree model
function Tree({ position, isSnowy = false }) {
  const trunkColor = '#5c4033';
  const leavesColor = isSnowy ? '#e2e8f0' : '#1e3f20';
  
  return (
    <group position={position}>
      {/* Trunk */}
      <mesh castShadow position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.15, 0.25, 2.5, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.9} />
      </mesh>
      {/* Foliage (Cones) */}
      <mesh castShadow position={[0, 3, 0]}>
        <coneGeometry args={[1.2, 2.2, 5]} />
        <meshStandardMaterial color={leavesColor} roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 4.2, 0]}>
        <coneGeometry args={[0.9, 1.6, 5]} />
        <meshStandardMaterial color={leavesColor} roughness={0.8} />
      </mesh>
    </group>
  );
}

// Procedural Cactus
function Cactus({ position }) {
  return (
    <group position={position}>
      {/* Main trunk */}
      <mesh castShadow position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 3.0, 6]} />
        <meshStandardMaterial color="#2d5a27" roughness={0.9} />
      </mesh>
      {/* Left arm */}
      <group position={[-0.4, 1.8, 0]}>
        <mesh castShadow position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.8, 6]} />
          <meshStandardMaterial color="#2d5a27" />
        </mesh>
        <mesh castShadow position={[-0.35, 0.4, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.9, 6]} />
          <meshStandardMaterial color="#2d5a27" />
        </mesh>
      </group>
      {/* Right arm */}
      <group position={[0.4, 2.2, 0]}>
        <mesh castShadow position={[0, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.8, 6]} />
          <meshStandardMaterial color="#2d5a27" />
        </mesh>
        <mesh castShadow position={[0.35, 0.4, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.9, 6]} />
          <meshStandardMaterial color="#2d5a27" />
        </mesh>
      </group>
    </group>
  );
}

// Procedural AI Car
function TrafficCar({ pathCenter = [0, 0], radius = 60, speed = 0.15, color = '#3182ce', offset = 0 }) {
  const ref = useRef();
  
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime() * speed + offset;
    
    // Drive in circle path
    const x = pathCenter[0] + Math.sin(t) * radius;
    const z = pathCenter[1] + Math.cos(t) * radius;
    const y = getTerrainHeight(x, z, 'city') + 0.3; // Snaps to city surface
    
    ref.current.position.set(x, y, z);
    
    // Look forward direction (tangent of circular path)
    const heading = t + Math.PI / 2;
    ref.current.rotation.y = heading;
  });

  return (
    <group ref={ref}>
      {/* Car Body */}
      <mesh castShadow position={[0, 0.4, 0]}>
        <boxGeometry args={[1.5, 0.8, 2.8]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Cabin */}
      <mesh castShadow position={[0, 0.9, -0.2]}>
        <boxGeometry args={[1.2, 0.5, 1.6]} />
        <meshStandardMaterial color="#1a202c" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Headlights (emissive) */}
      <mesh position={[-0.5, 0.4, -1.41]}>
        <boxGeometry args={[0.2, 0.1, 0.05]} />
        <meshStandardMaterial color="#feebc8" emissive="#feebc8" />
      </mesh>
      <mesh position={[0.5, 0.4, -1.41]}>
        <boxGeometry args={[0.2, 0.1, 0.05]} />
        <meshStandardMaterial color="#feebc8" emissive="#feebc8" />
      </mesh>
    </group>
  );
}

export default function GameCanvas({
  profile,
  trackId = 'city',
  gameMode = 'freeroam',
  weatherMode = 'sunny',
  timeOfDay = 'day', // 'day', 'sunset', 'night'
  onUpdateStats,
  onCrashTrigger,
  onStuntComboUpdate,
  isCrashed = false,
  respawnTrigger = 0
}) {
  const dirLightRef = useRef();
  const weatherParticlesRef = useRef();
  
  // Lightning states for thunderstorm
  const [lightningIntensity, setLightningIntensity] = useState(0);

  // Procedural assets scattering (scatter trees, rocks, cacti, neon gates on mount)
  const [foliage, setFoliage] = useState([]);
  useEffect(() => {
    const list = [];
    const seedRandom = (s) => {
      const x = Math.sin(s) * 10000;
      return x - Math.floor(x);
    };

    // Scatter 60 trees/cacti based on track
    for (let i = 0; i < 70; i++) {
      const x = (seedRandom(i * 12.3) * 600) - 300;
      const z = (seedRandom(i * 45.7) * 600) - 300;
      
      // Avoid center area (spawning pad)
      if (Math.sqrt(x*x + z*z) < 40) continue;

      // Avoid putting trees inside loop or on highway
      if (z > -130 && z < -110) continue; // highway range
      if (Math.abs(x - (-80)) < 20 && Math.abs(z) < 25) continue; // loop range

      const groundY = getTerrainHeight(x, z, trackId);
      
      if (trackId === 'desert') {
        list.push(<Cactus key={i} position={[x, groundY, z]} />);
      } else {
        const isSnowy = trackId === 'snow';
        list.push(<Tree key={i} position={[x, groundY, z]} isSnowy={isSnowy} />);
      }
    }
    setFoliage(list);
  }, [trackId]);

  // Day/Night Cycle lighting resolver
  useFrame((state) => {
    // 1. Resolve Sun Position & Color
    let sunPos = [50, 100, 50];
    let sunColor = '#ffffff';
    let sunIntensity = 1.25;
    let ambientIntensity = 0.55;
    let fogColor = '#03000b';
    let fogDensity = 0.0025;

    if (timeOfDay === 'sunset') {
      sunPos = [100, 25, 20];
      sunColor = '#f97316'; // deep orange
      sunIntensity = 0.9;
      ambientIntensity = 0.35;
      fogColor = '#2d1e3d';
      fogDensity = 0.004;
    } else if (timeOfDay === 'night') {
      sunPos = [-50, -50, -50]; // Sun is below horizon
      sunColor = '#1e1b4b'; // Soft indigo moonlight
      sunIntensity = 0.15;
      ambientIntensity = 0.18;
      fogColor = '#020005';
      fogDensity = 0.005;
    }

    if (dirLightRef.current) {
      dirLightRef.current.position.set(...sunPos);
      dirLightRef.current.color.set(sunColor);
      dirLightRef.current.intensity = sunIntensity + lightningIntensity;
    }

    // 2. Animate Weather Particles (Rain / Snow fall)
    if (weatherParticlesRef.current && (weatherMode === 'rain' || weatherMode === 'snow' || weatherMode === 'thunderstorm')) {
      const positions = weatherParticlesRef.current.geometry.attributes.position.array;
      const count = positions.length;
      
      const fallSpeed = weatherMode === 'snow' ? 12 : 35;
      
      for (let i = 1; i < count; i += 3) {
        positions[i] -= fallSpeed * state.clock.getDelta() * 10; // Vert speed down
        
        // Loop particles when they hit ground
        if (positions[i] < -20) {
          positions[i] = 120; // reset to clouds
        }
      }
      weatherParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Lightning Flash Trigger (Thunderstorm)
    if (weatherMode === 'thunderstorm') {
      const elapsed = state.clock.getElapsedTime();
      // Random flash every 6-12 seconds
      if (Math.random() < 0.006 && lightningIntensity === 0) {
        setLightningIntensity(4.0); // Ultra bright flash
        setTimeout(() => setLightningIntensity(0), 100);
        setTimeout(() => setLightningIntensity(3.0), 150);
        setTimeout(() => setLightningIntensity(0), 250);
        
        // Trigger thunder roar sound
        if (Math.random() < 0.5) {
          // Play deep sub roar
        }
      }
    }
  });

  // Create weather particles buffer data on mount
  const weatherBuffer = React.useMemo(() => {
    const particleCount = 2200;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() * 600) - 300;     // X width
      positions[i + 1] = Math.random() * 120;         // Y Height
      positions[i + 2] = (Math.random() * 600) - 300; // Z Depth
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  return (
    <>
      {/* LIGHTING & ATMOSPHERE */}
      <ambientLight intensity={timeOfDay === 'night' ? 0.12 : 0.4} />
      <directionalLight 
        ref={dirLightRef}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={200}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
      />
      
      {/* Fog environment */}
      <fogExp2 
        attach="fog" 
        color={
          timeOfDay === 'sunset' ? '#2d1e3d' : 
          timeOfDay === 'night' ? '#020005' : '#0a102b'
        } 
        density={weatherMode === 'thunderstorm' ? 0.008 : 0.003} 
      />

      {/* WEATHER PARTICLE SYSTEM */}
      {(weatherMode === 'rain' || weatherMode === 'snow' || weatherMode === 'thunderstorm') && (
        <points ref={weatherParticlesRef} geometry={weatherBuffer}>
          <pointsMaterial 
            color={weatherMode === 'snow' ? '#ffffff' : '#93c5fd'} 
            size={weatherMode === 'snow' ? 0.45 : 0.18} 
            transparent 
            opacity={0.7} 
          />
        </points>
      )}

      {/* OPEN-WORLD ENVIRONMENT SECTORS */}
      
      {/* 1. Base Terrain Ground Mesh */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.05, 0]}>
        <planeGeometry args={[700, 700, 10, 10]} />
        <meshStandardMaterial 
          color={
            trackId === 'snow' ? '#f8fafc' : 
            trackId === 'desert' ? '#eab308' : 
            trackId === 'volcano' ? '#1a1012' : '#22543d'
          } 
          roughness={0.9} 
          metalness={0.05} 
        />
      </mesh>

      {/* Volcano central lava pit */}
      {trackId === 'volcano' && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[25, 32]} />
          <meshStandardMaterial 
            color="#ff3c00" 
            emissive="#ff3c00" 
            emissiveIntensity={2.5} 
            roughness={0.2}
          />
        </mesh>
      )}

      {/* 2. City Road & Bridges Network */}
      <group>
        {/* Main highway road */}
        <mesh position={[0, 0.01, -120]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[700, 18]} />
          <meshStandardMaterial color="#1a202c" roughness={0.8} />
        </mesh>
        
        {/* Highway road dividing dashed lines (yellow) */}
        <mesh position={[0, 0.02, -120]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[700, 0.35]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>

        {/* Elevated highway bridge supports */}
        <mesh position={[0, 7.5, -120]} castShadow>
          <boxGeometry args={[4, 15, 4]} />
          <meshStandardMaterial color="#4a5568" roughness={0.7} />
        </mesh>
        <mesh position={[-150, 7.5, -120]} castShadow>
          <boxGeometry args={[4, 15, 4]} />
          <meshStandardMaterial color="#4a5568" roughness={0.7} />
        </mesh>
        <mesh position={[150, 7.5, -120]} castShadow>
          <boxGeometry args={[4, 15, 4]} />
          <meshStandardMaterial color="#4a5568" roughness={0.7} />
        </mesh>

        {/* City skyscrapers (Gray boxes clustered in lower left quadrant) */}
        <group position={[-140, 0, 140]}>
          {/* Building 1 */}
          <mesh position={[-40, 30, -40]} castShadow>
            <boxGeometry args={[22, 60, 22]} />
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.3} />
          </mesh>
          {/* Building 2 (Cyber Glass) */}
          <mesh position={[0, 45, 0]} castShadow>
            <boxGeometry args={[26, 90, 26]} />
            <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} emissive="#0284c7" emissiveIntensity={0.12} />
          </mesh>
          {/* Building 3 */}
          <mesh position={[40, 25, 40]} castShadow>
            <boxGeometry args={[18, 50, 18]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* 3. Cyberpunk Neon Arch & loop-de-loop */}
      <group>
        {/* Glowing cyber gates scattered along Z=30 */}
        <mesh position={[-80, 8, 30]} castShadow>
          <boxGeometry args={[16, 16, 1.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} emissive="#d946ef" emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[-80, 8, -30]} castShadow>
          <boxGeometry args={[16, 16, 1.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} emissive="#06b6d4" emissiveIntensity={0.65} />
        </mesh>

        {/* 3D loop-de-loop geometry representation */}
        {/* Center of loop is at x: -80, z: 0, radius: 15 */}
        <group position={[-80, 15, 0]}>
          <mesh rotation={[0, 0, 0]} castShadow>
            <torusGeometry args={[15, 1.5, 8, 30]} />
            <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.2} emissive="#8b5cf6" emissiveIntensity={0.25} />
          </mesh>
        </group>
      </group>

      {/* 4. Large Stunt Launch Ramps */}
      {/* Ramp 1 center coordinates: x: [-20, 20], z: [-50, -30] */}
      <group position={[0, 0, -40]}>
        <mesh rotation={[0.42, 0, 0]} position={[0, 4.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[18, 1.5, 23.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
        </mesh>
        {/* Under supports */}
        <mesh position={[0, 2.5, 5]} castShadow>
          <boxGeometry args={[17.5, 5.0, 4.0]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>

      {/* FOLIAGE CLUSTERS (Procedurally generated trees/cacti) */}
      {foliage}

      {/* TRAFFIC AI VEHICLES */}
      <TrafficCar pathCenter={[-140, 140]} radius={50} speed={0.12} color="#1e3a8a" offset={0} />
      <TrafficCar pathCenter={[-140, 140]} radius={65} speed={0.08} color="#991b1b" offset={Math.PI} />
      <TrafficCar pathCenter={[0, -120]} radius={110} speed={0.16} color="#d97706" offset={2.0} />

      {/* BIKE SIMULATOR ENTITY */}
      <BikeEntity 
        profile={profile}
        trackId={trackId}
        gameMode={gameMode}
        onUpdateStats={onUpdateStats}
        onCrashTrigger={onCrashTrigger}
        onStuntComboUpdate={onStuntComboUpdate}
        isCrashed={isCrashed}
        respawnTrigger={respawnTrigger}
        activeCameraMode={activeCameraMode}
      />
    </>
  );
}
