// File-based background music with autoplay attempt and one-gesture fallback.
// shortcut: browsers block audible autoplay until a user gesture; the unlock listener covers that, upgrade to a visible prompt if a softer entry is needed.

const SRC = '/bgm-96k.mp3';

export class AmbientMusicPlayer {
  private el: HTMLAudioElement | null = null;
  private onChange: (playing: boolean) => void;
  private unlock: (() => void) | null = null;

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
    if (this.unlock) return;
    this.unlock = () => void this.start();
    window.addEventListener('pointerdown', this.unlock, { once: true });
    window.addEventListener('keydown', this.unlock, { once: true });
  }

  private removeUnlock() {
    if (!this.unlock) return;
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    this.unlock = null;
  }
}
