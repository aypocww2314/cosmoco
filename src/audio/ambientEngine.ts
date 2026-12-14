class CosmicAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private padOscs: { osc: OscillatorNode; gain: GainNode }[] = [];
  private padFilter: BiquadFilterNode | null = null;
  private chordTimer: number | null = null;
  private chimeTimer: number | null = null;
  private chordIndex = 0;
  private enabled = true;
  private started = false;

  // Lush cosmic Dorian/Lydian chord frequencies (Hz)
  private readonly chords: number[][] = [
    [146.83, 220.0, 293.66, 329.63, 440.0], // Dm9
    [130.81, 196.0, 261.63, 329.63, 392.0], // Cmaj7
    [116.54, 174.61, 261.63, 293.66, 349.23], // Bbmaj9
    [110.0, 164.81, 246.94, 293.66, 392.0], // Am11
  ];

  // Pentatonic shimmer notes (Hz)
  private readonly shimmerNotes: number[] = [
    587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66,
  ];

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && this.enabled) {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.55 : 0;

    // Gentle spatial feedback delay for cosmic depth
    this.delayNode = this.ctx.createDelay(1.5);
    this.delayNode.delayTime.value = 0.42;

    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.36;

    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1350;

    this.delayNode.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(this.delayNode);
    delayFilter.connect(this.masterGain);

    this.masterGain.connect(this.ctx.destination);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.32;

    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 480;
    this.padFilter.Q.value = 0.8;

    // LFO gently breathes the pad filter
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padFilter.frequency);
    lfo.start();

    this.padFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    this.ambientGain.connect(this.delayNode);

    this.startPadVoices();
  }

  private startPadVoices(): void {
    if (!this.ctx || !this.padFilter || this.started) return;
    this.started = true;

    const initialChord = this.chords[0];
    initialChord.forEach((freq, i) => {
      if (!this.ctx || !this.padFilter) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (i - 2) * 4.5;
      gain.gain.value = i === 0 ? 0.22 : 0.12;
      osc.connect(gain);
      gain.connect(this.padFilter);
      osc.start();
      this.padOscs.push({ osc, gain });
    });

    this.chordTimer = window.setInterval(() => {
      if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
      this.chordIndex = (this.chordIndex + 1) % this.chords.length;
      const chord = this.chords[this.chordIndex];
      const now = this.ctx.currentTime;
      this.padOscs.forEach((voice, idx) => {
        const targetFreq = chord[idx] ?? chord[0];
        voice.osc.frequency.setTargetAtTime(targetFreq, now, 1.8);
      });
    }, 9500);

    this.chimeTimer = window.setInterval(() => {
      if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
      if (Math.random() < 0.72) {
        this.playAmbientChime();
      }
    }, 3400);
  }

  private playAmbientChime(): void {
    if (!this.ctx || !this.masterGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const freq = this.shimmerNotes[Math.floor(Math.random() * this.shimmerNotes.length)];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);
    osc.start(now);
    osc.stop(now + 3.4);
  }

  public setEnabled(enable: boolean): void {
    this.enabled = enable;
    if (enable) {
      this.init();
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (enable) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.masterGain.gain.setTargetAtTime(0.55, now, 0.25);
    } else {
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playCollectStarlight(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playBoost(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playHit(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playTriviaResult(correct: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const notes = correct ? [523.25, 659.25, 783.99] : [311.13, 277.18];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain || !this.delayNode) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playWeaponFire(weapon: 'laser' | 'plasma' | 'missile' | 'quantum'): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (weapon === 'laser') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (weapon === 'plasma') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (weapon === 'missile') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  public playExplosion(heavy = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 120 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (heavy ? 0.36 : 0.22));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 520 : 720, now);

    gain.gain.setValueAtTime(heavy ? 0.11 : 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.38 : 0.24));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.4 : 0.25));
  }

  public playLevelComplete(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain || !this.delayNode) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  public dispose(): void {
    if (this.chordTimer !== null) clearInterval(this.chordTimer);
    if (this.chimeTimer !== null) clearInterval(this.chimeTimer);
    this.padOscs.forEach(({ osc }) => {
      try {
        osc.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.padOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}

export const ambientAudio = new CosmicAmbientEngine();
