import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// 9x9 Grid representing the cute pixel-art star:
// 0 = empty
// 1 = outline (Dark Neon Pink)
// 2 = body (Soft Baby Neon Pink)
// 3 = eyes (Black)
// 4 = blush (Rose Pink)
// 5 = mouth (Black)
const STAR_GRID = [
  [0, 0, 0, 0, 1, 0, 0, 0, 0],
  [0, 0, 0, 1, 2, 1, 0, 0, 0],
  [1, 1, 1, 1, 2, 1, 1, 1, 1],
  [1, 2, 2, 2, 2, 2, 2, 2, 1],
  [0, 1, 2, 3, 2, 3, 2, 1, 0],
  [0, 0, 1, 4, 5, 4, 1, 0, 0],
  [0, 0, 1, 2, 2, 2, 1, 0, 0],
  [0, 1, 2, 1, 0, 1, 2, 1, 0],
  [0, 1, 1, 0, 0, 0, 1, 1, 0]
];

// Color palette mapping
const COLOR_MAP = {
  1: '#FF1493', // Outer outline: Dark Neon Pink
  2: '#FFB6D9', // Inner body: Soft Baby Neon Pink
  3: '#111111', // Eyes: Tiny black pixel eyes
  4: '#FF8DA1', // Blush: Small blush
  5: '#111111'  // Mouth: Small smiling face
};

export default function VoxelStar({
  position = [0, 0, 0],
  scale = 1.0,
  twinkleSpeed = 1.0,
  floatSpeed = 1.0,
  floatIntensity = 0.1,
  isTwinkling = true,
  isFloating = true,
  glowIntensity = 1.0,
  onClick,
  onPointerDown,
  onPointerOver,
  onPointerOut
}) {
  const groupRef = useRef();
  const lightRef = useRef();

  // Create grid offset calculations to center the star
  const rows = STAR_GRID.length;
  const cols = STAR_GRID[0].length;
  const halfWidth = cols / 2;
  const halfHeight = rows / 2;

  // Generate voxel coordinates and materials once for performance
  const voxels = useMemo(() => {
    const list = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type = STAR_GRID[r][c];
        if (type !== 0) {
          // Center the grid around (0, 0, 0)
          // Row index starts from top (y decreases as r increases)
          const x = c - halfWidth + 0.5;
          const y = halfHeight - r - 0.5;
          list.push({
            id: `${r}-${c}`,
            position: [x * 0.15, y * 0.15, 0],
            color: COLOR_MAP[type],
            type
          });
        }
      }
    }
    return list;
  }, [rows, cols, halfWidth, halfHeight]);

  // Shared geometry
  const boxGeom = useMemo(() => new THREE.BoxGeometry(0.15, 0.15, 0.15), []);

  // Frame animations (twinkle and float)
  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (groupRef.current) {
      // 1. Floating motion (gently bobbing up and down)
      if (isFloating) {
        groupRef.current.position.y = position[1] + Math.sin(t * 1.5 * floatSpeed) * floatIntensity;
        // Subtle tilt
        groupRef.current.rotation.z = Math.sin(t * 0.5 * floatSpeed) * 0.05;
        groupRef.current.rotation.y = Math.cos(t * 0.3 * floatSpeed) * 0.08;
      }

      // 2. Twinkling / Pulsing emissive glow
      if (isTwinkling) {
        const pulse = (Math.sin(t * 3 * twinkleSpeed) + 1.0) / 2.0; // 0 to 1
        const scalePulse = 0.95 + pulse * 0.1; // scale pulses between 0.95 and 1.05
        groupRef.current.scale.set(scale * scalePulse, scale * scalePulse, scale * scalePulse);

        // Animate point light intensity
        if (lightRef.current) {
          lightRef.current.intensity = (1.5 + pulse * 1.5) * glowIntensity;
        }

        // Animate emissive intensity on body materials
        groupRef.current.traverse((child) => {
          if (child.isMesh && child.material && child.userData.isBody) {
            child.material.emissiveIntensity = 0.3 + pulse * 0.6;
          }
        });
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      scale={[scale, scale, scale]}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Voxel elements */}
      {voxels.map((voxel) => {
        const isBody = voxel.type === 2 || voxel.type === 4; // Pink body and blush glow
        const isOutline = voxel.type === 1;

        return (
          <mesh
            key={voxel.id}
            position={voxel.position}
            geometry={boxGeom}
          >
            <meshStandardMaterial
              color={voxel.color}
              roughness={0.2}
              metalness={0.1}
              emissive={isBody ? new THREE.Color(voxel.color) : isOutline ? new THREE.Color('#9A0F5A') : new THREE.Color('#000000')}
              emissiveIntensity={isBody ? 0.6 : isOutline ? 0.3 : 0}
              toneMapped={false}
              ref={(el) => {
                if (el) {
                  // Attach flag to animate body emissiveness
                  el.userData.isBody = isBody;
                }
              }}
            />
          </mesh>
        );
      })}

      {/* Internal point light for a beautiful ambient pink glow on surroundings */}
      <pointLight
        ref={lightRef}
        color="#FFB6D9"
        intensity={2.0 * glowIntensity}
        distance={2.5}
        decay={2}
        position={[0, 0, 0.2]}
      />
    </group>
  );
}
