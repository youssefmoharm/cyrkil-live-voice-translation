import { expect, test } from 'vitest';
import { extractNumbers } from './numbers.ts';
import { egyptianNumber, toSpokenEgyptian } from './spoken-arabic.ts';

test('numbers are said the Egyptian way', () => {
  expect(egyptianNumber(250)).toBe('ميتين وخمسين');
  expect(egyptianNumber(25)).toBe('خمسة وعشرين');
  expect(egyptianNumber(1500)).toBe('ألف وخمسمية');
  expect(egyptianNumber(3000)).toBe('تلات آلاف');
  expect(egyptianNumber(15000)).toBe('خمستاشر ألف');
  expect(egyptianNumber(2026)).toBe('ألفين وستة وعشرين');
  expect(egyptianNumber(250_000)).toBe('ميتين وخمسين ألف');
});

test('every spoken number reads back to the same value', () => {
  // The project's own number reader (used by the reviewer) must agree. A lone
  // "واحد" is skipped there on purpose (it is usually "someone"), so 1 is not listed.
  for (const n of [
    0, 7, 10, 12, 19, 20, 21, 45, 99, 100, 101, 250, 999, 1000, 1500, 2000, 2026, 3000, 7500,
    10_000, 15_000,
  ]) {
    expect(extractNumbers(egyptianNumber(n))).toEqual([String(n)]);
  }
});

test('prices and counts in a sentence', () => {
  expect(toSpokenEgyptian('الحساب 250 جنيه.')).toBe('الحساب ميتين وخمسين جنيه.');
  expect(toSpokenEgyptian('السعر 1,500 جنيه')).toBe('السعر ألف وخمسمية جنيه');
  expect(toSpokenEgyptian('اشتريته ب٣٠٠ جنيه')).toBe('اشتريته بتلتمية جنيه');
  expect(toSpokenEgyptian('خصم 20%')).toBe('خصم عشرين في المية');
});

test('times are said the way Egyptians say them', () => {
  expect(toSpokenEgyptian('نتقابل الساعة 2:30')).toBe('نتقابل الساعة اتنين ونص');
  expect(toSpokenEgyptian('الساعة 2:30 PM')).toBe('الساعة اتنين ونص الضهر');
  expect(toSpokenEgyptian('الساعة 3:45')).toBe('الساعة أربعة إلا ربع');
  expect(toSpokenEgyptian('الساعة 9 AM')).toBe('الساعة تسعة الصبح');
  expect(toSpokenEgyptian('الساعة 20:00')).toBe('الساعة تمانية بالليل');
  expect(toSpokenEgyptian('الساعة 1:05')).toBe('الساعة واحدة وخمسة دقايق');
});

test('phone numbers and references are read digit by digit', () => {
  const phone = toSpokenEgyptian('رقمي 01012345678');
  expect(phone).toBe('رقمي صفر واحد صفر، واحد اتنين تلاتة أربعة، خمسة ستة سبعة تمانية');
  expect(extractNumbers(phone)).toEqual(['01012345678']);
  expect(toSpokenEgyptian('رقمي 010 1234 5678')).toBe(
    'رقمي صفر واحد صفر، واحد اتنين تلاتة أربعة، خمسة ستة سبعة تمانية',
  );
  expect(toSpokenEgyptian('الطلب رقم 4521')).toBe('الطلب رقم أربعة خمسة اتنين واحد');
  expect(toSpokenEgyptian('كلمني على +201012345678')).toContain('زائد اتنين صفر');
});

test('leaves alone what it cannot say safely', () => {
  expect(toSpokenEgyptian('يوم 8/12')).toBe('يوم 8/12');
  expect(toSpokenEgyptian('2.5 كيلو')).toBe('2.5 كيلو');
  expect(toSpokenEgyptian('ورق A4')).toBe('ورق A4');
  expect(toSpokenEgyptian('من 5-10 دقايق')).toBe('من خمسة-عشرة دقايق');
  expect(toSpokenEgyptian('مفيش أرقام هنا')).toBe('مفيش أرقام هنا');
});
