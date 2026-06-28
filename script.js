/**
 * Twin Star Room - Core Application Script
 * Implements interactive matching, animations, canvas sparkles, and Web Audio synthesis.
 */

// ==========================================================================
// GAME STATE
// ==========================================================================
const state = {
  matchedCount: 0,
  totalPairs: 10,
  selectedElement: null,
  isAnimating: false,
  audioInitialized: false,
  musicMuted: false,
  matchedTypes: new Set()
};

// DOM Cache
const dom = {
  roomWrapper: document.getElementById('room-wrapper'),
  cozyRoom: document.getElementById('cozy-room'),
  skyContainer: document.getElementById('sky-container'),
  matchCounter: document.getElementById('match-counter'),
  musicToggleBtn: document.getElementById('music-toggle-btn'),
  musicLabel: document.getElementById('music-label'),
  resetBtn: document.getElementById('reset-btn'),
  interactionOverlay: document.getElementById('interaction-overlay'),
  particleCanvas: document.getElementById('particle-canvas'),
  victoryModal: document.getElementById('victory-modal'),
  playAgainBtn: document.getElementById('play-again-btn'),
  ambientGlow: document.getElementById('ambient-glow')
};

// ==========================================================================
// WEB AUDIO SYNTHESIZER (Calming Chime & Sound FX Generator)
// ==========================================================================
class AmbientSynth {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.musicActive = false;
    
    // Pentatonic scale frequencies (F# Major Pentatonic - very cozy, floating vibe)
    // F#3, G#3, A#3, C#4, D#4, F#4, G#4, A#4, C#5, D#5, F#5
    this.scale = [
      185.00, 207.65, 233.08, 277.18, 311.13, 
      369.99, 415.30, 466.16, 554.37, 622.25, 739.99
    ];
    
    // Delay effect components for echoey spacey reverb
    this.delayNode = null;
    this.feedbackNode = null;
  }

  init() {
    if (this.ctx) return;
    
    // Create audio context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Create feedback delay node for rich, dreamy echo
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.5; // 500ms delay

    this.feedbackNode = this.ctx.createGain();
    this.feedbackNode.gain.value = 0.35; // 35% feedback

    // Connect delay circuit
    this.delayNode.connect(this.feedbackNode);
    this.feedbackNode.connect(this.delayNode);
    
    // Connect to destination (speakers)
    this.delayNode.connect(this.ctx.destination);
    
    state.audioInitialized = true;
    
    // Start ambient scheduler if not muted
    if (!state.musicMuted) {
      this.startMusic();
    }
  }

  // Play a soft bell/chime note with envelope
  playNote(frequency, duration = 2.0, volume = 0.15, startTime = 0) {
    if (!this.ctx || state.musicMuted) return;
    
    // Ensure audio context is running (fixes chrome auto-suspend)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const t = this.ctx.currentTime + startTime;
    
    // Main Oscillator (Triangle wave for warm bell tone)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    
    // Subtle second oscillator (Sine wave at +1 octave for airiness)
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = frequency * 2;

    // Amplitude Envelope
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, t);
    gainNode.gain.linearRampToValueAtTime(volume, t + 0.05); // Attack
    gainNode.gain.exponentialRampToValueAtTime(volume * 0.4, t + 0.3); // Decay
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + duration); // Release

    // Sub-Osc Gain (slightly quieter)
    const subGainNode = this.ctx.createGain();
    subGainNode.gain.setValueAtTime(0, t);
    subGainNode.gain.linearRampToValueAtTime(volume * 0.4, t + 0.04);
    subGainNode.gain.exponentialRampToValueAtTime(0.0001, t + duration * 0.8);

    // Connections
    osc.connect(gainNode);
    subOsc.connect(subGainNode);
    
    // Route to direct out and to delay effect
    gainNode.connect(this.ctx.destination);
    gainNode.connect(this.delayNode);
    
    subGainNode.connect(this.ctx.destination);
    subGainNode.connect(this.delayNode);
    
    osc.start(t);
    subOsc.start(t);
    
    osc.stop(t + duration);
    subOsc.stop(t + duration);
  }

  // Soft low buzz for error/mismatch
  playErrorSound() {
    if (!this.ctx || state.musicMuted) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.18);
    
    // Lowpass filter to make it soft and warm, not harsh
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, t);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, t);
    gainNode.gain.linearRampToValueAtTime(0.2, t + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.25);
  }

  // Short selection sound
  playSelectSound() {
    // A tiny cute high chime
    this.playNote(523.25, 0.4, 0.08); // C5
  }

  // Joyful double chime on match success
  playMatchSound() {
    const now = 0;
    this.playNote(554.37, 1.5, 0.15, now); // C#5
    this.playNote(830.61, 2.5, 0.10, now + 0.1); // G#5 (pure fifth interval, very bright)
  }

  // Grand sparkling sweep when game is won
  playVictorySound() {
    const scaleToPlay = [277.18, 369.99, 466.16, 554.37, 622.25, 739.99, 830.61, 932.33];
    scaleToPlay.forEach((freq, idx) => {
      this.playNote(freq, 2.5, 0.12, idx * 0.12);
    });
  }

  // Ambient music generator loop (cozy chime sequence)
  startMusic() {
    if (this.musicActive) return;
    this.musicActive = true;
    
    const scheduleNext = () => {
      if (!this.musicActive || state.musicMuted) return;
      
      // Select 1 or 2 random notes from the F# major pentatonic scale
      const randomIdx = Math.floor(Math.random() * this.scale.length);
      const freq = this.scale[randomIdx];
      
      // Play a soft ambient chime
      this.playNote(freq, 3.5, 0.08);
      
      // Occasional harmony note
      if (Math.random() > 0.6) {
        const harmonyIdx = (randomIdx + 2) % this.scale.length;
        const harmonyFreq = this.scale[harmonyIdx];
        this.playNote(harmonyFreq, 3.0, 0.05, 0.2);
      }
      
      // Schedule next notes at varying relaxed intervals (2.5s - 4.5s)
      const nextDelay = 2500 + Math.random() * 2000;
      this.musicTimer = setTimeout(scheduleNext, nextDelay);
    };
    
    scheduleNext();
  }

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

