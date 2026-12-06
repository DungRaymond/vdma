// File-based background music with autoplay attempt and one-gesture fallback.

const SRC = '/biendao.mp3';

export class AmbientMusicPlayer {
  private el: HTMLAudioElement | null = null;
  private onChange: (playing: boolean) => void;
  private unlock: ((e: Event) => void) | null = null;

  constructor(onChange: (playing: boolean) => void = () => {}) {
    this.onChange = onChange;
  }

  private ensure(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.el) {
      const el = new Audio(SRC);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0.5;
      el.addEventListener('play', () => this.onChange(true));
      el.addEventListener('pause', () => this.onChange(false));
      this.el = el;
    }
    return this.el;
  }

  isPlaying(): boolean {
    return Boolean(this.el && !this.el.paused);
  }

  async start(): Promise<boolean> {
    const el = this.ensure();
    if (!el) return false;
    try {
      await el.play();
      this.removeUnlock();
      return true;
    } catch {
      this.armUnlock();
      return false;
    }
  }

  stop(): void {
    this.el?.pause();
    this.removeUnlock();
  }

  dispose(): void {
    this.removeUnlock();
    if (this.el) {
      this.el.pause();
      this.el.removeAttribute('src');
      this.el.load();
      this.el = null;
    }
  }

  private armUnlock() {
    if (this.unlock || typeof window === 'undefined') return;
    this.unlock = (e: Event) => {
      // Do not race with direct clicks on the music toggle button
      if (e.target instanceof Element && e.target.closest('#audio-control-wrapper')) {
        return;
      }
      this.removeUnlock();
      void this.start();
    };
    window.addEventListener('click', this.unlock);
    window.addEventListener('keydown', this.unlock);
  }

  private removeUnlock() {
    if (!this.unlock || typeof window === 'undefined') return;
    window.removeEventListener('click', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    this.unlock = null;
  }
}
