import { describe, expect, test } from 'vitest';
import { extractNumbers, missingNumbers } from './numbers.ts';

describe('extractNumbers', () => {
  test.each([
    ['السعر ميتين وخمسين يورو، مش ميتين وخمستاشر', ['250', '215']],
    ['رقمي صفر واحد صفر، اتنين تالتة أربعة خمسة، ستة سبعة تمانية تسعة', ['01023456789']],
    ['ساكن في 12 شارع التحرير', ['12']],
    ['ساكن في ١٢ شارع التحرير', ['12']],
    ['My number is 010 2345 6789', ['01023456789']],
    ['Mon numéro est 010\u00a02345\u202f6789', ['01023456789']],
    ['Le rendez-vous est le 3 janvier à 14 h 30.', ['3', '14', '30']],
    ['at 2:30 PM', ['2', '30']],
    ['تلات تلاف', ['3']],
    ['خمسة آلاف', ['5000']],
    ['الف وخمسمية', ['1500']],
    ['إزيك يا باشا، عامل إيه؟', []],
    ['two hundred and fifty euros', ['250']],
    ["It's twenty bucks", ['20']],
    ['quatre-vingt-dix euros', ['90']],
    ['vingt et un', ['21']],
    ['moi et une amie', []],
    ['واحد صاحبي قالي', []],
    ['الساعة واحدة', ['1']],
    ['واحد وعشرين', ['21']],
    ['one more time, une fois', []],
    ['الساعة اتنين ونص', ['2', '30']],
    ['دي بعشرين دولار', ['20']],
  ])('%s', (text, expected) => {
    expect(extractNumbers(text)).toEqual(expected);
  });
});

describe('missingNumbers', () => {
  test('250 vs 215 is caught', () => {
    expect(missingNumbers('السعر ميتين وخمسين يورو', 'The price is 215 euros')).toEqual(['250']);
  });
  test('correct price passes', () => {
    expect(missingNumbers('السعر ميتين وخمسين يورو', 'The price is €250')).toEqual([]);
  });
  test('24-hour and 12-hour clock are equivalent', () => {
    expect(
      missingNumbers(
        'Le rendez-vous est le 3 janvier à 14 h 30.',
        'الميعاد يوم 3 يناير الساعة 2:30 الضهر',
      ),
    ).toEqual([]);
  });
  test('phone number digits in order', () => {
    expect(missingNumbers('رقمي صفر واحد صفر اتنين تلاتة', 'My number is 010 23')).toEqual([]);
    expect(missingNumbers('رقمي صفر واحد صفر اتنين تلاتة', 'My number is 010 32')).toEqual([
      '01023',
    ]);
  });
});