const synth = new AmbientSynth();

// ==========================================================================
// PARTICLE SYSTEM (Canvas Sparkling Stars)
// ==========================================================================
const particles = [];
let animationFrameId = null;

function resizeCanvas() {
  const rect = dom.cozyRoom.getBoundingClientRect();
  dom.particleCanvas.width = rect.width;
  dom.particleCanvas.height = rect.height;
}

// Particle Class
class Sparkle {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    // Slighly randomized velocities
    this.vx = vx || (Math.random() - 0.5) * 1.5;
    this.vy = vy || (Math.random() * 0.8 + 0.3); // general drift down
    this.size = Math.random() * 3 + 1.5;
    this.color = `hsl(${45 + Math.random() * 15}, 100%, ${80 + Math.random() * 20}%)`; // Warm golden hues
    this.life = 0;
    this.maxLife = Math.random() * 40 + 30; // lifetime frames
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life++;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = 1 - (this.life / this.maxLife);
    ctx.shadowBlur = this.size * 2;
    ctx.shadowColor = '#ffd700';
    
    ctx.fillStyle = this.color;
    
    // Draw star/diamond shape
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - this.size);
    ctx.lineTo(this.x + this.size * 0.6, this.y);
    ctx.lineTo(this.x, this.y + this.size);
    ctx.lineTo(this.x - this.size * 0.6, this.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// Particle Loop
function updateParticles() {
  const ctx = dom.particleCanvas.getContext('2d');
  ctx.clearRect(0, 0, dom.particleCanvas.width, dom.particleCanvas.height);

  // 1. Spawn particles on active floating stars
  const floatingStars = document.querySelectorAll('.matched-floating-star');
  const roomRect = dom.cozyRoom.getBoundingClientRect();
  
  floatingStars.forEach(star => {
    const starRect = star.getBoundingClientRect();
    // Convert coordinate to relative canvas coordinates
    const sx = starRect.left - roomRect.left + starRect.width / 2;
    const sy = starRect.top - roomRect.top + starRect.height / 2;
    
    // Spawn 2 sparkles per frame along the rising path
    for (let i = 0; i < 2; i++) {
      const vx = (Math.random() - 0.5) * 1.8;
      const vy = Math.random() * 0.8 + 0.4; // drifting slightly downwards as star rises
      particles.push(new Sparkle(sx, sy, vx, vy));
    }
  });

  // 2. Spawn occasional faint background twinkles in window sky
  if (state.matchedCount > 0 && Math.random() > 0.8) {
    const skyRect = document.querySelector('.room-window').getBoundingClientRect();
    const rx = skyRect.left - roomRect.left + Math.random() * skyRect.width;
    const ry = skyRect.top - roomRect.top + Math.random() * skyRect.height;
    particles.push(new Sparkle(rx, ry, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4));
  }

  // 3. Update & Draw current particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.update();
    p.draw(ctx);
    
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
    }
  }

  animationFrameId = requestAnimationFrame(updateParticles);
}

