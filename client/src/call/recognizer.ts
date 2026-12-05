import type { Language } from '@cyrkil/shared';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';

export interface RecognizedUtterance {
  text: string;
  /** Other guesses for the same audio (n-best), best first. */
  alternatives: string[];
  confidence: number;
  /** Local wall-clock ms where speech started / ended, per the recogniser's VAD. */
  speechStartedAt: number;
  speechEndedAt: number;
  /** Local wall-clock ms when the final result arrived. */
  recognizedAt: number;
}

// Words the recogniser should expect, per language. Phrase lists raise the
// odds of these being heard correctly: mixed-in English/French words
// (code-switching), common Egyptian names and places, and call vocabulary.
const PHRASES: Record<Language, string[]> = {
  'ar-EG': [
    // English and French words Egyptians mix in
    'location',
    'WhatsApp',
    'meeting',
    'email',
    'Facebook',
    'Instagram',
    'Uber',
    'Careem',
    'online',
    'cancel',
    'okay',
    'weekend',
    'deadline',
    'link',
    'voice note',
    'sorry',
    'merci',
    'bonjour',
    'ça va',
    'delivery',
    'order',
    'booking',
    'available',
    'busy',
    'call',
    'message',
    'screenshot',
    'password',
    // Places and common names
    'القاهرة',
    'الجيزة',
    'إسكندرية',
    'الدقي',
    'المهندسين',
    'الزمالك',
    'مدينة نصر',
    'المعادي',
    'التجمع',
    'شارع التحرير',
    'وسط البلد',
    'محمد',
    'أحمد',
    'محمود',
    'مصطفى',
    'عبد الرحمن',
    'يوسف',
    'فاطمة',
    'مريم',
    // Everyday Egyptian words and numbers that are easy to mishear
    'يا باشا',
    'حضرتك',
    'معلش',
    'خلاص',
    'ميتين',
    'تلتمية',
    'خمستاشر',
    'حداشر',
    'اتناشر',
    'يورو',
    'جنيه',
    'دولار',
    'الواتس',
    'الضهر',
    'العصر',
    'بالليل',
    'بكرة',
    'النهارده',
    'الخميس',
    'الجمعة',
  ],
  'en-US': [
    'Cairo',
    'Giza',
    'Alexandria',
    'Dokki',
    'Tahrir Street',
    'touch base',
    'invoice',
    'WhatsApp',
    'bucks',
  ],
  'fr-FR': [
    'Le Caire',
    'Gizeh',
    'Alexandrie',
    'Dokki',
    'rendez-vous',
    'tutoyer',
    'vouvoyer',
    "quart d'heure",
    'WhatsApp',
  ],
};

export interface RecognizerHandlers {
  onUtterance: (u: RecognizedUtterance) => void;
  onPartial: (text: string) => void;
  onError: (message: string) => void;
}

const TICKS_PER_MS = 10_000;

async function fetchToken(): Promise<{ token: string; region: string; silenceMs?: number }> {
  const res = await fetch('/api/speech-token');
  if (!res.ok) throw new Error('Speech recognition is not available.');
  return res.json();
}

/**
 * Continuous speech recognition in the browser with the Azure Speech SDK.
 * Azure's VAD ends each utterance after a short pause; each final result is
 * one utterance to translate. The browser holds only a 10-minute token.
 */
export class Recognizer {
  private recognizer: sdk.SpeechRecognizer | null = null;
  private sessionStartedAt = 0;
  /**
   * Wall-clock time (ms) that matches audio offset 0, measured from this
   * utterance's interim results. See audioToWallClock().
   */
  private utteranceAnchor: number | null = null;
  private tokenTimer: number | null = null;
  private readonly stream: MediaStream;
  private readonly language: Language;
  private readonly handlers: RecognizerHandlers;

  constructor(stream: MediaStream, language: Language, handlers: RecognizerHandlers) {
    this.language = language;
    this.handlers = handlers;
    // The SDK may stop the tracks it is given, so it gets its own copy.
    this.stream = new MediaStream(stream.getAudioTracks().map((t) => t.clone()));
  }

