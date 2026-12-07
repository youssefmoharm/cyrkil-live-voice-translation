import { z } from 'zod';

// BCP-47 locale codes, matching the locales Azure Speech uses.
// Arabic comes in four dialects: Egyptian (the default), Gulf (Saudi),
// Levantine (Jordanian) and Maghrebi (Moroccan). Each has its own Azure
// speech locale and voices.
export const LanguageSchema = z.enum(['ar-EG', 'ar-SA', 'ar-JO', 'ar-MA', 'en-US', 'fr-FR']);
export type Language = z.infer<typeof LanguageSchema>;

export const ARABIC_LANGUAGES = ['ar-EG', 'ar-SA', 'ar-JO', 'ar-MA'] as const;
export type ArabicLanguage = (typeof ARABIC_LANGUAGES)[number];

/** True for every Arabic dialect (right-to-left, Arabic script). */
export function isArabic(lang: Language): lang is ArabicLanguage {
  return lang.startsWith('ar-');
}

// Record<Language, ...> forces a label for every language in the schema.
export const LANGUAGE_LABELS: Record<Language, string> = {
  'ar-EG': 'Egyptian Arabic',
  'ar-SA': 'Gulf Arabic',
  'ar-JO': 'Levantine Arabic',
  'ar-MA': 'Moroccan Arabic',
  'en-US': 'English',
  'fr-FR': 'French',
};

// Label of each language written in that language, for the lobby picker.
export const LANGUAGE_NATIVE_LABELS: Record<Language, string> = {
  'ar-EG': 'العربية المصرية',
  'ar-SA': 'العربية الخليجية',
  'ar-JO': 'العربية الشامية',
  'ar-MA': 'الدارجة المغربية',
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

/**
 * Arabic (any dialect) <-> English or French: the four directions the
 * assignment requires, for each dialect. EN <-> FR and dialect <-> dialect
 * are not offered.
 */
export function isSupportedDirection(source: Language, target: Language): boolean {
  if (source === target) return false;
  return isArabic(source) !== isArabic(target);
}
