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

test('a phone number written in comma-separated groups is not held', () => {
  const out = review({
    original: 'رقمي صفر واحد صفر، اتنين تالتة أربعة خمسة، ستة سبعة تمانية تسعة',
    confidence: 0.9,
    result: result('My number is 010, 2345, 6789.'),
  });
  expect(out.warnings).toEqual([]);
});

test('a phone number with swapped digits in groups is still held', () => {
  const out = review({
    original: 'رقمي ٠١٠ ٢٣٤٥ ٦٧٨٩',
    confidence: 0.9,
    result: result('My number is 010, 2354, 6789.'),
  });
  expect(out.approved).toBe(false);
  expect(out.warnings[0]?.kind).toBe('number-mismatch');
});

test('a street name phrased differently in the name list is not held', () => {
  const out = review({
    original: 'اسمي محمد عبد الرحمن، ساكن في 12 شارع التحرير، الدقي',
    confidence: 0.9,
    result: result("Je m'appelle Mohamed Abdel Rahman, j'habite au 12, rue Tahrir, Dokki.", {
      names: [
        { source: 'محمد عبد الرحمن', target: 'Mohamed Abdel Rahman' },
        { source: 'شارع التحرير', target: 'rue du Tahrir' },
        { source: 'الدقي', target: 'Dokki' },
      ],
    }),
  });
  expect(out.warnings).toEqual([]);
});

test('a street name that was changed is still held', () => {
  const out = review({
    original: 'ساكن في 12 شارع التحرير',
    confidence: 0.9,
    result: result("J'habite au 12, rue de la Liberté.", {
      names: [{ source: 'شارع التحرير', target: 'rue Tahrir' }],
    }),
  });
  expect(out.approved).toBe(false);
  expect(out.warnings[0]?.kind).toBe('name-mismatch');
});
