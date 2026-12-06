// Gentle Web Audio API ambient music-box synthesizer for wedding background music.
// Runs completely client-side with zero external audio asset dependencies.

const NOTES = [
  523.25, // C5
  659.25, // E5
  783.99, // G5
  987.77, // B5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  739.99, // F#5
  880.0,  // A5
  1174.66, // D6
  880.0,  // A5
  739.99, // F#5
  493.88, // B4
  587.33, // D5
  783.99, // G5
  987.77, // B5
  783.99, // G5
  587.33, // D5
  440.0,  // A4
  523.25, // C5
  659.25, // E5
  783.99, // G5
  659.25, // E5
  523.25, // C5
];

export class AmbientMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private playing = false;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.08;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playNote(freq: number) {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.45, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 1.5);
    subOsc.stop(now + 1.5);
  }

  async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (this.playing) return true;
    this.playing = true;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0.08, ctx.currentTime);
    }

    const tick = () => {
      if (!this.playing) return;
      this.playNote(NOTES[this.step % NOTES.length]);
      this.step += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, 620);
    return true;
  }

  stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