// ==========================================================================
// CORE GAMEPLAY LOGIC
// ==========================================================================

// Handle object selection and matchmaking
function handleObjectClick(e) {
  // Prevent interactions during matched animation transitions
  if (state.isAnimating) return;
  
  // Find closest parent room object
  const clickedObj = e.currentTarget;
  const objId = clickedObj.id;
  const objType = clickedObj.dataset.type;

  // Initialize synthesizer on first user interaction
  if (!state.audioInitialized) {
    synth.init();
  }

  // Ignore if already matched
  if (clickedObj.classList.contains('matched')) return;

  // If no object is currently selected
  if (!state.selectedElement) {
    state.selectedElement = clickedObj;
    clickedObj.classList.add('selected');
    synth.playSelectSound();
    return;
  }

  // If clicking the same element again, deselect it
  if (state.selectedElement.id === objId) {
    state.selectedElement.classList.remove('selected');
    state.selectedElement = null;
    synth.playSelectSound();
    return;
  }

  // We have a selection and clicked another object
  const firstObj = state.selectedElement;
  const secondObj = clickedObj;

  // Check for Match
  if (firstObj.dataset.type === secondObj.dataset.type) {
    // MATCH FOUND!
    handleMatchSuccess(firstObj, secondObj);
  } else {
    // MISMATCH!
    handleMatchFailure(firstObj, secondObj);
  }
}

