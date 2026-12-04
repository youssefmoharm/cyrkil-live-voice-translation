import { describe, expect, test } from 'vitest';
import { ASSIGNMENT_SENTENCES as cases, type Name } from './assignment-sentences.ts';
import { review } from './reviewer.ts';

// The reviewer on every assignment test sentence. This checks the reviewer,
// not the translation model: run `npm run check:sentences` with keys for that.

const result = (translation: string, names: Name[] = []) => ({
  translation,
  names,
  sensitive: false,
});

describe.each(cases)('$sentence -> $mustKeep', (c) => {
  test('correct translation is approved and played', () => {
    const out = review({
      original: c.sentence,
      confidence: 0.9,
      result: result(c.good, c.goodNames),
    });
    expect(out.warnings).toEqual([]);
    expect(out.approved).toBe(true);
    expect(out.sensitive).toBe(c.sensitive ?? false);
  });

  if (c.bad) {
    const bad = c.bad;
    test('wrong number or name is held with a warning', () => {
      const out = review({
        original: c.sentence,
        confidence: 0.9,
        result: result(bad, c.badNames),
      });
      expect(out.approved).toBe(false);
    });
  }
});
