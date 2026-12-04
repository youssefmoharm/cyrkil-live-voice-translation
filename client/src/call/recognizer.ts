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
    // translations); too long adds delay. Server setting, default 700 ms.
    config.setProperty(
      sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs,
      String(silenceMs ?? 700),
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
    rec.recognizing = (_s, e) => this.handlers.onPartial(e.result.text);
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
      const start = this.sessionStartedAt + r.offset / TICKS_PER_MS;
      this.handlers.onUtterance({
        text: r.text.trim(),
        alternatives,
        confidence,
        speechStartedAt: start,
        speechEndedAt: start + r.duration / TICKS_PER_MS,
        recognizedAt: Date.now(),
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
