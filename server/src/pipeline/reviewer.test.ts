import { expect, test } from 'vitest';
import { review } from './reviewer.ts';

const result = (
  translation: string,
  extra: Partial<{ names: { source: string; target: string }[]; sensitive: boolean }> = {},
) => ({
  translation,
  names: extra.names ?? [],
  sensitive: extra.sensitive ?? false,
});

test('approves a faithful translation', () => {
  const out = review({
    original: 'السعر ميتين وخمسين يورو',
    confidence: 0.9,
    result: result('The price is 250 euros.'),
  });
  expect(out).toEqual({ approved: true, warnings: [], sensitive: false });
});

test('holds a translation with a changed number', () => {
  const out = review({
    original: 'السعر ميتين وخمسين يورو',
    confidence: 0.9,
    result: result('The price is 215 euros.'),
  });
  expect(out.approved).toBe(false);
  expect(out.warnings[0]?.kind).toBe('number-mismatch');
});

test('holds a translation that dropped a reported name', () => {
  const out = review({
    original: 'اسمي محمد عبد الرحمن',
    confidence: 0.9,
    result: result('My name is Mohamed, servant of the merciful.', {
      names: [{ source: 'محمد عبد الرحمن', target: 'Mohamed Abdel Rahman' }],
    }),
  });
  expect(out.approved).toBe(false);
  expect(out.warnings[0]?.kind).toBe('name-mismatch');
});

test('ignores names the model invented', () => {
  const out = review({
    original: 'Hello there',
    confidence: 0.9,
    result: result('أهلا', { names: [{ source: 'Bob', target: 'بوب' }] }),
  });
  expect(out.approved).toBe(true);
});

test('flags medical content even when the model does not', () => {
  const out = review({
    original: 'أنا تعبان شوية ومحتاج دكتور',
    confidence: 0.9,
    result: result("I'm not feeling well and need a doctor."),
  });
  expect(out.sensitive).toBe(true);
  expect(out.approved).toBe(true);
});
