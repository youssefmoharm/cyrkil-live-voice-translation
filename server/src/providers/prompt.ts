import { LANGUAGE_LABELS, type Language } from '@cyrkil/shared';
import type { TranslationRequest } from './types.ts';

const TARGET_STYLE: Record<Language, string> = {
  'ar-EG':
    'Write natural spoken Egyptian Arabic (عامية مصرية) in Arabic script, the way Cairenes talk on the phone. Never use formal Modern Standard Arabic (فصحى). Keep common English loanwords Egyptians use (e.g. "location", "WhatsApp", "meeting") in Latin script.',
  'en-US': 'Write natural, conversational American English.',
  'fr-FR': 'Write natural, conversational French as spoken in France.',
};

/**
 * System instruction for one utterance. Kept deterministic (no per-call
 * randomness) so the same input gives comparable results in the test table.
 */
export function buildSystemPrompt(req: TranslationRequest): string {
  const src = LANGUAGE_LABELS[req.source];
  const tgt = LANGUAGE_LABELS[req.target];
  const rules = [
    `You are the live interpreter in a phone call. Translate what the speaker just said from ${src} into ${tgt}. Output only the translation, in the JSON format requested.`,
    TARGET_STYLE[req.target],
    'The input is a speech-recognition transcript: it may lack punctuation or contain small recognition errors. Translate the intended meaning.',
    'Translate idioms, sayings and greetings by meaning, never word for word. Examples: "هموت من الضحك" = "I\'m dying of laughter / that\'s hilarious" (nothing about death); "على عيني وراسي" = "gladly / with pleasure"; "خليها عليا" = "it\'s on me / I\'ll pay"; "يا باشا" is a friendly form of address, not a title; "let\'s touch base" = "نبقى نتكلم / on se recontacte".',
    'Egyptian speech often mixes in English or French words (code-switching). Understand them in context and translate the whole sentence naturally.',
    'Numbers, prices, currencies, phone numbers, dates and times must be carried over EXACTLY. Write every number with Western digits (0-9), e.g. "ميتين وخمسين" -> "250", "اتنين ونص الضهر" -> "2:30 PM", "14 h 30" -> "2:30". Phone numbers: every digit, in the same order. Never round or change a value.',
    'Personal names, company names, street names and addresses stay as they are: transliterate them, never translate their meaning (e.g. "شارع التحرير" -> "Tahrir Street", "محمد عبد الرحمن" -> "Mohamed Abdel Rahman"). List each one in names, with "source" copied exactly from the input and "target" copied exactly from your translation.',
    `The speaker is ${req.speakerGender}; the listener is ${req.listenerGender}. When translating into Arabic, use the correct grammatical gender for the person being addressed (the listener) and for the speaker referring to themself.`,
  ];
  if (req.target === 'fr-FR') {
    rules.push(
      req.formality === 'vous'
        ? 'Address the listener with "vous". Egyptian "حضرتك" always maps to "vous".'
        : 'Address the listener with "tu", unless the speaker explicitly uses "حضرتك", which maps to "vous".',
    );
  }
  if (req.source === 'fr-FR') {
    rules.push(
      'French "vous" addressed to one person is polite: render it with "حضرتك" in Egyptian Arabic. A question like "On peut se tutoyer ?" is a request to speak less formally, translate that meaning.',
    );
  }
  rules.push(
    'Set sensitive=true if the sentence is about health/medical issues, legal matters, or money/financial commitments beyond a casual price mention; otherwise false.',
    'If the input is just a filler or noise ("uh", "mm"), return it unchanged.',
  );
  return rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
}

export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    translation: { type: 'STRING' },
    names: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { source: { type: 'STRING' }, target: { type: 'STRING' } },
        required: ['source', 'target'],
      },
    },
    sensitive: { type: 'BOOLEAN' },
  },
  required: ['translation', 'names', 'sensitive'],
  propertyOrdering: ['translation', 'names', 'sensitive'],
} as const;
