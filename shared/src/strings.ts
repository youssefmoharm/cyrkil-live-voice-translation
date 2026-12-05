import type { Language } from './languages.ts';

// Short fixed texts, written once per language. Arabic is Egyptian, not MSA.

export const PLEASE_REPEAT: Record<Language, string> = {
  'ar-EG': 'معلش، ممكن تعيد تاني؟ ما سمعتش كويس.',
  'en-US': "Sorry, I didn't catch that. Could you please repeat?",
  'fr-FR': "Désolé, je n'ai pas bien compris. Pouvez-vous répéter ?",
};

export const AI_DISCLOSURE: Record<Language, string> = {
  'ar-EG': 'المكالمة دي بيترجمها ذكاء اصطناعي. لو مش موافق، تقدر ترفض وتقفل المكالمة.',
  'en-US': 'This call is translated by AI. If you do not agree, you can refuse and leave the call.',
  'fr-FR':
    "Cet appel est traduit par une intelligence artificielle. Si vous n'êtes pas d'accord, vous pouvez refuser et quitter l'appel.",
};

export const AUTOMATIC_TRANSLATION_NOTE: Record<Language, string> = {
  'ar-EG': 'تنبيه: الترجمة دي أوتوماتيك ومش بديل عن مترجم متخصص.',
  'en-US':
    'Note: this is an automatic translation and does not replace a professional interpreter.',
  'fr-FR':
    'Remarque : cette traduction est automatique et ne remplace pas un interprète professionnel.',
};

export const NOT_FOR_EMERGENCIES =
  'CYRKIL is a test prototype. Do not use it for emergency calls. It does not replace a professional interpreter for medical, legal, financial or administrative matters.';

/** Spoken before a held translation in audio-only mode (the listener cannot see the warning). */
export const HELD_SPOKEN_WARNING: Record<Language, string> = {
  'ar-EG': 'خلي بالك، الترجمة الجاية ممكن يكون فيها غلط في رقم أو اسم.',
  'en-US': 'Careful: the next translation may have a wrong number or name.',
  'fr-FR': 'Attention : la traduction suivante peut contenir un nombre ou un nom erroné.',
};
