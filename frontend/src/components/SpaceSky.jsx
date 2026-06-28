import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import VoxelStar from './VoxelStar';

// Helper to create a soft circle texture programmatically
const createSparkleTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.3, 'rgba(255, 180, 220, 0.8)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
};

// 1. Starfield Background (twinkling space dust)
function BackgroundStarfield({ count = 800 }) {
  const pointsRef = useRef();
  const texture = useMemo(() => createSparkleTexture(), []);

  const [positions, sizes, twinklePhases] = useMemo(() => {
    const pos = [];
    const sz = [];
    const phases = [];
    for (let i = 0; i < count; i++) {
      // Random position in a large sphere
      const r = 40 + Math.random() * 40;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      pos.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      sz.push(0.1 + Math.random() * 0.3);
      phases.push(Math.random() * Math.PI * 2);
    }
    return [new Float32Array(pos), new Float32Array(sz), new Float32Array(phases)];
  }, [count]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.getElapsedTime();
    const geom = pointsRef.current.geometry;
    const sizeAttr = geom.attributes.size;

    // Twinkle effect: adjust size dynamically
    for (let i = 0; i < count; i++) {
      const scale = 0.5 + 0.5 * Math.sin(time * 2 + twinklePhases[i]);
      sizeAttr.setX(i, sizes[i] * scale);
    }
    sizeAttr.needsUpdate = true;
    
    // Slow background rotation
    pointsRef.current.rotation.y = time * 0.005;
    pointsRef.current.rotation.x = time * 0.002;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          ref={(attr) => {
            if (attr) attr.needsUpdate = true;
          }}
          attach="attributes-size"
          args={[sizes, 1]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        map={texture}
      />
    </points>
  );
}

// 2. Cosmic Nebula Clouds
function CosmicNebula() {
  const count = 4;
  const meshRef = useRef();

  const clouds = useMemo(() => {
    const list = [];
    const colors = ['#3a0ca3', '#7209b7', '#f72585', '#03001e'];
    for (let i = 0; i < count; i++) {
      list.push({
        position: [
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 15 - 15
        ],
        size: 8 + Math.random() * 10,
        color: colors[i % colors.length],
        rotationSpeed: (Math.random() - 0.5) * 0.03,
        phase: Math.random() * Math.PI
      });
    }
    return list;
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    meshRef.current.children.forEach((mesh, idx) => {
      const c = clouds[idx];
      mesh.rotation.z = t * c.rotationSpeed + c.phase;
      // Gentle pulse
      const pulse = 1.0 + Math.sin(t * 0.2 + c.phase) * 0.08;
      mesh.scale.set(pulse, pulse, pulse);
    });
  });

  const texture = useMemo(() => createSparkleTexture(), []);

  return (
    <group ref={meshRef}>
      {clouds.map((c, idx) => (
        <mesh key={idx} position={c.position}>
          <planeGeometry args={[c.size, c.size]} />
          <meshBasicMaterial
            color={c.color}
            transparent
            opacity={0.08}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            map={texture}
          />
        </mesh>
      ))}
    </group>
  );
}

// 3. Shooting Stars
function ShootingStars() {
  const [shootingStar, setShootingStar] = useState(null);
  const starRef = useRef();

  useEffect(() => {
    const trigger = () => {
      // Trigger a shooting star every 7-15 seconds
      const timer = setTimeout(() => {
        const startX = (Math.random() - 0.5) * 30;
        const startY = 10 + Math.random() * 5;
        const startZ = -15 + (Math.random() - 0.5) * 10;
        
        setShootingStar({
          pos: [startX, startY, startZ],
          dir: [-(2 + Math.random() * 4), -(1 + Math.random() * 2), 0],
          life: 0,
          maxLife: 1.0 + Math.random() * 0.8
        });
        
        trigger();
      }, 7000 + Math.random() * 8000);
      return () => clearTimeout(timer);
    };

    const cleanup = trigger();
    return cleanup;
  }, []);

  useFrame((state, delta) => {
    if (!shootingStar) return;
    
    const s = { ...shootingStar };
    s.life += delta;
    
    if (s.life >= s.maxLife) {
      setShootingStar(null);
    } else {
      s.pos[0] += s.dir[0] * delta * 5;
      s.pos[1] += s.dir[1] * delta * 5;
      setShootingStar(s);
    }
  });

  if (!shootingStar) return null;

  // Render a tail behind the shooting star
  const opacity = 1.0 - (shootingStar.life / shootingStar.maxLife);
  const points = [
    new THREE.Vector3(...shootingStar.pos),
    new THREE.Vector3(
      shootingStar.pos[0] - shootingStar.dir[0] * 0.4,
      shootingStar.pos[1] - shootingStar.dir[1] * 0.4,
      shootingStar.pos[2]
    )
  ];

  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

  return (
    <line ref={starRef} geometry={lineGeometry}>
      <lineBasicMaterial
        color="#FFB6D9"
        transparent
        opacity={opacity * 0.6}
        linewidth={2}
      />
    </line>
  );
}

// 4. Completed Wish Particle Bursts
function ParticleExplosion({ particles, setParticles }) {
  const pointsRef = useRef();
  const texture = useMemo(() => createSparkleTexture(), []);

  useFrame((state, delta) => {
    if (particles.length === 0) return;

    const updated = particles
      .map((p) => {
        return {
          ...p,
          pos: [
            p.pos[0] + p.vel[0] * delta,
            p.pos[1] + p.vel[1] * delta,
            p.pos[2] + p.vel[2] * delta
          ],
          vel: [p.vel[0] * 0.96, p.vel[1] * 0.96 - 0.15 * delta, p.vel[2] * 0.96], // gravity & drag
          age: p.age + delta
        };
      })
      .filter((p) => p.age < p.life);

    setParticles(updated);
  });

  const [positions, sizes, opacities] = useMemo(() => {
    const pos = [];
    const sz = [];
    const op = [];
    particles.forEach((p) => {
      pos.push(...p.pos);
      sz.push(p.size);
      const ratio = 1 - p.age / p.life;
      op.push(ratio);
    });
    return [new Float32Array(pos), new Float32Array(sz), new Float32Array(op)];
  }, [particles]);

  if (particles.length === 0) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.25}
        vertexColors={false}
        color="#FFB6D9"
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        map={texture}
        depthWrite={false}
      />
    </points>
  );
}

