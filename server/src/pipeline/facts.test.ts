import { expect, test } from 'vitest';
import { keyFacts } from './facts.ts';

const r = (translation: string, names: { source: string; target: string }[] = []) => ({
  translation,
  names,
  sensitive: false,
});

test('pins prices, times and phone numbers that match the original', () => {
  const facts = keyFacts(
    'السعر ميتين وخمسين يورو، تعالى الساعة اتنين ونص، ورقمي 01012345678',
    r('The price is 250 euros, come at 2:30 PM, and my number is 010 1234 5678.'),
  );
  expect(facts.map((f) => f.translated)).toEqual(['250 euros', '2:30 PM', '010 1234 5678']);
});

test('does not pin a number the original does not have', () => {
  expect(keyFacts('السعر ميتين وخمسين يورو', r('The price is 215 euros.'))).toEqual([]);
});

test('pins names and addresses with their original form when the script changes', () => {
  const facts = keyFacts(
    'أنا ساكن في شارع التحرير، معاك محمد',
    r('I live on Tahrir Street, this is Mohamed', [
      { source: 'شارع التحرير', target: 'Tahrir Street' },
      { source: 'محمد', target: 'Mohamed' },
      { source: 'not said', target: 'Ghost' },
    ]),
  );
  expect(facts).toEqual([
    { kind: 'name', original: 'شارع التحرير', translated: 'Tahrir Street' },
    { kind: 'name', original: 'محمد', translated: 'Mohamed' },
  ]);
});

test('a sentence without facts pins nothing', () => {
  expect(keyFacts('أنا في الطريق', r("I'm on my way"))).toEqual([]);
});