// Successful Match Sequence
function handleMatchSuccess(objA, objB) {
  state.isAnimating = true;
  
  // Remove selected states
  objA.classList.remove('selected');
  objB.classList.remove('selected');
  
  // Add matched state (will trigger fadeout in style.css)
  objA.classList.add('matched');
  objB.classList.add('matched');
  
  // Increment stats
  state.matchedCount++;
  state.matchedTypes.add(objA.dataset.type);
  dom.matchCounter.textContent = `${state.matchedCount}/10`;
  
  synth.playMatchSound();

  // Calculate coordinates for the merging animations
  const roomRect = dom.cozyRoom.getBoundingClientRect();
  const rectA = objA.getBoundingClientRect();
  const rectB = objB.getBoundingClientRect();

  // Middle points in pixels relative to the room container
  const posA = {
    x: ((rectA.left - roomRect.left) + rectA.width / 2),
    y: ((rectA.top - roomRect.top) + rectA.height / 2)
  };
  const posB = {
    x: ((rectB.left - roomRect.left) + rectB.width / 2),
    y: ((rectB.top - roomRect.top) + rectB.height / 2)
  };
  
  const midpoint = {
    x: (posA.x + posB.x) / 2,
    y: (posA.y + posB.y) / 2
  };

  // 1. Create two merging glow dots in interaction overlay
  const dotA = createGlowDot(posA.x, posA.y);
  const dotB = createGlowDot(posB.x, posB.y);

  // Trigger DOM flow so CSS transition runs
  setTimeout(() => {
    dotA.style.left = `${midpoint.x}px`;
    dotA.style.top = `${midpoint.y}px`;
    dotA.style.transform = 'translate(-50%, -50%) scale(0.3)';
    dotA.style.opacity = '0.5';

    dotB.style.left = `${midpoint.x}px`;
    dotB.style.top = `${midpoint.y}px`;
    dotB.style.transform = 'translate(-50%, -50%) scale(0.3)';
    dotB.style.opacity = '0.5';
  }, 30);

  // 2. Once they meet at the midpoint, merge into a floating golden star
  setTimeout(() => {
    // Remove the merging dots
    dotA.remove();
    dotB.remove();

    // Create the beautiful rising golden star
    const floatingStar = document.createElement('div');
    floatingStar.className = 'matched-floating-star';
    floatingStar.innerHTML = '★';
    floatingStar.style.left = `${midpoint.x}px`;
    floatingStar.style.top = `${midpoint.y}px`;
    
    dom.interactionOverlay.appendChild(floatingStar);

    // Calculate landing coords inside window sky frame
    const windowEl = document.querySelector('.room-window');
    const windowRect = windowEl.getBoundingClientRect();
    
    // Choose a random spot inside window boundaries
    const targetRelX = 0.15 + Math.random() * 0.7; // 15% to 85% width
    const targetRelY = 0.15 + Math.random() * 0.65; // 15% to 80% height

    const pxTargetX = windowRect.left - roomRect.left + (windowRect.width * targetRelX);
    const pxTargetY = windowRect.top - roomRect.top + (windowRect.height * targetRelY);

    // Trigger CSS keyframe-like float transitions
    setTimeout(() => {
      floatingStar.style.transition = 'left 2.0s cubic-bezier(0.25, 1, 0.5, 1), top 2.0s cubic-bezier(0.25, 1, 0.5, 1), transform 2.0s ease, opacity 2.0s ease';
      floatingStar.style.left = `${pxTargetX}px`;
      floatingStar.style.top = `${pxTargetY}px`;
      floatingStar.style.transform = 'translate(-50%, -50%) scale(0.6)';
    }, 50);

    // 3. After floating completes, place permanent star in sky
    setTimeout(() => {
      floatingStar.remove();
      
      // Add permanent small twinkling star in window sky
      const skyStar = document.createElement('div');
      skyStar.className = 'sky-star';
      skyStar.innerHTML = '★';
      skyStar.style.left = `${targetRelX * 100}%`;
      skyStar.style.top = `${targetRelY * 100}%`;
      skyStar.style.animationDelay = `${Math.random() * 2}s`;
      
      dom.skyContainer.appendChild(skyStar);

      // Unlock selection input
      state.isAnimating = false;
      state.selectedElement = null;

      // Check for Game Victory
      if (state.matchedCount === state.totalPairs) {
        handleVictory();
      }
    }, 2050);

  }, 500);
}

// Failed Match Sequence
function handleMatchFailure(objA, objB) {
  state.isAnimating = true;
  
  objA.classList.remove('selected');
  objA.classList.add('shake');
  objB.classList.add('shake');
  
  synth.playErrorSound();

  // Reset animations after duration
  setTimeout(() => {
    objA.classList.remove('shake');
    objB.classList.remove('shake');
    state.selectedElement = null;
    state.isAnimating = false;
  }, 450);
}

// Create a small glowing circular dot helper
function createGlowDot(x, y) {
  const dot = document.createElement('div');
  dot.style.position = 'absolute';
  dot.style.width = '24px';
  dot.style.height = '24px';
  dot.style.borderRadius = '50%';
  dot.style.background = 'radial-gradient(circle, #fffdf0 0%, #ffd269 60%, rgba(255,210,105,0) 100%)';
  dot.style.boxShadow = '0 0 12px #ffd700';
  dot.style.left = `${x}px`;
  dot.style.top = `${y}px`;
  dot.style.transform = 'translate(-50%, -50%)';
  dot.style.pointerEvents = 'none';
  dot.style.transition = 'left 0.48s cubic-bezier(0.5, 0, 0.5, 1), top 0.48s cubic-bezier(0.5, 0, 0.5, 1), transform 0.48s ease, opacity 0.48s ease';
  dot.style.zIndex = '12';
  
  dom.interactionOverlay.appendChild(dot);
  return dot;
}

