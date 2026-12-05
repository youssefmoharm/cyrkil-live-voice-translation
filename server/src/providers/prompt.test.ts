import { expect, test } from 'vitest';
import {
  buildSummaryPrompt,
  buildSummaryTranscript,
  buildSystemPrompt,
  buildUserMessage,
} from './prompt.ts';
import type { TranslationRequest } from './types.ts';

const base: TranslationRequest = {
  text: 'أناتعبان شويةومحتاج دكتور',
  source: 'ar-EG',
  target: 'en-US',
  speakerGender: 'male',
  listenerGender: 'female',
  formality: 'vous',
};

test('plain sentence has no extra sections', () => {
  expect(buildUserMessage(base)).toBe(
    `New sentence from the speaker, translate this:\n${base.text}`,
  );
});

test('adds conversation context and other recognition guesses', () => {
  const msg = buildUserMessage({
    ...base,
    alternatives: ['أنا تعبان شوية ومحتاج دكتور', base.text],
    context: [{ bySpeaker: false, original: 'How are you?', translation: 'عامل إيه؟' }],
  });
  expect(msg).toContain('Other person: How are you?');
  expect(msg).toContain('- أنا تعبان شوية ومحتاج دكتور');
  expect(msg.match(/أناتعبان/g)).toHaveLength(1); // the duplicate guess is dropped
});

test('system prompt explains run-together words and Egyptian تعبان', () => {
  const p = buildSystemPrompt(base);
  expect(p).toContain('run together');
  expect(p).toContain('unwell');
});

test('French target uses vous by default', () => {
  expect(buildSystemPrompt({ ...base, target: 'fr-FR' })).toContain('"vous"');
});

test('customer-service rules appear only in a customer-service call', () => {
  expect(buildSystemPrompt(base)).not.toContain('customer-service');
  expect(buildSystemPrompt({ ...base, serviceRole: 'agent' })).toContain('company agent');
  expect(buildSystemPrompt({ ...base, serviceRole: 'customer' })).toContain('never softened');
});

test('summary prompt asks for exact numbers in the reader language', () => {
  const p = buildSummaryPrompt('ar-EG');
  expect(p).toContain('Egyptian Arabic');
  expect(p).toContain('EXACTLY');
  expect(
    buildSummaryTranscript([
      { language: 'fr-FR', original: 'À jeudi', translation: 'نتقابل الخميس' },
    ]),
  ).toBe('French speaker: À jeudi  (translated: نتقابل الخميس)');
});
