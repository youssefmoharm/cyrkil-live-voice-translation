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