  async start(): Promise<void> {
    const { token, region, silenceMs } = await fetchToken();
    const config = sdk.SpeechConfig.fromAuthorizationToken(token, region);
    config.speechRecognitionLanguage = this.language;
    config.outputFormat = sdk.OutputFormat.Detailed; // gives a confidence score
    // Pause that ends a sentence. Too short cuts sentences in half (worse
    // translations); too long adds delay. Server setting, default 500 ms.
    config.setProperty(
      sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs,
      String(silenceMs ?? 500),
    );
    config.setProfanity(sdk.ProfanityOption.Raw);

    const audio = sdk.AudioConfig.fromStreamInput(this.stream);
    const rec = new sdk.SpeechRecognizer(config, audio);
    this.recognizer = rec;

    const phrases = sdk.PhraseListGrammar.fromRecognizer(rec);
    PHRASES[this.language].forEach((p) => phrases.addPhrase(p));

    rec.sessionStarted = () => {
      this.sessionStartedAt = Date.now();
    };
    rec.recognizing = (_s, e) => {
      this.noteAudioPosition(e.result.offset + e.result.duration);
      this.handlers.onPartial(e.result.text);
    };
    rec.recognized = (_s, e) => {
      const r = e.result;
      if (r.reason !== sdk.ResultReason.RecognizedSpeech || !r.text.trim()) return;
      let confidence = 1;
      let alternatives: string[] = [];
      try {
        const detail = JSON.parse(r.json) as {
          NBest?: { Confidence?: number; Display?: string; Lexical?: string }[];
        };
        const best = detail.NBest ?? [];
        confidence = best[0]?.Confidence ?? 1;
        // Runner-up guesses, plus the raw word form of the best one (its
        // spacing is sometimes cleaner than the formatted display text).
        alternatives = [...best.slice(1, 3).map((n) => n.Display ?? ''), best[0]?.Lexical ?? '']
          .map((a) => a.trim())
          .filter((a, i, all) => a && a !== r.text.trim() && all.indexOf(a) === i);
      } catch {
        /* keep defaults */
      }
      const recognizedAt = Date.now();
      const start = this.audioToWallClock(r.offset);
      const end = Math.min(this.audioToWallClock(r.offset + r.duration), recognizedAt);
      this.utteranceAnchor = null; // the next sentence measures afresh
      this.handlers.onUtterance({
        text: r.text.trim(),
        alternatives,
        confidence,
        speechStartedAt: Math.min(start, end),
        speechEndedAt: end,
        recognizedAt,
      });
    };
    rec.canceled = (_s, e) => {
      if (e.reason === sdk.CancellationReason.Error) this.handlers.onError(e.errorDetails);
    };

    await new Promise<void>((resolve, reject) =>
      rec.startContinuousRecognitionAsync(resolve, reject),
    );

    // Tokens last 10 minutes: refresh before they expire.
    this.tokenTimer = window.setInterval(async () => {
      try {
        const fresh = await fetchToken();
        if (this.recognizer) this.recognizer.authorizationToken = fresh.token;
      } catch {
        /* retried on the next tick */
      }
    }, 8 * 60_000);
  }

  /**
   * Called on every interim result, with how far into the audio it reaches.
   * The SDK's audio clock drifts from the phone's real clock (its 128-sample
   * resampler rounds every block, about 1% on many phones), so offsets counted
   * from the session start fall further behind as a call goes on: in the first
   * two-phone test the measured recognition time grew from 0.7 s to 2.6 s in a
   * few minutes. Re-anchoring on each sentence's own interim results keeps the
   * error to that one sentence. The earliest-arriving interim result is the
   * best anchor (least network delay), so the smallest value is kept.
   */
  private noteAudioPosition(audioTicks: number): void {
    const anchor = Date.now() - audioTicks / TICKS_PER_MS;
    if (this.utteranceAnchor === null || anchor < this.utteranceAnchor)
      this.utteranceAnchor = anchor;
  }

  /** Audio offset (SDK ticks) to local wall-clock ms. */
  private audioToWallClock(audioTicks: number): number {
    const base = this.utteranceAnchor ?? this.sessionStartedAt;
    return base + audioTicks / TICKS_PER_MS;
  }

  stop(): void {
    if (this.tokenTimer) clearInterval(this.tokenTimer);
    const rec = this.recognizer;
    this.recognizer = null;
    rec?.stopContinuousRecognitionAsync(
      () => rec.close(),
      () => rec.close(),
    );
    this.stream.getTracks().forEach((t) => t.stop());
  }
}
