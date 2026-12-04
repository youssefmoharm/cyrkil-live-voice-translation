import type { Language } from '@cyrkil/shared';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';

export interface RecognizedUtterance {
  text: string;
  confidence: number;
  /** Local wall-clock ms where speech started / ended, per the recogniser's VAD. */
  speechStartedAt: number;
  speechEndedAt: number;
  /** Local wall-clock ms when the final result arrived. */
  recognizedAt: number;
}

// English words commonly mixed into Egyptian Arabic, to help the recogniser
// with code-switching ("hab'atlak el-location 'ala el-WhatsApp").
const CODE_SWITCH_PHRASES = [
  'location',
  'WhatsApp',
  'meeting',
  'email',
  'Facebook',
  'Instagram',
  'Uber',
  'online',
  'cancel',
  'okay',
  'weekend',
  'deadline',
  'link',
  'call',
  'message',
  'voice note',
  'sorry',
  'merci',
  'bonjour',
  'ça va',
];

export interface RecognizerHandlers {
  onUtterance: (u: RecognizedUtterance) => void;
  onPartial: (text: string) => void;
  onError: (message: string) => void;
}

const TICKS_PER_MS = 10_000;

async function fetchToken(): Promise<{ token: string; region: string }> {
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
    const { token, region } = await fetchToken();
    const config = sdk.SpeechConfig.fromAuthorizationToken(token, region);
    config.speechRecognitionLanguage = this.language;
    config.outputFormat = sdk.OutputFormat.Detailed; // gives a confidence score
    // A shorter pause ends the utterance sooner: lower latency, more fragments.
    config.setProperty(sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs, '500');
    config.setProfanity(sdk.ProfanityOption.Raw);

    const audio = sdk.AudioConfig.fromStreamInput(this.stream);
    const rec = new sdk.SpeechRecognizer(config, audio);
    this.recognizer = rec;

    if (this.language === 'ar-EG') {
      const phrases = sdk.PhraseListGrammar.fromRecognizer(rec);
      CODE_SWITCH_PHRASES.forEach((p) => phrases.addPhrase(p));
    }

    rec.sessionStarted = () => {
      this.sessionStartedAt = Date.now();
    };
    rec.recognizing = (_s, e) => this.handlers.onPartial(e.result.text);
    rec.recognized = (_s, e) => {
      const r = e.result;
      if (r.reason !== sdk.ResultReason.RecognizedSpeech || !r.text.trim()) return;
      let confidence = 1;
      try {
        const detail = JSON.parse(r.json) as { NBest?: { Confidence?: number }[] };
        confidence = detail.NBest?.[0]?.Confidence ?? 1;
      } catch {
        /* keep default */
      }
      const start = this.sessionStartedAt + r.offset / TICKS_PER_MS;
      this.handlers.onUtterance({
        text: r.text.trim(),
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