// Camera control helper to focus on stars
function CameraDirector({ focusedStar, slingshotMode, isLaunching, launchedStarPos }) {
  const { camera } = useThree();

  useFrame(() => {
    if (isLaunching && launchedStarPos) {
      // Cinematic follow: follow the star up with a slight delay/lag
      const targetCamY = launchedStarPos[1] - 0.8;
      const targetCamZ = Math.max(3.0, 5.0 - (launchedStarPos[1] * 0.05)); // slowly zoom out
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, launchedStarPos[0], 0.05);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.08);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.05);
      camera.lookAt(launchedStarPos[0], launchedStarPos[1] + 1.0, launchedStarPos[2]);
    } else if (slingshotMode) {
      // Move camera to slingshot focus
      camera.position.lerp(new THREE.Vector3(0, 0, 5), 0.08);
      camera.lookAt(0, 0, 0);
    } else if (focusedStar) {
      // Focus close to the star
      const targetX = focusedStar.position[0];
      const targetY = focusedStar.position[1];
      const targetZ = focusedStar.position[2] + 2.2;
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.06);
      camera.lookAt(focusedStar.position[0], focusedStar.position[1], focusedStar.position[2]);
    }
  });

  return null;
}

export default function SpaceSky({
  wishes = [],
  focusedStar = null,
  setFocusedStar,
  slingshotMode = false,
  isLaunching = false,
  launchedStarPos = null,
  completedWishId = null,
  onCompletionFinished
}) {
  const controlsRef = useRef();
  const [particles, setParticles] = useState([]);
  const [fadingStarId, setFadingStarId] = useState(null);
  const [fadingOpacity, setFadingOpacity] = useState(1.0);

  // Trigger completion animation
  useEffect(() => {
    if (completedWishId) {
      const star = wishes.find((w) => w.id === completedWishId);
      if (star) {
        setFadingStarId(completedWishId);
        setFadingOpacity(1.0);

        // Generate burst particles at star position
        const newParticles = [];
        const burstCount = 60;
        for (let i = 0; i < burstCount; i++) {
          const speed = 1.5 + Math.random() * 2.5;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          newParticles.push({
            pos: [...star.position],
            vel: [
              speed * Math.sin(phi) * Math.cos(theta),
              speed * Math.sin(phi) * Math.sin(theta) + 0.5, // slight upward float
              speed * Math.cos(phi)
            ],
            size: 0.15 + Math.random() * 0.25,
            age: 0,
            life: 1.0 + Math.random() * 1.5
          });
        }
        setParticles(newParticles);

        // Animate fading out the star mesh
        let opacityVal = 1.0;
        const fadeInterval = setInterval(() => {
          opacityVal -= 0.05;
          if (opacityVal <= 0) {
            clearInterval(fadeInterval);
            setFadingStarId(null);
            onCompletionFinished(completedWishId); // notify App to delete from store
          } else {
            setFadingOpacity(opacityVal);
          }
        }, 50);

        return () => clearInterval(fadeInterval);
      }
    }
  }, [completedWishId, wishes, onCompletionFinished]);

  return (
    <>
      {/* Background Atmosphere */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1.5} color="#8b5cf6" />
      <BackgroundStarfield count={1200} />
      <CosmicNebula />
      <ShootingStars />

      {/* Explosion particles */}
      <ParticleExplosion particles={particles} setParticles={setParticles} />

      {/* Render all user wishing stars in the sky */}
      {!slingshotMode &&
        wishes.map((wish) => {
          const isFading = wish.id === fadingStarId;
          const isCurrentFocused = focusedStar && focusedStar.id === wish.id;
          
          return (
            <VoxelStar
              key={wish.id}
              position={wish.position}
              scale={isCurrentFocused ? 1.4 : isFading ? 1.0 * fadingOpacity : 0.8}
              twinkleSpeed={isCurrentFocused ? 2.5 : isFading ? 4.0 : wish.twinkleSpeed}
              floatSpeed={wish.floatSpeed}
              glowIntensity={isCurrentFocused ? 2.5 : isFading ? 3.0 * fadingOpacity : 1.0}
              isTwinkling={!isFading}
              isFloating={!isFading}
              onClick={(e) => {
                e.stopPropagation();
                if (!isFading) setFocusedStar(wish);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'default';
              }}
            />
          );
        })}

      {/* Camera Coordinator */}
      <CameraDirector
        focusedStar={focusedStar}
        slingshotMode={slingshotMode}
        isLaunching={isLaunching}
        launchedStarPos={launchedStarPos}
      />

      {/* Standard Orbit Controls for exploration (disabled during slingshot or launch) */}
      {!slingshotMode && !isLaunching && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          maxDistance={35}
          minDistance={3}
          enableZoom={true}
          // Slow down control speed for peaceful movement
          rotateSpeed={0.4}
          zoomSpeed={0.5}
        />
      )}
    </>
  );
}
