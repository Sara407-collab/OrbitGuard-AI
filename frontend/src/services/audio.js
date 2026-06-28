// Dynamic Web Audio API Synthesizer for Wishing Star Game
// Generates all sound effects and ambient tracks programmatically, avoiding static asset dependencies.

class GameAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.volume = 0.5;

    // Active synth references
    this.pullOsc = null;
    this.pullGain = null;
    this.droneOscs = [];
    this.droneGain = null;
    this.isDronePlaying = false;
  }

  // Initialize the audio context (must be called via user interaction)
  init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Master volume control
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Ambient channel
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(this.musicEnabled ? 0.35 : 0, this.ctx.currentTime);
      this.ambientGain.connect(this.masterGain);

      // Start ambient music if enabled
      if (this.musicEnabled) {
        this.startAmbientDrone();
      }
    } catch (e) {
      console.error("Web Audio API not supported in this browser:", e);
    }
  }

  // Set global volume (0 to 1)
  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 0.1);
    }
  }

  // Enable/disable music
  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (this.ambientGain && this.ctx) {
      const targetGain = enabled ? 0.35 : 0;
      this.ambientGain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 0.5);
      if (enabled && !this.isDronePlaying) {
        this.startAmbientDrone();
      }
    }
  }

  // Enable/disable SFX
  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  // Ambient backing track: complex, peaceful synth drone
  startAmbientDrone() {
    if (!this.ctx || this.isDronePlaying) return;
    this.isDronePlaying = true;

    // Frequencies representing a warm, open space chord (e.g. C major 9: C, G, D, E)
    const baseFreqs = [65.41, 98.00, 146.83, 164.81]; // C2, G2, D3, E3
    this.droneOscs = [];

    baseFreqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      
      // Use warm triangle waves
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      // Add a lowpass filter to make it soft and sub-bass focused
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(250 + idx * 50, this.ctx.currentTime);

      // Connect: Osc -> Filter -> OscGain -> AmbientGain
      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(this.ambientGain);

      // Low frequency oscillator (LFO) for slow volume modulation
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      
      lfo.frequency.setValueAtTime(0.05 + idx * 0.02, this.ctx.currentTime); // very slow (12s to 20s cycles)
      lfoGain.gain.setValueAtTime(0.04, this.ctx.currentTime); // subtle volume wave
      
      lfo.connect(lfoGain);
      lfoGain.connect(oscGain.gain);

      // Set baseline gain
      oscGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

      osc.start();
      lfo.start();

      this.droneOscs.push({ osc, lfo, oscGain, lfoGain });
    });
  }

  stopAmbientDrone() {
    this.droneOscs.forEach(({ osc, lfo }) => {
      try {
        osc.stop();
        lfo.stop();
      } catch (e) {}
    });
    this.droneOscs = [];
    this.isDronePlaying = false;
  }

  // Slingshot pull sound: dynamic tone pitching up as you pull
  startPullSound() {
    if (!this.ctx || !this.sfxEnabled) return;
    this.init(); // Ensure initialized
    this.stopPullSound();

    this.pullOsc = this.ctx.createOscillator();
    this.pullGain = this.ctx.createGain();

    // Soft sine wave for magical charging
    this.pullOsc.type = 'sine';
    this.pullOsc.frequency.setValueAtTime(140, this.ctx.currentTime);

    // Apply vibrato for sparkle effect
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibrato.frequency.setValueAtTime(12, this.ctx.currentTime); // 12Hz shimmer
    vibratoGain.gain.setValueAtTime(5, this.ctx.currentTime);   // 5Hz variation

    vibrato.connect(vibratoGain);
    vibratoGain.connect(this.pullOsc.frequency);
    vibrato.start();

    // Connect
    this.pullOsc.connect(this.pullGain);
    this.pullGain.connect(this.masterGain);

    // Fade in
    this.pullGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.pullGain.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + 0.15);

    this.pullOsc.start();
    this.pullOsc.vibrato = vibrato; // Keep reference to stop it later
  }

  updatePullSound(percent) {
    if (!this.ctx || !this.pullOsc || !this.sfxEnabled) return;
    const clampedPercent = Math.max(0, Math.min(1, percent));
    
    // Pitch rises from 140Hz to 480Hz
    const targetFreq = 140 + clampedPercent * 340;
    this.pullOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.05);

    // Volume intensifies slightly
    const targetGain = 0.08 + clampedPercent * 0.14;
    this.pullGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
  }

  stopPullSound() {
    if (this.pullOsc) {
      const currentOsc = this.pullOsc;
      const currentGain = this.pullGain;
      
      // Fade out rapidly to avoid clicks
      if (this.ctx) {
        currentGain.gain.setValueAtTime(currentGain.gain.value, this.ctx.currentTime);
        currentGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        setTimeout(() => {
          try {
            currentOsc.stop();
            if (currentOsc.vibrato) currentOsc.vibrato.stop();
          } catch (e) {}
        }, 120);
      }
      this.pullOsc = null;
      this.pullGain = null;
    }
  }

  // Release whoosh sound: filtered noise sweep
  playLaunchSound() {
    if (!this.ctx || !this.sfxEnabled) return;
    this.init();

    const bufferSize = this.ctx.sampleRate * 0.4; // 0.4 seconds whoosh
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Fill buffer with white noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    // Filter sweep (creates the wind/whoosh sound)
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.0, this.ctx.currentTime);
    
    // Sweep center frequency from 220Hz up to 2200Hz, then decaying
    filter.frequency.setValueAtTime(220, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2200, this.ctx.currentTime + 0.12);
    filter.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.4);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);

    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    noiseSource.start();
    noiseSource.stop(this.ctx.currentTime + 0.4);
  }

  // Ascending flight chime: plays a pentatonic run rising into space
  playFlightSound() {
    if (!this.ctx || !this.sfxEnabled) return;
    this.init();

    // Pentatonic scale starting at F#4 (F#4, G#4, A#4, C#5, D#5, F#5, G#5, A#5)
    const freqs = [369.99, 415.30, 466.16, 554.37, 622.25, 739.99, 830.61, 932.33];
    const now = this.ctx.currentTime;

    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const delay = idx * 0.08; // staggered entries
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);

      // Sparkly chime envelope: instant attack, fast decay
      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.12 - idx * 0.01, now + delay + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.45);

      // Lowpass filter to keep notes warm and spacey
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, now + delay);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now + delay);
      osc.stop(now + delay + 0.5);
    });

    // Also layer a soft ascending resonant wind sound
    const windOsc = this.ctx.createOscillator();
    const windGain = this.ctx.createGain();
    
    windOsc.type = 'triangle';
    windOsc.frequency.setValueAtTime(180, now);
    windOsc.frequency.exponentialRampToValueAtTime(900, now + 0.85);

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.setValueAtTime(300, now);
    windFilter.frequency.linearRampToValueAtTime(800, now + 0.85);

    windGain.gain.setValueAtTime(0.15, now);
    windGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    windOsc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.masterGain);

    windOsc.start(now);
    windOsc.stop(now + 0.85);
  }

  // Completion chime: pure, rich metallic bell chime
  playCompletionSound() {
    if (!this.ctx || !this.sfxEnabled) return;
    this.init();

    const fundamental = 659.25; // E5 (emotional, bright note)
    const partials = [1, 1.5, 2, 2.5, 3, 4.2]; // bell harmonics
    const gains = [0.25, 0.15, 0.10, 0.06, 0.04, 0.02];
    const now = this.ctx.currentTime;

    partials.forEach((ratio, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratio, now);

      // Bell envelope: instant strike, long exponential decay
      const decayTime = 2.5 / ratio; // higher frequencies decay faster
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(gains[idx], now + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decayTime);

      osc.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + decayTime + 0.1);
    });

    // Staggered magical sparkle run on top of the bell
    const runFreqs = [1318.51, 1567.98, 1975.53, 2637.02]; // E6, G6, B6, E7
    runFreqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const delay = 0.1 + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);

      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.08, now + delay + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.3);

      osc.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now + delay);
      osc.stop(now + delay + 0.4);
    });
  }
}

export const gameAudio = new GameAudio();
export default gameAudio;
