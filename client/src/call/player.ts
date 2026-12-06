/**
 * Plays translated speech one clip at a time (never overlapping), and keeps
 * the remote person's original voice out of its way:
 *  - while a translation plays, the original voice is fully silent, so the two
 *    never overlap;
 *  - between translations it stays quiet in the background (ORIGINAL_LOW), or
 *    off entirely if the listener chose that.
 *
 * Mobile browsers only play audio after a user gesture, so `unlock()` must be
 * called from a tap (the Join button); the same <audio> element is reused.
 */
export interface Clip {
  id: string;
  audioBase64: string | null;
  /** Streamed MP3 arriving in pieces; used instead of audioBase64. */
  stream?: AudioChunks;
  onStart?: () => void;
}

/** MP3 pieces of one translation, filled in as they arrive from the server. */
export class AudioChunks {
  readonly chunks: Uint8Array<ArrayBuffer>[] = [];
  done = false;
  private listener: (() => void) | null = null;

  push(base64: string, last: boolean): void {
    if (base64) {
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      this.chunks.push(bytes);
    }
    if (last) this.done = true;
    this.listener?.();
  }

  onChange(fn: (() => void) | null): void {
    this.listener = fn;
  }
}

type MediaSourceCtor = typeof MediaSource;

/** MediaSource (or Safari's ManagedMediaSource) when it can play MP3, else null. */
function mp3MediaSource(): MediaSourceCtor | null {
  const w = window as unknown as {
    ManagedMediaSource?: MediaSourceCtor;
    MediaSource?: MediaSourceCtor;
  };
  for (const Ctor of [w.MediaSource, w.ManagedMediaSource]) {
    try {
      if (Ctor && Ctor.isTypeSupported('audio/mpeg')) return Ctor;
    } catch {
      /* try the next one */
    }
  }
  return null;
}

// A clip that never ends (lost connection mid-stream) must not block the queue.
const CLIP_TIMEOUT_MS = 45_000;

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

/** How loud the other person's own (untranslated) voice is between translations. */
export type OriginalVoice = 'low' | 'off';

// Background level of the original voice where the browser lets us set it.
// Low enough that the translation is clearly the main voice.
const ORIGINAL_LOW = 0.2;

export class TranslationPlayer {
  private readonly audio = new Audio();
  private readonly queue: Clip[] = [];
  private current: Clip | null = null;
  private remote: HTMLMediaElement | null = null;
  private canSetVolume = true;
  private original: OriginalVoice = 'low';
  private currentStartedAt = 0;
  private objectUrl: string | null = null;
  private watchdog: number | null = null;
  private onPlaying: (() => void) | null = null;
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
    this.applyOriginal();
  }

  /** Re-applies the voice level, e.g. after a new remote track arrived. */
  syncRemote(): void {
    this.applyOriginal();
  }

  /** Low: quiet in the background, silent under translations. Off: always silent. */
  setOriginalVoice(level: OriginalVoice): void {
    this.original = level;
    this.applyOriginal();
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
    if (!clip.audioBase64 && !clip.stream) {
      // No audio (mock mode or TTS failure): captions only.
      clip.onStart?.();
      this.finish();
      return;
    }
    this.applyOriginal();
    this.watchdog = window.setTimeout(() => this.skipCurrent(), CLIP_TIMEOUT_MS);
    this.onPlaying = () => clip.onStart?.();
    this.audio.addEventListener('playing', this.onPlaying, { once: true });
    if (clip.stream) {
      this.playStream(clip.stream);
      return;
    }
    this.audio.src = `data:audio/mpeg;base64,${clip.audioBase64}`;
    this.audio.play().catch(() => this.finish());
  }

  /**
   * Streamed clip: with MediaSource, playback starts on the first chunk and
   * later chunks are appended as they arrive. Without it (older phones), the
   * whole MP3 is collected first and played as before.
   */
  private playStream(stream: AudioChunks): void {
    const Source = mp3MediaSource();
    if (!Source) {
      const playWhole = () => {
        if (!stream.done) return;
        stream.onChange(null);
        if (stream.chunks.length === 0) return this.finish();
        this.setObjectUrl(URL.createObjectURL(new Blob(stream.chunks, { type: 'audio/mpeg' })));
        this.audio.play().catch(() => this.finish());
      };
      stream.onChange(playWhole);
      playWhole();
      return;
    }

    const ms = new Source();
    // Safari's ManagedMediaSource only plays when remote playback is off.
    (this.audio as HTMLAudioElement & { disableRemotePlayback: boolean }).disableRemotePlayback =
      true;
    this.setObjectUrl(URL.createObjectURL(ms));
    ms.addEventListener(
      'sourceopen',
      () => {
        let buffer: SourceBuffer;
        try {
          buffer = ms.addSourceBuffer('audio/mpeg');
        } catch {
          return this.finish();
        }
        let next = 0;
        const feed = () => {
          if (ms.readyState !== 'open' || buffer.updating) return;
          try {
            if (next < stream.chunks.length) buffer.appendBuffer(stream.chunks[next++]!);
            else if (stream.done) {
              stream.onChange(null);
              if (next === 0)
                this.finish(); // nothing to play
              else ms.endOfStream(); // lets 'ended' fire after the last chunk
            }
          } catch {
            this.finish();
          }
        };
        buffer.addEventListener('updateend', feed);
        stream.onChange(feed);
        feed();
      },
      { once: true },
    );
    this.audio.play().catch(() => this.finish());
  }

  private setObjectUrl(url: string | null): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = url;
    if (url) this.audio.src = url;
  }

  private skipCurrent(): void {
    this.audio.pause();
    this.finish();
  }

  private finish(): void {
    if (!this.current) return;
    this.current.stream?.onChange(null);
    // A clip that never started must not report the next clip's start as its own.
    if (this.onPlaying) this.audio.removeEventListener('playing', this.onPlaying);
    this.onPlaying = null;
    this.current = null;
    if (this.watchdog !== null) clearTimeout(this.watchdog);
    this.watchdog = null;
    this.setObjectUrl(null);
    const now = Date.now();
    this.windows = [
      ...this.windows.filter((w) => w.end > now - 30_000),
      { start: this.currentStartedAt, end: now },
    ];
    if (this.queue.length > 0) {
      this.playNext();
    } else {
      this.applyOriginal();
      this.onChange(false);
    }
  }

  /**
   * Sets the remote voice for the current state. Silence is done twice over:
   * the element is muted AND the received audio track is disabled (which
   * renders silence). Element volume alone is ignored by iOS Safari and, for
   * WebRTC streams, by some Android browsers, which let the original voice
   * through at full level under the translation.
   */
  private applyOriginal(): void {
    const el = this.remote;
    if (!el) return;
    const silent = this.current !== null || this.original === 'off';
    const stream = el.srcObject instanceof MediaStream ? el.srcObject : null;
    stream?.getAudioTracks().forEach((t) => (t.enabled = !silent));
    el.muted = silent;
    if (this.canSetVolume) el.volume = silent ? 0 : ORIGINAL_LOW;
  }
}