// ==========================================================================
// VICTORY SEQUENCE
// ==========================================================================
function handleVictory() {
  // 1. Transition ambient glow opacity & brightness of the room
  dom.cozyRoom.classList.add('victory-bright');
  dom.ambientGlow.style.opacity = '1';
  
  // 2. Play victory music harp sequence
  setTimeout(() => {
    synth.playVictorySound();
  }, 500);

  // 3. Show victory message card modal with smooth slide in
  setTimeout(() => {
    dom.victoryModal.classList.remove('hidden');
    // Force reflow
    dom.victoryModal.offsetHeight;
    dom.victoryModal.classList.add('active');
  }, 1800);
}

// ==========================================================================
// CONTROLS & RESET ACTIONS
// ==========================================================================

// Reset the entire board
function resetGame() {
  // Reset core states
  state.matchedCount = 0;
  state.selectedElement = null;
  state.isAnimating = false;
  state.matchedTypes.clear();
  dom.matchCounter.textContent = '0/10';

  // Restore room brightness
  dom.cozyRoom.classList.remove('victory-bright');
  dom.ambientGlow.style.opacity = '';

  // Clear matched objects
  const objects = document.querySelectorAll('.room-object');
  objects.forEach(obj => {
    obj.classList.remove('matched', 'selected', 'shake');
  });

  // Clear all sky stars inside the window sky
  const skyStars = dom.skyContainer.querySelectorAll('.sky-star');
  skyStars.forEach(star => star.remove());

  // Hide Victory Modal
  dom.victoryModal.classList.remove('active');
  setTimeout(() => {
    dom.victoryModal.classList.add('hidden');
  }, 800);

  // Flash ambient light
  dom.cozyRoom.style.opacity = '0.3';
  setTimeout(() => {
    dom.cozyRoom.style.opacity = '1';
  }, 150);
}

// Toggle Ambient Synthesizer Music
function toggleMusic() {
  state.musicMuted = !state.musicMuted;
  
  if (state.musicMuted) {
    synth.stopMusic();
    dom.musicLabel.textContent = 'Music Off';
    dom.musicToggleBtn.classList.add('muted');
    // Visual mute wave fade
    document.querySelector('.volume-waves').style.opacity = '0.2';
  } else {
    // If first time, initialize AudioContext
    if (!state.audioInitialized) {
      synth.init();
    } else {
      synth.startMusic();
    }
    dom.musicLabel.textContent = 'Music On';
    dom.musicToggleBtn.classList.remove('muted');
    document.querySelector('.volume-waves').style.opacity = '1';
  }
}

// ==========================================================================
// EVENT LISTENERS & SETUP
// ==========================================================================
function setupEventListeners() {
  // Object click detection
  const objects = document.querySelectorAll('.room-object');
  objects.forEach(obj => {
    obj.addEventListener('click', handleObjectClick);
  });

  // HUD controls
  dom.musicToggleBtn.addEventListener('click', toggleMusic);
  dom.resetBtn.addEventListener('click', resetGame);
  dom.playAgainBtn.addEventListener('click', resetGame);

  // Resize canvas when room container dimensions update
  window.addEventListener('resize', resizeCanvas);
  
  // Global interaction key trigger (to kickstart audio if browser blocks it initially)
  document.addEventListener('click', () => {
    if (!state.audioInitialized) {
      synth.init();
    }
  }, { once: true });
}

// Initialize Application
function initApp() {
  setupEventListeners();
  resizeCanvas();
  
  // Start Sparkles Animation Frame Loop
  updateParticles();
}

// Run init on DOM load
window.addEventListener('DOMContentLoaded', initApp);
