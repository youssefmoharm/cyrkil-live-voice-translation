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

/** Said and shown at the start of an appointment-mode call. */
export const APPOINTMENT_WARNING: Record<Language, string> = {
  'ar-EG':
    'ده موعد طبي أو إداري. الترجمة أوتوماتيك وممكن تغلط: اتأكد من كل رقم وكل جرعة وكل تاريخ، ولو محتاج اطلب مترجم بشري.',
  'en-US':
    'This is a medical or administrative appointment. The translation is automatic and can make mistakes: check every number, dose and date, and ask for a human interpreter if you need one.',
  'fr-FR':
    'Ceci est un rendez-vous médical ou administratif. La traduction est automatique et peut se tromper : vérifiez chaque nombre, dose et date, et demandez un interprète humain si besoin.',
};

/** Quick replies for a customer-service agent, in the agent's own language. */
export const AGENT_QUICK_REPLIES: Record<Language, string[]> = {
  'fr-FR': [
    'Bonjour, comment puis-je vous aider ?',
    'Pouvez-vous me donner votre numéro de commande, s’il vous plaît ?',
    'Je vérifie, un instant s’il vous plaît.',
    'Merci pour votre patience.',
    'Je vous transfère à un collègue.',
    'Y a-t-il autre chose que je puisse faire pour vous ?',
  ],
  'en-US': [
    'Hello, how can I help you?',
    'Could you give me your order number, please?',
    'Let me check, one moment please.',
    'Thank you for your patience.',
    "I'm transferring you to a colleague.",
    'Is there anything else I can do for you?',
  ],
  'ar-EG': [
    'أهلا بحضرتك، أقدر أساعد حضرتك إزاي؟',
    'ممكن رقم الطلب لو سمحت؟',
    'ثواني هراجع لحضرتك.',
    'شكرا على صبر حضرتك.',
    'هحول حضرتك لزميلي.',
    'في أي حاجة تانية أقدر أساعد فيها؟',
  ],
};
