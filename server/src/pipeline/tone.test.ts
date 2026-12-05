import { expect, test } from 'vitest';
import { buildSsml } from '../providers/azure.ts';
import { detectTone, punctuateForTone } from './tone.ts';

test('detects questions, also without a question mark', () => {
  expect(detectTone('إنت فين دلوقتي', 'Where are you now', 'ar-EG')).toBe('question');
  expect(detectTone('Where are you now', 'إنت فين دلوقتي', 'en-US')).toBe('question');
  expect(detectTone('Est-ce que tu viens', 'هتيجي', 'fr-FR')).toBe('question');
  expect(detectTone('C’est bon.', 'تمام.', 'fr-FR')).toBe('neutral');
});

test('detects urgency and surprise in any of the three languages', () => {
  expect(detectTone('تعالى بسرعة', 'Come quickly', 'ar-EG')).toBe('urgent');
  expect(detectTone('I need it right now', 'محتاجه دلوقتي', 'en-US')).toBe('urgent');
  expect(detectTone('Viens tout de suite', 'تعالى حالا', 'fr-FR')).toBe('urgent');
  expect(detectTone('بجد؟ مش مصدق', 'Really? I can’t believe it', 'ar-EG')).toBe('surprise');
});

test('a plain statement stays neutral', () => {
  expect(detectTone('أنا في الطريق', "I'm on my way", 'ar-EG')).toBe('neutral');
  expect(detectTone('The meeting is at 3', 'الاجتماع الساعة 3', 'en-US')).toBe('neutral');
});

test('a question is spoken with a question mark in the target script', () => {
  expect(punctuateForTone('Where are you now', 'question', 'en-US')).toBe('Where are you now?');
  expect(punctuateForTone('إنت فين.', 'question', 'ar-EG')).toBe('إنت فين؟');
  expect(punctuateForTone('Ok.', 'neutral', 'en-US')).toBe('Ok.');
});

test('SSML gets prosody only for a non-neutral tone', () => {
  expect(buildSsml('Hi', 'en-US', 'male')).not.toContain('prosody');
  expect(buildSsml('Hi', 'en-US', 'male', 'neutral')).not.toContain('prosody');
  expect(buildSsml('Come <now>', 'en-US', 'male', 'urgent')).toContain(
    '<prosody pitch="+5%" rate="+15%" volume="+15%">Come &lt;now&gt;</prosody>',
  );
});
