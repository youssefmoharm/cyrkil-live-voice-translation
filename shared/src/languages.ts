import { z } from 'zod';

// BCP-47 locale codes, matching the locales Azure Speech uses.
export const LanguageSchema = z.enum(['ar-EG', 'en-US', 'fr-FR']);
export type Language = z.infer<typeof LanguageSchema>;

// Record<Language, ...> forces a label for every language in the schema.
export const LANGUAGE_LABELS: Record<Language, string> = {
  'ar-EG': 'Egyptian Arabic',
  'en-US': 'English',
  'fr-FR': 'French',
};

// Label of each language written in that language, for the lobby picker.
export const LANGUAGE_NATIVE_LABELS: Record<Language, string> = {
  'ar-EG': 'العربية المصرية',
  'en-US': 'English (US)',
  'fr-FR': 'Français',
};

// Used for Arabic grammatical gender, and to pick a matching TTS voice.
export const GenderSchema = z.enum(['male', 'female']);
export type Gender = z.infer<typeof GenderSchema>;

// French register used when translating into French. `vous` is the default
// because Egyptian "hadretak" maps to it.
export const FormalitySchema = z.enum(['tu', 'vous']);
export type Formality = z.infer<typeof FormalitySchema>;

/** The four directions the assignment requires (EN <-> FR is not required). */
export function isSupportedDirection(source: Language, target: Language): boolean {
  if (source === target) return false;
  return source === 'ar-EG' || target === 'ar-EG';
}
