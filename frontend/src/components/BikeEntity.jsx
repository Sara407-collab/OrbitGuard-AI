import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import soundSynth from '../services/SoundSynth';

// Keyboard controls handler hook
function useKeyboard() {
  const [keys, setKeys] = useState({
    forward: false, backward: false, left: false, right: false,
    nitro: false, stunt1: false, stunt2: false, handbrake: false,
    camera: false
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') setKeys(prev => ({ ...prev, forward: true }));
      if (k === 's' || e.key === 'ArrowDown') setKeys(prev => ({ ...prev, backward: true }));
      if (k === 'a' || e.key === 'ArrowLeft') setKeys(prev => ({ ...prev, left: true }));
      if (k === 'd' || e.key === 'ArrowRight') setKeys(prev => ({ ...prev, right: true }));
      if (e.key === 'Shift') setKeys(prev => ({ ...prev, nitro: true }));
      if (k === '1') setKeys(prev => ({ ...prev, stunt1: true }));
      if (k === '2') setKeys(prev => ({ ...prev, stunt2: true }));
      if (e.key === ' ') setKeys(prev => ({ ...prev, handbrake: true }));
      if (k === 'c') setKeys(prev => ({ ...prev, camera: true }));
    };

    const handleKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') setKeys(prev => ({ ...prev, forward: false }));
      if (k === 's' || e.key === 'ArrowDown') setKeys(prev => ({ ...prev, backward: false }));
      if (k === 'a' || e.key === 'ArrowLeft') setKeys(prev => ({ ...prev, left: false }));
      if (k === 'd' || e.key === 'ArrowRight') setKeys(prev => ({ ...prev, right: false }));
      if (e.key === 'Shift') setKeys(prev => ({ ...prev, nitro: false }));
      if (k === '1') setKeys(prev => ({ ...prev, stunt1: false }));
      if (k === '2') setKeys(prev => ({ ...prev, stunt2: false }));
      if (e.key === ' ') setKeys(prev => ({ ...prev, handbrake: false }));
      if (k === 'c') setKeys(prev => ({ ...prev, camera: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return keys;
}

// Math terrain function to resolve world collisions and heights
export function getTerrainHeight(x, z, trackId = 'city') {
  // World bounds
  if (Math.abs(x) > 350 || Math.abs(z) > 350) return -10;

  let baseHeight = 0;
  
  // 1. Natural terrain waves (based on track ID)
  if (trackId === 'forest') {
    // Redwood hills
    baseHeight = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 6;
  } else if (trackId === 'desert') {
    // Sandy dunes
    baseHeight = Math.sin(x * 0.03) * 8 + Math.cos(z * 0.03) * 5;
  } else if (trackId === 'snow') {
    // Mountain slopes
    baseHeight = -x * 0.2 + Math.cos(z * 0.04) * 12;
  } else if (trackId === 'space') {
    // anti gravity gaps
    baseHeight = Math.sin(x * 0.08) * 3 - 2;
  } else if (trackId === 'volcano') {
    // Volcano crater rise
    const distFromCenter = Math.sqrt(x*x + z*z);
    if (distFromCenter < 120) {
      baseHeight = Math.max(0, 15 - (distFromCenter * 0.12));
    }
  }

  // 2. High structures & stunt ramps (Procedural)
  // Ramp 1: Large ramp near center of active map
  // Ramp coordinates: x: [-20, 20], z: [-50, -30]
  if (z > -50 && z < -30 && x > -25 && x < 25) {
    const rampProgress = (z - (-50)) / 20; // 0 to 1
    const rampHeight = rampProgress * 12; // 0 to 12m height
    baseHeight = Math.max(baseHeight, rampHeight);
  }

  // Ramp 2: Mountain launch pad
  if (z > 40 && z < 70 && x > 80 && x < 110) {
    const progress = (z - 40) / 30;
    baseHeight = Math.max(baseHeight, progress * 20);
  }

  // 3. Cyberpunk loop-de-loop
  // Center of loop is at x: -80, z: 0. Radius: 15. Runs along z axis.
  const loopX = -80;
  const loopRadius = 15;
  if (Math.abs(x - loopX) < 8 && Math.abs(z) < loopRadius) {
    // If inside loop z-limits, calculate vertical curve
    const loopProgress = (z + loopRadius) / (loopRadius * 2); // 0 to 1
    const angle = loopProgress * Math.PI * 2; // 0 to 2pi
    // Loop height (only if angle describes a climb)
    const loopY = Math.sin(angle) * loopRadius + loopRadius;
    baseHeight = Math.max(baseHeight, loopY);
  }

  // 4. Elevated Highway Bridges
  // Runs along x direction at z = -120, height = 15
  if (z > -130 && z < -110) {
    baseHeight = Math.max(baseHeight, 15);
  }

  return baseHeight;
}

export default function BikeEntity({
  profile,
  trackId = 'city',
  gameMode = 'freeroam',
  onUpdateStats, // Sends speed, RPM, gears, position, nitro, fuel, health, wanted, etc. to parent for HUD
  onCrashTrigger,
  onStuntComboUpdate,
  activeCameraMode = 'third_person',
  isCrashed = false,
  respawnTrigger = 0
}) {
  const { camera } = useThree();
  const keys = useKeyboard();

  // 3D Refs
  const bikeRef = useRef();
  const frontForkRef = useRef();
  const rearSwingarmRef = useRef();
  const frontWheelRef = useRef();
  const rearWheelRef = useRef();
  const exhaustEmitterRef = useRef();
  const exhaustEmitterFireRef = useRef();
  
  // Rider Ref joints for stunts
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();

  // Physics State Variables
  const physics = useRef({
    position: new THREE.Vector3(0, 5, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    rotation: new THREE.Euler(0, 0, 0, 'YXZ'),
    speed: 0, // km/h
    rpm: 1000,
    gear: 1,
    nitroReserve: 100,
    fuelReserve: 100,
    health: 100,
    wantedLevel: gameMode === 'police_chase' ? 2 : 0,
    policeCarPos: new THREE.Vector3(0, 0, 150), // Pursuing cop
    
    // Suspension state
    frontSuspension: 0.35, // fork offset
    rearSuspension: 0.0, // swingarm rotation
    
    // Air states
    onGround: true,
    airTime: 0,
    stuntRotationPitch: 0,
    stuntRotationYaw: 0,
    activeStunts: [],
    stuntScore: 0,
    stuntMultiplier: 1.0,
    
    // Leaning/drift values
    steerAngle: 0,
    leanAngle: 0,
    driftSlip: 0
  });

  // Respawn listener
  useEffect(() => {
    physics.current.position.set(0, 5, 0);
    physics.current.velocity.set(0, 0, 0);
    physics.current.rotation.set(0, 0, 0);
    physics.current.speed = 0;
    physics.current.rpm = 1000;
    physics.current.gear = 1;
    physics.current.health = 100;
    physics.current.fuelReserve = 100;
    physics.current.nitroReserve = 100;
    physics.current.onGround = true;
    physics.current.stuntScore = 0;
    physics.current.stuntMultiplier = 1.0;
    physics.current.activeStunts = [];
    if (bikeRef.current) {
      bikeRef.current.position.set(0, 5, 0);
      bikeRef.current.rotation.set(0, 0, 0);
    }
  }, [respawnTrigger]);

  // Handle camera toggling (C key)
  const [camMode, setCamMode] = useState(activeCameraMode);
  const [lastCamToggle, setLastCamToggle] = useState(0);

  // Initialize SoundSynth on mount
  useEffect(() => {
    soundSynth.init();
    return () => {
      soundSynth.stop();
    };
  }, []);

  useFrame((state, delta) => {
    // Throttle high dt spikes
    const dt = Math.min(0.03, delta);
    const p = physics.current;

    // Handle camera mode change
    if (keys.camera && state.clock.getElapsedTime() - lastCamToggle > 0.4) {
      const modes = ['first_person', 'third_person', 'helmet_cam', 'drone_cam'];
      const nextIdx = (modes.indexOf(camMode) + 1) % modes.length;
      setCamMode(modes[nextIdx]);
      setLastCamToggle(state.clock.getElapsedTime());
    }

    if (isCrashed) {
      // Simulating a minor fall sequence for the bike
      p.velocity.y -= 9.8 * dt;
      p.position.addScaledVector(p.velocity, dt);
      
      const groundHeight = getTerrainHeight(p.position.x, p.position.z, trackId);
      if (p.position.y < groundHeight) {
        p.position.y = groundHeight;
        p.velocity.set(0, 0, 0);
      }
      if (bikeRef.current) {
        bikeRef.current.position.copy(p.position);
        bikeRef.current.rotation.z = Math.PI / 2.3; // Laid flat on ground
      }
      
      soundSynth.setEngine(1000, 0);
      soundSynth.setSpeed(0);
      return;
    }

    // ----------------------------------------------------
    // 1. TERRAIN & CONTACT RESOLUTION
    // ----------------------------------------------------
    const groundY = getTerrainHeight(p.position.x, p.position.z, trackId);
    
    // Friction coefficients based on surface
    let terrainGrip = 1.0; // Asphalt
    if (trackId === 'forest') terrainGrip = 0.65; // Muddy dirt road
    if (trackId === 'desert') terrainGrip = 0.45; // Sandy grip slip
    if (trackId === 'snow') terrainGrip = 0.25;  // Ice/snow slip

    // Hover bike handles all terrain at 100% grip!
    if (profile.selected_bike === 'hoverbike') {
      terrainGrip = 1.0;
    }

    // Gravity pull
    p.velocity.y -= 9.8 * dt;

    // Check if wheels are on/below ground
    const thresholdHeight = groundY + 0.1;
    if (p.position.y <= thresholdHeight) {
      p.position.y = groundY;
      p.velocity.y = 0;
      
      if (!p.onGround) {
        // Landing suspension compression!
        p.frontSuspension = 0.10; // compress fork heavily
        p.rearSuspension = Math.PI / 12; // compress rear swingarm
        
        // Play landing crash sound if landing vertical velocity was high
        if (p.velocity.y < -5.0) {
          p.health = Math.max(10, p.health - Math.floor(Math.abs(p.velocity.y) * 1.5));
          if (p.health < 20) {
            // Low health warning
          }
        }
        
        // Resolve stunt landing success
        if (p.activeStunts.length > 0) {
          const rotationOffset = Math.abs(p.leanAngle) + Math.abs(p.rotation.z);
          // If landing orientation was vertical enough
          if (rotationOffset < Math.PI / 5) {
            const addedCoins = Math.floor(p.stuntScore * p.stuntMultiplier * 0.5);
            // Completed combo!
            onStuntComboUpdate({
              stunts: [...p.activeStunts],
              score: Math.floor(p.stuntScore * p.stuntMultiplier),
              success: true
            });
            soundSynth.playCoin();
          } else {
            // Failed landing -> Crash!
            onCrashTrigger();
            soundSynth.playCrash();
          }
        }
        
        p.onGround = true;
        p.airTime = 0;
        p.activeStunts = [];
        p.stuntScore = 0;
        p.stuntMultiplier = 1.0;
        p.stuntRotationPitch = 0;
        p.stuntRotationYaw = 0;
      }
    } else {
      // Bike is in mid-air
      p.onGround = false;
      p.airTime += dt;
      
      // Decelerate suspension back to relaxed position
      p.frontSuspension = THREE.MathUtils.lerp(p.frontSuspension, 0.35, 8 * dt);
      p.rearSuspension = THREE.MathUtils.lerp(p.rearSuspension, 0.0, 8 * dt);
    }

    // ----------------------------------------------------
    // 2. INPUT & ACCELERATION & GEAR BOX
    // ----------------------------------------------------
    let throttleInput = keys.forward ? 1.0 : 0.0;
    let brakeInput = keys.backward ? 1.0 : 0.0;
    
    // Performance stats based on selected bike + upgrade levels
    const engineUpgrade = profile?.upgrades?.engine || 1;
    const brakesUpgrade = profile?.upgrades?.brakes || 1;
    const nitroUpgrade = profile?.upgrades?.nitro || 1;

    let maxVelocity = 40 + engineUpgrade * 5; // Base cap
    let driveForce = 15 + engineUpgrade * 3.5;
    let brakeForce = 25 + brakesUpgrade * 5;

    // Adjust parameters for different bike archetypes
    if (profile?.selected_bike === 'dirtbike') {
      maxVelocity *= 0.85;
      driveForce *= 1.25; // Massive off-road torque
    } else if (profile?.selected_bike === 'cruiser') {
      maxVelocity *= 0.95;
      driveForce *= 0.9;
      brakeForce *= 0.85;
    } else if (profile?.selected_bike === 'hoverbike') {
      maxVelocity *= 1.4; // Top speed hover
      driveForce *= 1.35;
    }

    // Handle Nitro Boost
    let isNitroActive = false;
    if (keys.nitro && p.nitroReserve > 0 && p.onGround && throttleInput > 0) {
      isNitroActive = true;
      driveForce *= (1.5 + nitroUpgrade * 0.15);
      maxVelocity *= 1.3;
      p.nitroReserve = Math.max(0, p.nitroReserve - 25 * dt); // Consumes nitro
    } else if (!keys.nitro) {
      // Recharges nitro when not active
      p.nitroReserve = Math.min(100, p.nitroReserve + (5 + nitroUpgrade * 2) * dt);
    }

    // Connect nitro sound
    soundSynth.triggerNitro(isNitroActive);

    // Fuel consumption
    if (throttleInput > 0) {
      p.fuelReserve = Math.max(0, p.fuelReserve - 1.5 * dt);
      if (p.fuelReserve <= 0) {
        throttleInput = 0; // Out of fuel!
      }
    }

    // Physics force solver
    const forwardDirection = new THREE.Vector3(0, 0, -1).applyEuler(p.rotation);
    
    // Speed (horizontal magnitude)
    const horizVelocity = new THREE.Vector3(p.velocity.x, 0, p.velocity.z);
    let speedMag = horizVelocity.length();
    p.speed = speedMag * 3.6; // Convert to km/h

    // Apply engine drive force
    if (p.onGround && throttleInput > 0 && speedMag < maxVelocity) {
      p.velocity.addScaledVector(forwardDirection, driveForce * throttleInput * terrainGrip * dt);
    }

    // Apply braking/reverse
    if (p.onGround && brakeInput > 0) {
      if (speedMag > 0.5) {
        // Brake force against movement
        const brakeDir = horizVelocity.clone().normalize().negate();
        p.velocity.addScaledVector(brakeDir, brakeForce * brakeInput * dt);
      } else {
        // Reverse gear
        p.velocity.addScaledVector(forwardDirection, -4.0 * brakeInput * dt);
      }
    }

    // Air resistance/drag
    p.velocity.x *= (1.0 - 0.22 * dt);
    p.velocity.z *= (1.0 - 0.22 * dt);

    // Apply horizontal translation
    p.position.x += p.velocity.x * dt;
    p.position.z += p.velocity.z * dt;
    p.position.y += p.velocity.y * dt;

    // ----------------------------------------------------
    // 3. ENGINE RPM & GEAR BOX AUDIO SIMULATION
    // ----------------------------------------------------
    // Basic automatic gearbox simulation
    let targetGear = 1;
    if (p.speed > 160) targetGear = 6;
    else if (p.speed > 120) targetGear = 5;
    else if (p.speed > 85) targetGear = 4;
    else if (p.speed > 55) targetGear = 3;
    else if (p.speed > 25) targetGear = 2;
    else targetGear = 1;

    if (targetGear !== p.gear) {
      p.gear = targetGear;
      soundSynth.triggerGearShift();
    }

    // Compute RPM: matches speed relative to current gear
    const gearSpeedRanges = [25, 55, 85, 120, 160, 260];
    const rangeMin = p.gear === 1 ? 0 : gearSpeedRanges[p.gear - 2];
    const rangeMax = gearSpeedRanges[p.gear - 1];
    const speedRatioInGear = (p.speed - rangeMin) / (rangeMax - rangeMin);
    
    let targetRPM = 1000 + Math.max(0, speedRatioInGear) * 8000;
    if (throttleInput === 0) {
      // Decelerate to idle RPM
      targetRPM = THREE.MathUtils.lerp(p.rpm, 1000, 3 * dt);
    }
    p.rpm = THREE.MathUtils.lerp(p.rpm, targetRPM, 6 * dt);

    // Update sound synthesizer engine values
    soundSynth.setEngine(p.rpm, throttleInput);
    soundSynth.setSpeed(p.speed);
    soundSynth.setWeather(trackId === 'snow' ? 0.0 : trackId === 'forest' ? 0.35 : 0.0);

    // ----------------------------------------------------
    // 4. STEERING & LEANING & DRIFTING
    // ----------------------------------------------------
    let steerInput = 0;
    if (keys.left) steerInput = 1.0;
    if (keys.right) steerInput = -1.0;

    // Steering speed scaling (harder to turn at extreme speeds)
    const steerSpeed = 2.5 - Math.min(1.8, (p.speed / 150) * 1.8);
    p.steerAngle = THREE.MathUtils.lerp(p.steerAngle, steerInput * 0.45, 8 * dt);

    if (p.onGround && speedMag > 1.0) {
      // Yaw rotation (turning)
      p.rotation.y += p.steerAngle * steerSpeed * (p.velocity.z < 0 ? 1 : -1) * dt;
      
      // Roll rotation (leaning)
      // Leaning maps to speed + steering direction
      let targetLean = -p.steerAngle * (0.8 + (p.speed / 200) * 0.8);
      
      // Handbrake drifting (Space key) increases lean & sliding!
      if (keys.handbrake && terrainGrip < 0.9) {
        targetLean *= 1.6;
        p.driftSlip = THREE.MathUtils.lerp(p.driftSlip, Math.abs(p.steerAngle) * 2.5, 5 * dt);
      } else {
        p.driftSlip = THREE.MathUtils.lerp(p.driftSlip, 0.0, 8 * dt);
      }
      
      p.leanAngle = THREE.MathUtils.lerp(p.leanAngle, targetLean, 6 * dt);
    } else {
      p.leanAngle = THREE.MathUtils.lerp(p.leanAngle, 0.0, 4 * dt);
      p.driftSlip = 0.0;
    }

    // ----------------------------------------------------
    // 5. STUNTS & ORIENTATION RESOLUTION IN MID-AIR
    // ----------------------------------------------------
    if (!p.onGround) {
      // In air, W/S keys steer pitch (Flips), A/D keys steer roll/yaw (Spins)
      let airPitchInput = 0;
      if (keys.forward) airPitchInput = 1.5; // pitch down
      if (keys.backward) airPitchInput = -1.5; // pitch up (Backflip)
      
      let airRollInput = 0;
      if (keys.left) airRollInput = 1.5;
      if (keys.right) airRollInput = -1.5;

      p.rotation.x += airPitchInput * dt;
      p.rotation.z += airRollInput * dt;

      // Track stunt rotation angles
      p.stuntRotationPitch += Math.abs(airPitchInput * dt);
      p.stuntRotationYaw += Math.abs(airRollInput * dt);

      // Evaluate rotation milestones for flips and spins
      // Backflip check
      if (p.stuntRotationPitch >= Math.PI * 2) {
        p.stuntRotationPitch -= Math.PI * 2;
        const flipType = airPitchInput < 0 ? 'Backflip' : 'Frontflip';
        if (!p.activeStunts.includes(flipType)) {
          p.activeStunts.push(flipType);
          p.stuntScore += 500;
          p.stuntMultiplier += 0.5;
        } else {
          // Double flip
          p.activeStunts.push(`Double ${flipType}`);
          p.stuntScore += 1000;
          p.stuntMultiplier += 0.75;
        }
      }
      
      // 360 Spin check
      if (p.stuntRotationYaw >= Math.PI * 2) {
        p.stuntRotationYaw -= Math.PI * 2;
        if (!p.activeStunts.includes('360 Spin')) {
          p.activeStunts.push('360 Spin');
          p.stuntScore += 600;
          p.stuntMultiplier += 0.5;
        } else {
          p.activeStunts.push('720 Spin');
          p.stuntScore += 1200;
          p.stuntMultiplier += 1.0;
        }
      }

      // Check keyboard stunt triggers
      if (keys.stunt1) {
        // Superman stunt
        if (!p.activeStunts.includes('Superman')) {
          p.activeStunts.push('Superman');
          p.stuntScore += 800;
          p.stuntMultiplier += 0.4;
        }
      }
      if (keys.stunt2) {
        // No-Hands stunt
        if (!p.activeStunts.includes('No-Hands')) {
          p.activeStunts.push('No-Hands');
          p.stuntScore += 700;
          p.stuntMultiplier += 0.3;
        }
      }
    }

    // ----------------------------------------------------
    // 6. SYNCHRONIZE 3D TRANSFORMATIONS & ANIMS
    // ----------------------------------------------------
    if (bikeRef.current) {
      bikeRef.current.position.copy(p.position);
      
      // Smoothly blend rotations
      // Yaw/Pitch/Roll assembly
      const quatYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotation.y);
      const quatPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), p.rotation.x);
      
      // Apply cornering lean angle to roll component
      const quatRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), p.rotation.z + p.leanAngle);
      
      const finalQuat = quatYaw.multiply(quatPitch).multiply(quatRoll);
      bikeRef.current.quaternion.slerp(finalQuat, 12 * dt);
    }

    // Animate wheels rotation (matching velocity)
    const wheelRotFactor = speedMag * dt * 4.0;
    if (frontWheelRef.current) frontWheelRef.current.rotation.x -= wheelRotFactor;
    if (rearWheelRef.current) rearWheelRef.current.rotation.x -= wheelRotFactor;

    // Rig front forks for steering direction
    if (frontForkRef.current) {
      frontForkRef.current.rotation.y = THREE.MathUtils.lerp(frontForkRef.current.rotation.y, p.steerAngle * 0.8, 12 * dt);
      frontForkRef.current.position.y = p.frontSuspension;
    }

    // Rig rear swingarm suspension rotation
    if (rearSwingarmRef.current) {
      rearSwingarmRef.current.rotation.z = THREE.MathUtils.lerp(rearSwingarmRef.current.rotation.z, -p.rearSuspension, 12 * dt);
    }

    // ----------------------------------------------------
    // 7. RIDER STUNT MESH POSITIONING
    // ----------------------------------------------------
    // Superman stunt raises/extends legs back, pulls arms
    if (keys.stunt1 && !p.onGround) {
      if (leftLegRef.current) leftLegRef.current.rotation.z = Math.PI / 1.5; // extend legs back
      if (rightLegRef.current) rightLegRef.current.rotation.z = Math.PI / 1.5;
      if (leftArmRef.current) leftArmRef.current.rotation.z = -Math.PI / 6;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -Math.PI / 6;
    } 
    // No-Hands releases handlebars (raise arms up/wide)
    else if (keys.stunt2 && !p.onGround) {
      if (leftArmRef.current) leftArmRef.current.rotation.z = -Math.PI / 1.2; // arms up
      if (rightArmRef.current) rightArmRef.current.rotation.z = -Math.PI / 1.2;
      if (leftLegRef.current) leftLegRef.current.rotation.z = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.z = 0;
    }
    // Normal driving pose
    else {
      if (leftLegRef.current) leftLegRef.current.rotation.z = Math.PI / 6; // sitting bent pose
      if (rightLegRef.current) rightLegRef.current.rotation.z = Math.PI / 6;
      if (leftArmRef.current) leftArmRef.current.rotation.z = -Math.PI / 3; // hold handlebars
      if (rightArmRef.current) rightArmRef.current.rotation.z = -Math.PI / 3;
    }

    // ----------------------------------------------------
    // 8. PARTICLE EFFECT TRIGGERS & EXHAUST
    // ----------------------------------------------------
    if (exhaustEmitterRef.current) {
      // Scales exhaust smoke based on throttle
      const scale = 0.5 + throttleInput * 1.5;
      exhaustEmitterRef.current.scale.set(scale, scale, scale);
    }
    if (exhaustEmitterFireRef.current) {
      // Visual nitro flame scaling
      const fireScale = isNitroActive ? 3.0 : 0.0;
      exhaustEmitterFireRef.current.scale.set(fireScale, fireScale, fireScale);
    }

    // ----------------------------------------------------
    // 9. DYNAMIC CAMERA RIG ATTACHMENT
    // ----------------------------------------------------
    const bikePos = p.position.clone();
    const bikeRot = p.rotation.y;
    
    let cameraOffset = new THREE.Vector3(0, 3.5, 7.5); // Default Third Person Chase
    let lookAtOffset = new THREE.Vector3(0, 1.2, -1.5);
    
    if (camMode === 'first_person') {
      // Mounted right behind handlebars looking forward
      cameraOffset.set(0, 1.35, -0.6);
      lookAtOffset.set(0, 1.1, -10.0);
    } else if (camMode === 'helmet_cam') {
      // Head height looking forward, inherits roll vibrations
      cameraOffset.set(0, 2.1, -0.3);
      lookAtOffset.set(0, 1.9, -15.0);
    } else if (camMode === 'drone_cam') {
      // Wide orbital drone floating
      cameraOffset.set(Math.sin(state.clock.getElapsedTime() * 0.15) * 15, 8.0, Math.cos(state.clock.getElapsedTime() * 0.15) * 15);
      lookAtOffset.set(0, 0, 0);
    }

    // Rotate camera offset relative to bike yaw heading
    const rotatedOffset = cameraOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), bikeRot);
    const targetCamPos = bikePos.clone().add(rotatedOffset);
    const targetLookAt = bikePos.clone().add(lookAtOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), bikeRot));

    // Smooth interpolations using lerp
    camera.position.lerp(targetCamPos, 5 * dt);
    
    // Smooth camera lookAt point
    const currentLookAt = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    currentLookAt.lerp(targetLookAt, 6 * dt);
    camera.lookAt(currentLookAt);

    // ----------------------------------------------------
    // 10. NOTIFY PARENT CONTROLLER WITH STATS
    // ----------------------------------------------------
    onUpdateStats({
      speed: p.speed,
      rpm: p.rpm,
      gear: p.gear,
      nitro: p.nitroReserve,
      fuel: p.fuelReserve,
      health: p.health,
      position: { x: p.position.x, z: p.position.z },
      stuntCombo: [...p.activeStunts],
      stuntScore: p.stuntScore,
      stuntMultiplier: p.stuntMultiplier,
      wantedLevel: p.wantedLevel
    });
  });

  // Procedural bike parts configurations
  const rimsColor = profile?.customization?.rims_color || '#ffffff';
  const bodyColor = profile?.customization?.body_color || '#ff0055';
  const paintStyle = profile?.customization?.paint_style || 'metallic';
  const underglowColor = profile?.customization?.underglow_color || '#00ffff';
  const underglowEnabled = profile?.customization?.underglow_enabled || false;

  // Materials config based on style
  let metalness = 0.5;
  let roughness = 0.5;
  let emissive = new THREE.Color(0x000000);
  if (paintStyle === 'metallic') {
    metalness = 0.95;
    roughness = 0.15;
  } else if (paintStyle === 'matte') {
    metalness = 0.05;
    roughness = 0.95;
  } else if (paintStyle === 'chrome') {
    metalness = 1.0;
    roughness = 0.02;
  } else if (paintStyle === 'glow') {
    metalness = 0.2;
    roughness = 0.4;
    emissive = new THREE.Color(bodyColor).multiplyScalar(0.7);
  }

  return (
    <group ref={bikeRef}>
      {/* 3D BIKE CHASSIS */}
      <group>
        {/* Core frame body */}
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.6, 1.6]} />
          <meshStandardMaterial 
            color={bodyColor} 
            metalness={metalness} 
            roughness={roughness} 
            emissive={emissive}
          />
        </mesh>
        
        {/* Fuel Tank */}
        <mesh position={[0, 1.1, -0.2]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.8, 8]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial 
            color={bodyColor} 
            metalness={metalness} 
            roughness={roughness} 
            emissive={emissive}
          />
        </mesh>

        {/* Engine block (metallic dark chrome) */}
        <mesh position={[0, 0.4, 0.1]} castShadow>
          <boxGeometry args={[0.45, 0.4, 0.6]} />
          <meshStandardMaterial color="#2d3748" metalness={0.9} roughness={0.3} />
        </mesh>

        {/* Dynamic neon underglow plane */}
        {underglowEnabled && (
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.9, 1.8]} />
            <meshBasicMaterial color={underglowColor} transparent opacity={0.65} />
          </mesh>
        )}

        {/* Exhaust pipe stock/racing */}
        <group position={[0.22, 0.25, 0.85]} rotation={[0.2, 0.1, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color={profile?.customization?.exhaust === 'racing' ? '#805ad5' : '#cbd5e1'} metalness={0.95} roughness={0.05} />
          </mesh>
          
          {/* Emitters for exhaust particle/nitro flaring */}
          <mesh ref={exhaustEmitterRef} position={[0, 0, 0.38]}>
            <sphereGeometry args={[0.05, 4, 4]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
          </mesh>
          <mesh ref={exhaustEmitterFireRef} position={[0, 0, 0.4]}>
            <coneGeometry args={[0.08, 0.3, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshBasicMaterial color="#00d8ff" toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* FRONT STEERING FORK GROUP */}
      <group ref={frontForkRef} position={[0, 0.7, -0.8]}>
        {/* Triple tree clamps */}
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.45, 0.06, 0.12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Handlebars */}
        <group position={[0, 0.45, 0.05]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.75, 8]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
          </mesh>
          {/* Handles */}
          <mesh position={[-0.35, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.1, 8]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
          <mesh position={[0.35, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.1, 8]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
        </group>

        {/* Dual Shock absorber pipes */}
        <mesh position={[-0.16, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.8, 8]} />
          <meshStandardMaterial color="#eab308" metalness={0.95} roughness={0.1} /> {/* gold forks */}
        </mesh>
        <mesh position={[0.16, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.8, 8]} />
          <meshStandardMaterial color="#eab308" metalness={0.95} roughness={0.1} />
        </mesh>

        {/* Front Wheel */}
        <group ref={frontWheelRef} position={[0, -0.6, 0]}>
          {/* Rubber Tire */}
          <mesh castShadow>
            <torusGeometry args={[0.42, 0.08, 12, 24]} rotation={[0, Math.PI / 2, 0]} />
            <meshStandardMaterial color="#111827" roughness={0.95} />
          </mesh>
          {/* Custom Rim and Hub spokes */}
          <mesh castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.06, 8, 1, true]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} roughness={0.1} />
          </mesh>
          {/* Rim spokes (crossing cylinders) */}
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.02, 0.65, 0.02]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.02, 0.65, 0.02]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} />
          </mesh>
        </group>
      </group>

      {/* REAR SWINGARM GROUP */}
      <group ref={rearSwingarmRef} position={[0, 0.4, 0.3]}>
        {/* Metal struts */}
        <mesh position={[-0.14, -0.1, 0.45]} castShadow>
          <boxGeometry args={[0.04, 0.08, 0.95]} />
          <meshStandardMaterial color="#718096" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[0.14, -0.1, 0.45]} castShadow>
          <boxGeometry args={[0.04, 0.08, 0.95]} />
          <meshStandardMaterial color="#718096" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* Rear Wheel */}
        <group ref={rearWheelRef} position={[0, -0.3, 0.85]}>
          <mesh castShadow>
            <torusGeometry args={[0.42, 0.11, 12, 24]} rotation={[0, Math.PI / 2, 0]} />
            <meshStandardMaterial color="#111827" roughness={0.95} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.08, 8, 1, true]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} roughness={0.1} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 3]}>
            <boxGeometry args={[0.02, 0.65, 0.02]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 3]}>
            <boxGeometry args={[0.02, 0.65, 0.02]} />
            <meshStandardMaterial color={rimsColor} metalness={0.9} />
          </mesh>
        </group>
      </group>

      {/* PROCEDURAL RIDER CHARACTER */}
      <group position={[0, 0.8, -0.1]}>
        {/* Torso body */}
        <mesh position={[0, 0.3, 0.05]} castShadow>
          <cylinderGeometry args={[0.18, 0.12, 0.55, 8]} />
          <meshStandardMaterial color={profile?.customization?.outfit === 'cyber' ? '#12131a' : '#1a202c'} roughness={0.6} />
        </mesh>

        {/* Rider Helmet and visor */}
        <group position={[0, 0.72, 0.08]}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color={bodyColor} metalness={0.9} roughness={0.15} />
          </mesh>
          {/* Glowing visor shield */}
          <mesh position={[0, 0.04, -0.09]}>
            <boxGeometry args={[0.2, 0.08, 0.1]} />
            <meshStandardMaterial 
              color={underglowColor} 
              emissive={underglowColor} 
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>

        {/* Left Arm Joint */}
        <group ref={leftArmRef} position={[-0.23, 0.48, 0]}>
          <mesh position={[0, -0.15, -0.1]} castShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.32, 6]} rotation={[-Math.PI / 4, 0, 0]} />
            <meshStandardMaterial color="#1a202c" />
          </mesh>
        </group>

        {/* Right Arm Joint */}
        <group ref={rightArmRef} position={[0.23, 0.48, 0]}>
          <mesh position={[0, -0.15, -0.1]} castShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.32, 6]} rotation={[-Math.PI / 4, 0, 0]} />
            <meshStandardMaterial color="#1a202c" />
          </mesh>
        </group>

        {/* Left Leg Joint */}
        <group ref={leftLegRef} position={[-0.14, 0.08, 0]}>
          <mesh position={[0, -0.18, 0.1]} castShadow>
            <cylinderGeometry args={[0.07, 0.05, 0.35, 6]} rotation={[Math.PI / 6, 0, 0]} />
            <meshStandardMaterial color="#2d3748" />
          </mesh>
        </group>

        {/* Right Leg Joint */}
        <group ref={rightLegRef} position={[0.14, 0.08, 0]}>
          <mesh position={[0, -0.18, 0.1]} castShadow>
            <cylinderGeometry args={[0.07, 0.05, 0.35, 6]} rotation={[Math.PI / 6, 0, 0]} />
            <meshStandardMaterial color="#2d3748" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
