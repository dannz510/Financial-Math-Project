// Procedural Web Audio API sound effects (0 KB external assets)

class CitadelSoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      // Ignore autoplay or suspended audio context errors silently
    }
  }

  public click(): void {
    this.playTone(280, 0.065, 'triangle', 0.045, 0, 440);
  }

  public move(): void {
    this.playTone(170, 0.22, 'sine', 0.032, 0, 235);
    this.playTone(225, 0.18, 'sine', 0.022, 0.11, 290);
  }

  public correct(): void {
    this.playTone(523.25, 0.18, 'triangle', 0.075, 0.0);  // C5
    this.playTone(659.25, 0.18, 'triangle', 0.075, 0.09); // E5
    this.playTone(783.99, 0.34, 'triangle', 0.085, 0.18); // G5
  }

  public wrong(): void {
    this.playTone(195, 0.14, 'sawtooth', 0.032, 0.0, 175);
    this.playTone(158, 0.2, 'sawtooth', 0.032, 0.12, 138);
  }

  public victory(): void {
    this.playTone(523.25, 0.2, 'triangle', 0.075, 0.0);   // C5
    this.playTone(659.25, 0.2, 'triangle', 0.075, 0.1);   // E5
    this.playTone(783.99, 0.22, 'triangle', 0.08, 0.2);   // G5
    this.playTone(1046.5, 0.48, 'triangle', 0.09, 0.32);  // C6
    this.playTone(659.25, 0.45, 'sine', 0.04, 0.32);      // Harmonic E5
    this.playTone(783.99, 0.45, 'sine', 0.04, 0.32);      // Harmonic G5
  }
}

export const sfx = new CitadelSoundFX();
