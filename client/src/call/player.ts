/**
 * Plays translated speech one clip at a time (never overlapping), and lowers
 * the remote person's original voice while a clip plays ("ducking").
 *
 * Mobile browsers only play audio after a user gesture, so `unlock()` must be
 * called from a tap (the Join button); the same <audio> element is reused.
 */
export interface Clip {
  id: string;
  audioBase64: string | null;
  onStart?: () => void;
}

// 0.1 s of silence as a WAV data URI, played on the Join tap to unlock audio.
function silentWav(): string {
  const samples = 800; // 8 kHz, 8-bit mono
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const ascii = (o: number, s: string) =>
    [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  ascii(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  ascii(36, 'data');
  view.setUint32(40, samples, true);
  bytes.fill(128, 44); // 8-bit silence is the midpoint
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
}

export class TranslationPlayer {
  private readonly audio = new Audio();
  private readonly queue: Clip[] = [];
  private current: Clip | null = null;
  private remote: HTMLMediaElement | null = null;
  private canSetVolume = true;
  private currentStartedAt = 0;
  // Recent playback windows on this phone, used to drop speech that the mic
  // picked up from our own speaker (echo) instead of translating it again.
  private windows: { start: number; end: number }[] = [];

  private readonly onChange: (playing: boolean) => void;

  constructor(onChange: (playing: boolean) => void) {
    this.onChange = onChange;
    this.audio.preload = 'auto';
    this.audio.addEventListener('ended', () => this.finish());
    this.audio.addEventListener('error', () => this.finish());
  }

  /** Call from a user gesture. */
  unlock(): void {
    this.audio.src = silentWav();
    void this.audio.play().catch(() => undefined);
  }

  setRemoteElement(el: HTMLMediaElement | null): void {
    this.remote = el;
    if (el) {
      // iOS Safari ignores `volume` on media elements; fall back to muting.
      const before = el.volume;
      el.volume = 0.5;
      this.canSetVolume = el.volume === 0.5;
      el.volume = before;
    }
  }

  get isPlaying(): boolean {
    return this.current !== null;
  }

  /**
   * True if [start, end] (local ms) overlaps a clip that was playing here,
   * including a short tail for room echo.
   */
  overlapsPlayback(start: number, end: number): boolean {
    const TAIL = 400;
    if (this.current && end >= this.currentStartedAt) return true;
    return this.windows.some((w) => start <= w.end + TAIL && end >= w.start);
  }

  enqueue(clip: Clip): void {
    this.queue.push(clip);
    if (!this.current) this.playNext();
  }

  /** Stops the current clip and drops the queue (the "Skip" button). */
  skip(): void {
    this.queue.length = 0;
    this.audio.pause();
    this.finish();
  }

  private playNext(): void {
    const clip = this.queue.shift();
    if (!clip) return;
    this.current = clip;
    this.currentStartedAt = Date.now();
    this.onChange(true);
    if (!clip.audioBase64) {
      // No audio (mock mode or TTS failure): captions only.
      clip.onStart?.();
      this.finish();
      return;
    }
    this.duck(true);
    this.audio.src = `data:audio/mpeg;base64,${clip.audioBase64}`;
    this.audio.addEventListener('playing', () => clip.onStart?.(), { once: true });
    this.audio.play().catch(() => this.finish());
  }

  private finish(): void {
    if (!this.current) return;
    this.current = null;
    const now = Date.now();
    this.windows = [
      ...this.windows.filter((w) => w.end > now - 30_000),
      { start: this.currentStartedAt, end: now },
    ];
    if (this.queue.length > 0) {
      this.playNext();
    } else {
      this.duck(false);
      this.onChange(false);
    }
  }

  private duck(on: boolean): void {
    const el = this.remote;
    if (!el) return;
    if (this.canSetVolume) el.volume = on ? 0.15 : 1;
    else el.muted = on;
  }
}
