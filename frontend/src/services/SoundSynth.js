class SoundSynth {
  constructor() {
    this.ctx = null;
    this.started = false;

    // Audio nodes
    this.osc1 = null;
    this.osc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    
    // Wind noise nodes
    this.windNoise = null;
    this.windGain = null;
    
    // Nitro noise nodes
    this.nitroNoise = null;
    this.nitroGain = null;
    
    // Weather noise nodes
    this.rainNoise = null;
    this.rainGain = null;

    // Master volume controls
    this.masterGain = null;
    this.musicVolume = 0.5;
    this.sfxVolume = 0.5;
    
    this.bgmSource = null;
    this.bgmGain = null;
  }

  init() {
    if (this.started) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // 1. Setup Engine Synthesizer
    // Combined Sawtooth + Triangle oscillators for rich low-mid rumble
    this.osc1 = this.ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    
    this.osc2 = this.ctx.createOscillator();
    this.osc2.type = 'triangle';
    
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(180, this.ctx.currentTime);
    this.engineFilter.Q.setValueAtTime(4.0, this.ctx.currentTime); // Resonance peak

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.08, this.ctx.currentTime); // Low baseline volume

    // Connect Engine
    this.osc1.connect(this.engineFilter);
    this.osc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    // Start oscillators
    this.osc1.start();
    this.osc2.start();

    // 2. Setup Noise generators for Wind, Nitro, Rain
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    // Wind Generator
    this.windNoise = this.ctx.createBufferSource();
    this.windNoise.buffer = noiseBuffer;
    this.windNoise.loop = true;
    
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(400, this.ctx.currentTime);
    windFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.01, this.ctx.currentTime);

    this.windNoise.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    this.windNoise.start();

    // Nitro Generator
    this.nitroNoise = this.ctx.createBufferSource();
    this.nitroNoise.buffer = noiseBuffer;
    this.nitroNoise.loop = true;

    const nitroFilter = this.ctx.createBiquadFilter();
    nitroFilter.type = 'highpass';
    nitroFilter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.setValueAtTime(0.0, this.ctx.currentTime); // Starts off

    this.nitroNoise.connect(nitroFilter);
    nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.masterGain);
    this.nitroNoise.start();

    // Rain Generator
    this.rainNoise = this.ctx.createBufferSource();
    this.rainNoise.buffer = noiseBuffer;
    this.rainNoise.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(1500, this.ctx.currentTime);
    rainFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.0, this.ctx.currentTime); // Starts off

    this.rainNoise.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    this.rainNoise.start();

    // 3. Setup dynamic ambient music
    this.startBGM();

    this.started = true;
  }

  // Set master volume for sound effects
  setSFXVolume(volume) {
    this.sfxVolume = volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(volume * 0.4, this.ctx.currentTime, 0.1);
    }
  }

  // Set volume for music
  setMusicVolume(volume) {
    this.musicVolume = volume;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(volume * 0.25, this.ctx.currentTime, 0.1);
    }
  }

  // Play procedural ambient BGM synth (Space-Synthesizer pad)
  startBGM() {
    if (!this.ctx) return;
    
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(this.musicVolume * 0.25, this.ctx.currentTime);
    this.bgmGain.connect(this.ctx.destination);
    
    // Procedural Synth Loop to generate cozy background drone chords
    // Chords: Am7 (A, C, E, G) -> Fmaj7 (F, A, C, E) -> G7 (G, B, D, F)
    const chords = [
      [110, 130.81, 164.81, 196.00], // Am7
      [87.31, 110.00, 130.81, 164.81], // Fmaj7
      [98.00, 123.47, 146.83, 174.61]  // G7
    ];
    
    let chordIdx = 0;
    
    const playNextChord = () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      const t = this.ctx.currentTime;
      const notes = chords[chordIdx];
      chordIdx = (chordIdx + 1) % chords.length;
      
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        // Soft synth pads
        osc.type = (idx === 0) ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq * 2, t); // Up one octave
        
        // Panning effect
        const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.05, t + 2); // Soft attack
        gain.gain.setValueAtTime(0.05, t + 8);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 10); // Soft decay
        
        if (pan) {
          pan.pan.setValueAtTime((idx % 2 === 0) ? -0.4 : 0.4, t);
          osc.connect(pan);
          pan.connect(gain);
        } else {
          osc.connect(gain);
        }
        
        gain.connect(this.bgmGain);
        osc.start(t);
        osc.stop(t + 10);
      });
      
      // Schedule next chord in 8 seconds (overlapping fade)
      this.bgmTimeout = setTimeout(playNextChord, 8000);
    };
    
    playNextChord();
  }

  // Update dynamic engine values
  // rpm: 0 to 10000
  // throttle: 0 to 1
  setEngine(rpm, throttle) {
    if (!this.started || !this.ctx) return;
    
    const t = this.ctx.currentTime;
    
    // Synthesize pitch: Map RPM to frequency
    // Standard sportbike idle ~1000 RPM (base freq 50Hz) up to redline 10000 RPM (base freq 400Hz)
    const baseFreq = 35 + (rpm * 0.035);
    
    this.osc1.frequency.setTargetAtTime(baseFreq, t, 0.05);
    this.osc2.frequency.setTargetAtTime(baseFreq * 1.503, t, 0.05); // Quint frequency offset for twin-engine roar
    
    // Synthesize distortion/thickness based on throttle
    const cutoff = 150 + (throttle * 800) + (rpm * 0.08);
    this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.05);
    
    // Scale volume based on RPM & Throttle
    const targetGain = 0.04 + (throttle * 0.12) + (rpm * 0.00001);
    this.engineGain.gain.setTargetAtTime(targetGain, t, 0.05);
  }

  // Update wind noise based on velocity
  // speed: 0 to 150 km/h
  setSpeed(speed) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    // Scale wind gain
    const windVol = Math.min(0.18, (speed / 150) * 0.18);
    this.windGain.gain.setTargetAtTime(windVol, t, 0.2);
  }

  // Update weather effects
  // rainIntensity: 0 to 1
  setWeather(rainIntensity) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    const rainVol = Math.min(0.05, rainIntensity * 0.05);
    this.rainGain.gain.setTargetAtTime(rainVol, t, 0.5);
  }

  // Trigger Nitro boost sound
  triggerNitro(active) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    const nitroVol = active ? 0.12 : 0.0;
    this.nitroGain.gain.setTargetAtTime(nitroVol, t, 0.1);
  }

  // Simulate gear shifting pitch drops
  triggerGearShift() {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    
    // Drop engine filter frequency dramatically for a split second
    const originalFreq = this.engineFilter.frequency.value;
    this.engineFilter.frequency.setValueAtTime(originalFreq, t);
    this.engineFilter.frequency.exponentialRampToValueAtTime(100, t + 0.08);
    this.engineFilter.frequency.exponentialRampToValueAtTime(originalFreq, t + 0.25);
    
    // Brief volume drop (power interruption)
    const originalGain = this.engineGain.gain.value;
    this.engineGain.gain.setValueAtTime(originalGain, t);
    this.engineGain.gain.linearRampToValueAtTime(0.01, t + 0.05);
    this.engineGain.gain.linearRampToValueAtTime(originalGain, t + 0.22);
  }

  // Metallic coin ring SFX
  playCoin() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    // Chime dual frequencies (880Hz and 1760Hz)
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    
    o1.type = 'sine';
    o1.frequency.setValueAtTime(987.77, t); // B5 note
    o2.type = 'sine';
    o2.frequency.setValueAtTime(1318.51, t); // E6 note
    
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    
    o1.connect(g);
    o2.connect(g);
    g.connect(this.masterGain || this.ctx.destination);
    
    o1.start(t);
    o2.start(t);
    o1.stop(t + 0.45);
    o2.stop(t + 0.45);
  }

  // Low frequency explosion sound for crashes
  playCrash() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    // 1. Exploding noise burst
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(250, t);
    lp.frequency.linearRampToValueAtTime(40, t + 1.2);
    
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    
    noise.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain || this.ctx.destination);
    noise.start(t);
    noise.stop(t + 1.3);

    // 2. Low-frequency oscillator sub drop
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, t);
    sub.frequency.linearRampToValueAtTime(20, t + 0.8);
    
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.3, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    
    sub.connect(subGain);
    subGain.connect(this.masterGain || this.ctx.destination);
    sub.start(t);
    sub.stop(t + 0.9);
  }

  // Stop synthesizer
  stop() {
    if (this.bgmTimeout) {
      clearTimeout(this.bgmTimeout);
    }
    
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch(e){}
    }
    this.started = false;
  }
}

export const soundSynth = new SoundSynth();
export default soundSynth;
