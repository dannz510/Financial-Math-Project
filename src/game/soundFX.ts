// Procedural Web Audio API sound effects (0 KB external assets)

class CitadelSoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.playTone(520, 0.06, 'triangle', 0.045, 0);
    }
    return this.muted;
  }

  private playTone(
    freq: number,
    duration = 0.12,
    type: OscillatorType = 'sine',
    volume = 0.07,
    delay = 0,
    endFreq?: number,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
      }

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    } catch {
      // Ignore audio context autoplay restrictions silently
    }
  }

  public click(): void {
    this.playTone(300, 0.06, 'triangle', 0.045, 0, 480);
  }

  public move(): void {
    // Sci-fi turbine ramp inside glass roller-coaster tube
    this.playTone(140, 0.55, 'sawtooth', 0.025, 0, 420);
    this.playTone(210, 0.48, 'sine', 0.035, 0.04, 520);
    this.playTone(520, 0.4, 'sine', 0.018, 0.52, 180);
  }

  public correct(): void {
    this.playTone(523.25, 0.18, 'triangle', 0.075, 0.0);  // C5
    this.playTone(659.25, 0.18, 'triangle', 0.075, 0.09); // E5
    this.playTone(783.99, 0.34, 'triangle', 0.085, 0.18); // G5
  }

  public wrong(): void {
    // Warning alarm double-beep for 1st strike (1/2)
    this.playTone(310, 0.13, 'sawtooth', 0.04, 0.0, 220);
    this.playTone(240, 0.18, 'sawtooth', 0.042, 0.16, 150);
  }

  public explosion(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Sub-bass boom dropping from 140Hz -> 24Hz
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(140, now);
      subOsc.frequency.exponentialRampToValueAtTime(24, now + 0.85);
      subGain.gain.setValueAtTime(0.28, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.95);

      // Filtered noise burst for fire/debris crackle
      const bufferSize = Math.floor(ctx.sampleRate * 1.15);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.35);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 1.05);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.22, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 1.18);
    } catch {
      // Ignore audio errors silently
    }
  }

  public victory(): void {
    this.playTone(523.25, 0.2, 'triangle', 0.075, 0.0);   // C5
    this.playTone(659.25, 0.2, 'triangle', 0.075, 0.1);   // E5
    this.playTone(783.99, 0.22, 'triangle', 0.08, 0.2);   // G5
    this.playTone(1046.5, 0.5, 'triangle', 0.095, 0.32);  // C6
    this.playTone(659.25, 0.45, 'sine', 0.04, 0.32);      // E5
    this.playTone(783.99, 0.45, 'sine', 0.04, 0.32);      // G5
  }
}

export const sfx = new CitadelSoundFX();
