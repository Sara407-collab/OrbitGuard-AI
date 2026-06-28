import React, { useRef, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import VoxelStar from './VoxelStar';
import { gameAudio } from '../services/audio';

// Helper to create a glowing circle texture programmatically
const createParticleTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.4, 'rgba(255, 20, 147, 0.7)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(canvas);
};

export default function SlingshotCradle({
  wishText = '',
  onLaunchStart,
  onLaunchUpdate,
  onLaunchComplete
}) {
  const { camera, raycaster, gl } = useThree();
  const starRef = useRef();
  
  // Mathematical plane at Z = 0 for intersection calculations
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const intersectPoint = useMemo(() => new THREE.Vector3(), []);
  
  // Slingshot parameters
  const leftAnchor = useMemo(() => new THREE.Vector3(-1.0, 0.4, 0), []);
  const rightAnchor = useMemo(() => new THREE.Vector3(1.0, 0.4, 0), []);
  const restingCenter = useMemo(() => new THREE.Vector3(0, 0.3, 0), []);
  const maxDragDist = 1.6;

  // States
  const [isDragging, setIsDragging] = useState(false);
  const [starPos, setStarPos] = useState([0, 0.3, 0]);
  const starPosRef = useRef(starPos);
  
  React.useEffect(() => {
    starPosRef.current = starPos;
  }, [starPos]);

  const [isLaunched, setIsLaunched] = useState(false);
  const [launchVelocity, setLaunchVelocity] = useState([0, 0, 0]);
  const [cameraShake, setCameraShake] = useState(0);

  // Particles & Speed Lines lists
  const [trailParticles, setTrailParticles] = useState([]);
  const [speedLines, setSpeedLines] = useState([]);

  // Band geometry update helper
  const bandsGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertices = new Float32Array(9); // 3 points: left anchor -> star -> right anchor
    vertices[0] = leftAnchor.x;
    vertices[1] = leftAnchor.y;
    vertices[2] = leftAnchor.z;
    vertices[3] = starPos[0];
    vertices[4] = starPos[1];
    vertices[5] = starPos[2];
    vertices[6] = rightAnchor.x;
    vertices[7] = rightAnchor.y;
    vertices[8] = rightAnchor.z;
    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    return geom;
  }, [starPos, leftAnchor, rightAnchor]);

  // Update band geometry buffer directly
  React.useEffect(() => {
    const posAttr = bandsGeometry.attributes.position;
    if (posAttr) {
      posAttr.setXYZ(0, leftAnchor.x, leftAnchor.y, leftAnchor.z);
      posAttr.setXYZ(1, starPos[0], starPos[1], starPos[2]);
      posAttr.setXYZ(2, rightAnchor.x, rightAnchor.y, rightAnchor.z);
      posAttr.needsUpdate = true;
    }
  }, [starPos, leftAnchor, rightAnchor, bandsGeometry]);

  // Start dragging on pointer down
  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (isLaunched) return;
    setIsDragging(true);
    gameAudio.startPullSound();
  };

  // Window listeners for dragging (ensures smooth, uninterrupted mouse movements)
  React.useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e) => {
      // Calculate normalized device coordinates relative to the canvas bounding rect
      const rect = gl.domElement.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      // Update R3F raycaster
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

      // Intersect ray with Z=0 mathematical plane
      raycaster.ray.intersectPlane(plane, intersectPoint);

      // Calculate displacement vector from resting center
      const dragVec = new THREE.Vector3().copy(intersectPoint).sub(restingCenter);
      
      // We primarily pull downwards and slightly sideways
      if (dragVec.y > 0) {
        dragVec.y = dragVec.y * 0.2; // dampen pushing upwards
      }

      // Cap maximum drag distance
      const dist = dragVec.length();
      if (dist > maxDragDist) {
        dragVec.normalize().multiplyScalar(maxDragDist);
      }

      // Set new star position
      const nextPos = new THREE.Vector3().copy(restingCenter).add(dragVec);
      setStarPos([nextPos.x, nextPos.y, nextPos.z]);

      // Modulate pitch/volume of pull sound based on stretch percentage
      const percent = dist / maxDragDist;
      gameAudio.updatePullSound(percent);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      gameAudio.stopPullSound();

      // Read current star position from ref
      const currentPos = new THREE.Vector3(...starPosRef.current);
      const dragVec = new THREE.Vector3().copy(currentPos).sub(restingCenter);
      const dist = dragVec.length();

      // If dragged enough, trigger launch. Otherwise snap back
      if (dist > 0.25) {
        setIsLaunched(true);
        if (onLaunchStart) onLaunchStart();
        gameAudio.playLaunchSound();
        
        // Calculate velocity vector (opposite of drag direction, scaled up)
        const forceMultiplier = 16.0;
        const vel = new THREE.Vector3().copy(dragVec).multiplyScalar(-1).normalize().multiplyScalar(dist * forceMultiplier);
        
        // Ensure positive upward component
        vel.y = Math.max(8.0, vel.y);

        setLaunchVelocity([vel.x, vel.y, vel.z]);
        setCameraShake(0.35); // Trigger camera shake on launch
        
        // Initialize speed lines
        const initialSpeedLines = [];
        for (let i = 0; i < 20; i++) {
          initialSpeedLines.push({
            x: (Math.random() - 0.5) * 6,
            y: (Math.random() - 0.5) * 8,
            z: -1 - Math.random() * 3,
            speed: 12 + Math.random() * 15,
            length: 0.8 + Math.random() * 1.5
          });
        }
        setSpeedLines(initialSpeedLines);

        // Play rising flight chimes after a minor delay
        setTimeout(() => {
          gameAudio.playFlightSound();
        }, 80);

      } else {
        // Snap back to center
        setStarPos([restingCenter.x, restingCenter.y, restingCenter.z]);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, camera, raycaster, gl, plane, intersectPoint, restingCenter, maxDragDist, onLaunchStart, onLaunchUpdate, gameAudio]);

  // Frame tick animation for flight physics
  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // 1. Camera shake decay
    if (cameraShake > 0) {
      const shakeAmt = cameraShake;
      camera.position.x += (Math.random() - 0.5) * shakeAmt;
      camera.position.y += (Math.random() - 0.5) * shakeAmt;
      setCameraShake((prev) => Math.max(0, prev - delta * 1.5));
    }

    // 2. Flight Animation
    if (isLaunched) {
      const nextY = starPos[1] + launchVelocity[1] * delta;
      const nextX = starPos[0] + launchVelocity[0] * delta;
      const nextZ = starPos[2] + launchVelocity[2] * delta;

      // Accelerate upward slightly (rocket thrust feeling)
      const newVelY = launchVelocity[1] + 18.0 * delta;
      setLaunchVelocity([launchVelocity[0], newVelY, launchVelocity[2]]);
      setStarPos([nextX, nextY, nextZ]);
      if (onLaunchUpdate) onLaunchUpdate([nextX, nextY, nextZ]);

      // Spawn stardust particles behind the star
      if (Math.random() < 0.8) {
        const offset = 0.15;
        const newP = {
          id: t + Math.random(),
          pos: [
            nextX + (Math.random() - 0.5) * offset,
            nextY - 0.2 + (Math.random() - 0.5) * offset,
            nextZ + (Math.random() - 0.5) * offset
          ],
          vel: [(Math.random() - 0.5) * 0.4, -4.0 - Math.random() * 4.0, (Math.random() - 0.5) * 0.4],
          opacity: 1.0,
          scale: 0.1 + Math.random() * 0.15
        };
        setTrailParticles((prev) => [...prev, newP]);
      }

      // Update speed lines movement (scrolling down past camera)
      setSpeedLines((prev) =>
        prev.map((line) => {
          let lineY = line.y - line.speed * delta;
          // Loop speed lines
          if (lineY < -6) lineY = 6;
          return { ...line, y: lineY };
        })
      );

      // Check if launch complete (flown high enough and faded out)
      if (nextY > 16.0) {
        onLaunchComplete(wishText); // callback to add wish to list
        setIsLaunched(false);
        setTrailParticles([]);
        setSpeedLines([]);
        setStarPos([restingCenter.x, restingCenter.y, restingCenter.z]);
      }
    }

    // 3. Update active trail particles aging
    if (trailParticles.length > 0) {
      setTrailParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            pos: [
              p.pos[0] + p.vel[0] * delta,
              p.pos[1] + p.vel[1] * delta,
              p.pos[2] + p.vel[2] * delta
            ],
            opacity: p.opacity - delta * 1.5
          }))
          .filter((p) => p.opacity > 0)
      );
    }
  });

  const particleTexture = useMemo(() => createParticleTexture(), []);

  return (
    <group>
      {/* 2. Slingshot supports (glowing neon pillars) */}
      {!isLaunched && (
        <group>
          {/* Left support */}
          <mesh position={[-1.05, -0.6, 0]}>
            <cylinderGeometry args={[0.03, 0.05, 2.0, 8]} />
            <meshStandardMaterial
              color="#0B091A"
              roughness={0.8}
              metalness={0.2}
              emissive="#9D4EDD"
              emissiveIntensity={0.25}
            />
          </mesh>
          <mesh position={[-1.05, 0.4, 0]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial
              color="#FF1493"
              roughness={0.1}
              emissive="#FF1493"
              emissiveIntensity={1.5}
            />
          </mesh>

          {/* Right support */}
          <mesh position={[1.05, -0.6, 0]}>
            <cylinderGeometry args={[0.03, 0.05, 2.0, 8]} />
            <meshStandardMaterial
              color="#0B091A"
              roughness={0.8}
              metalness={0.2}
              emissive="#9D4EDD"
              emissiveIntensity={0.25}
            />
          </mesh>
          <mesh position={[1.05, 0.4, 0]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial
              color="#FF1493"
              roughness={0.1}
              emissive="#FF1493"
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      )}

      {/* 3. Elastic slingshot bands (render as line) */}
      {!isLaunched && (
        <line geometry={bandsGeometry}>
          <lineBasicMaterial
            color="#FF1493"
            linewidth={3}
            transparent
            opacity={0.8}
          />
        </line>
      )}

      {/* 4. Glowing Wishing Star to pull */}
      <group onPointerDown={handlePointerDown}>
        <VoxelStar
          position={starPos}
          scale={isLaunched ? 0.65 : isDragging ? 1.0 : 0.85}
          isFloating={!isDragging && !isLaunched}
          isTwinkling={!isDragging}
          glowIntensity={isDragging ? 2.0 : isLaunched ? 2.5 : 1.2}
        />
      </group>

      {/* 5. Stardust trail (rendered as points) */}
      {trailParticles.length > 0 && (
        <group>
          {trailParticles.map((p) => (
            <mesh key={p.id} position={p.pos}>
              <planeGeometry args={[p.scale, p.scale]} />
              <meshBasicMaterial
                color="#FFB6D9"
                transparent
                opacity={p.opacity}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                map={particleTexture}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 6. Warp speed anime lines (vertical 3D lines streaming down) */}
      {isLaunched && speedLines.length > 0 && (
        <group>
          {speedLines.map((line, idx) => {
            const points = [
              new THREE.Vector3(line.x, line.y, line.z),
              new THREE.Vector3(line.x, line.y - line.length, line.z)
            ];
            const lineGeom = new THREE.BufferGeometry().setFromPoints(points);

            return (
              <line key={idx} geometry={lineGeom}>
                <lineBasicMaterial
                  color="#FFB6D9"
                  transparent
                  opacity={0.18}
                  linewidth={1}
                />
              </line>
            );
          })}
        </group>
      )}
    </group>
  );
}
