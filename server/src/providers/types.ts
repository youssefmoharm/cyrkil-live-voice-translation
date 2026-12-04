import type { Formality, Gender, Language } from '@cyrkil/shared';

export interface TranslationRequest {
  text: string;
  source: Language;
  target: Language;
  speakerGender: Gender;
  listenerGender: Gender;
  /** French register to use when the target is French. */
  formality: Formality;
}

export interface TranslationResult {
  translation: string;
  /** Names and addresses as found in the source, and as written in the translation. */
  names: { source: string; target: string }[];
  /** Medical, legal or financial content. */
  sensitive: boolean;
}

export interface Translator {
  translate(req: TranslationRequest, signal?: AbortSignal): Promise<TranslationResult>;
}

export interface SpeechSynthesizer {
  /** Returns MP3 bytes, or null when synthesis is unavailable (mock mode). */
  synthesize(text: string, language: Language, gender: Gender): Promise<Buffer | null>;
}
