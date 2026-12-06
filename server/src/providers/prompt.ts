import { LANGUAGE_LABELS, type Language } from '@cyrkil/shared';
import type { TranslationRequest } from './types.ts';

const TARGET_STYLE: Record<Language, string> = {
  'ar-EG':
    'Write natural spoken Egyptian Arabic (عامية مصرية) in Arabic script, the way Cairenes talk on the phone. Never use formal Modern Standard Arabic (فصحى). Your words are read aloud by an Egyptian voice, so write them exactly as an Egyptian would say them: English loanwords Egyptians use go in Arabic script as they pronounce them (e.g. "لوكيشن", "واتساب", "ميتينج", "أوكي"), short spoken sentences, and a comma where a speaker would pause.',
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
    'The input is a speech-recognition transcript: words may be run together or split wrongly (e.g. "أناتعبان شويةومحتاج" = "أنا تعبان شوية ومحتاج"), and it may lack punctuation, be cut mid-sentence, or contain recognition errors (wrong but similar-sounding words). Use the conversation so far to work out what was meant, and translate that meaning. Do not add content that was not said.',
    'You may be given the conversation so far. Use it only to resolve meaning, pronouns, gender and tone; translate only the new sentence.',
    'Translate idioms, sayings and greetings by meaning, never word for word. Examples: "أنا تعبان شوية" = "I\'m not feeling well" (Egyptian تعبان usually means unwell, not only tired); "هموت من الضحك" = "I\'m dying of laughter / that\'s hilarious" (nothing about death); "على عيني وراسي" = "gladly / with pleasure"; "خليها عليا" = "it\'s on me / I\'ll pay"; "يا باشا" is a friendly form of address, not a title; "let\'s touch base" = "نبقى نتكلم / on se recontacte".',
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
  if (req.target === 'ar-EG') {
    rules.push(
      'Egyptian Arabic style examples (English -> Egyptian): "What do you mean?" -> "قصدك إيه؟"; "I\'m on my way" -> "أنا في الطريق / جاي حالًا"; "No problem at all" -> "ولا يهمك"; "Can you hear me?" -> "سامعني؟"; "I need it by Monday" -> "محتاجه قبل يوم الاتنين"; "I\'ll text you" -> "هبعتلك رسالة". Use Egyptian words (عايز، دلوقتي، إزاي، فين، كده، مش، هـ for future), not MSA (أريد، الآن، كيف، أين، هكذا، ليس، سوف).',
      'Sound like a person talking, not a translated text: rebuild the sentence the way an Egyptian would say it instead of following the English word order. Never start a question with "هل" (say "إنت جاي؟" not "هل أنت قادم؟"); use "ده/دي/دول" not "هذا/هذه/هؤلاء", "اللي" not "الذي/التي", "عشان" not "لأن/لكي", "لسه" not "لم ... بعد", "ممكن" for "can you / could you"; drop pronouns Egyptians leave out; never use the formal passive or "قم بـ". More examples: "Did you get my message?" -> "وصلتك رسالتي؟"; "I haven\'t eaten yet" -> "لسه ما كلتش"; "Could you send me the location?" -> "ممكن تبعتلي اللوكيشن؟"; "That sounds great" -> "حلو أوي"; "Don\'t worry about it" -> "ما تقلقش خالص"; "I\'m running a bit late" -> "أنا متأخر شوية"; "Thank you so much" -> "متشكر جدًا / ميرسي أوي". Add nothing that was not said: no extra greetings, fillers or "يا باشا".',
    );
  }
  if (req.serviceRole) {
    rules.push(
      req.serviceRole === 'agent'
        ? 'This is a customer-service call. The speaker is the company agent talking to a customer: keep it polite and professional ("vous" in French, "حضرتك" in Egyptian Arabic), and keep order numbers, references and product names exactly.'
        : 'This is a customer-service call. The speaker is the customer talking to the company agent: keep their meaning and tone (including complaints) faithfully, polite but never softened, and keep order numbers, references and product names exactly.',
    );
  }
  if (req.glossary?.length) {
    const lines = req.glossary.map((g) =>
      g.translation
        ? `"${g.term}" -> always "${g.translation}"`
        : `"${g.term}" -> keep as is (transliterate only if the script changes)`,
    );
    rules.push(
      `Personal glossary of the people in this call (names and recurring terms). Use exactly these renderings, never translate their meaning, and list each one in names:\n${lines.join('\n')}`,
    );
  }
  rules.push(
    'Set sensitive=true if the sentence is about health/medical issues, legal matters, or money/financial commitments beyond a casual price mention; otherwise false.',
    'If the input is just a filler or noise ("uh", "mm"), return it unchanged.',
  );
  return rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
}

/** The new sentence, preceded by the recent conversation when there is any. */
export function buildUserMessage(req: TranslationRequest): string {
  const parts: string[] = [];
  if (req.context?.length) {
    const lines = req.context.map(
      (t) =>
        `${t.bySpeaker ? 'Speaker' : 'Other person'}: ${t.original}  (translated: ${t.translation})`,
    );
    parts.push(`Conversation so far, for context only (do not translate):\n${lines.join('\n')}`);
  }
  parts.push(`New sentence from the speaker, translate this:\n${req.text}`);
  const others = (req.alternatives ?? []).filter((a) => a.trim() && a.trim() !== req.text.trim());
  if (others.length) {
    parts.push(
      `Other speech-recognition guesses for the same audio (use them only if the main transcript looks misheard):\n${others.map((a) => `- ${a}`).join('\n')}`,
    );
  }
  return parts.join('\n\n');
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

/** Instructions for the consented post-call summary. */
export function buildSummaryPrompt(language: Language): string {
  return [
    `Summarize this translated phone call for one of the two people, in ${LANGUAGE_LABELS[language]}.`,
    TARGET_STYLE[language],
    'Write 3 to 7 short bullet points ("- "): what was discussed, what was decided, and who does what next.',
    'Copy every number, price, time, date, phone number, name and address EXACTLY as said. Never round or guess.',
    'Only use what is in the transcript. If something was unclear, say so instead of guessing.',
    'Refer to each person by their language (e.g. "the French speaker"). Output only the bullet points.',
  ].join('\n');
}

export function buildSummaryTranscript(
  lines: { language: Language; original: string; translation: string }[],
): string {
  return lines
    .map(
      (l) =>
        `${LANGUAGE_LABELS[l.language]} speaker: ${l.original}  (translated: ${l.translation})`,
    )
    .join('\n');
}
