// Rewrites an Egyptian Arabic translation into the words an Egyptian would
// actually say, just before it goes to the Arabic voice. Only the voice gets
// this text: the caption, the reviewer and the stored transcript keep the
// digits, so numbers stay easy to check.
//
// Why: the Arabic voice reads "250" as formal Arabic ("مئتان وخمسون") and
// "2:30" as "اثنان نقطتان ثلاثون", which is the robotic part people notice.
// Egyptians say "ميتين وخمسين" and "اتنين ونص". Phone numbers and references
// are read digit by digit, in small groups, as people dictate them.
//
// Pure string work, no model call: it adds no delay.

import { normalizeDigits } from './numbers.ts';

const UNITS = [
  'صفر',
  'واحد',
  'اتنين',
  'تلاتة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'تمانية',
  'تسعة',
  'عشرة',
  'حداشر',
  'اتناشر',
  'تلتاشر',
  'أربعتاشر',
  'خمستاشر',
  'ستاشر',
  'سبعتاشر',
  'تمنتاشر',
  'تسعتاشر',
];
const TENS = ['', '', 'عشرين', 'تلاتين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين'];
const HUNDREDS = [
  '',
  'مية',
  'ميتين',
  'تلتمية',
  'ربعمية',
  'خمسمية',
  'ستمية',
  'سبعمية',
  'تمنمية',
  'تسعمية',
];
// "تلات آلاف", "خمس آلاف": the short form of 3 to 10 goes before آلاف.
const SHORT = ['', '', '', 'تلات', 'أربع', 'خمس', 'ستة', 'سبع', 'تمن', 'تسع', 'عشر'];
// Clock hours: "الساعة واحدة", not "واحد".
const HOURS = ['اتناشر', 'واحدة', ...UNITS.slice(2, 13)];

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h) parts.push(HUNDREDS[h]!);
  if (rest) {
    if (rest < 20) parts.push(UNITS[rest]!);
    else {
      const u = rest % 10;
      const t = TENS[Math.floor(rest / 10)]!;
      // Units come first: 25 = "خمسة وعشرين".
      parts.push(u ? `${UNITS[u]} و${t}` : t);
    }
  }
  return parts.join(' و');
}

/** 0 to 999,999,999 in spoken Egyptian Arabic. */
export function egyptianNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) return String(n);
  if (n === 0) return UNITS[0]!;
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (millions) parts.push(millions === 1 ? 'مليون' : `${egyptianNumber(millions)} مليون`);
  if (thousands) {
    if (thousands === 1) parts.push('ألف');
    else if (thousands === 2) parts.push('ألفين');
    else if (thousands <= 10) parts.push(`${SHORT[thousands]} آلاف`);
    else parts.push(`${below1000(thousands)} ألف`);
  }
  if (rest) parts.push(below1000(rest));
  return parts.join(' و');
}

/** Digit by digit, in groups of 3 or 4 with a short pause between them. */
export function egyptianDigits(digits: string): string {
  const groups: string[] = [];
  let rest = digits;
  // An Egyptian mobile number is 01X XXXX XXXX: 3, then 4s.
  if (rest.length > 4) {
    const first = rest.length % 4 === 3 ? 3 : rest.length % 4 || 4;
    groups.push(rest.slice(0, first));
    rest = rest.slice(first);
  }
  for (let i = 0; i < rest.length; i += 4) groups.push(rest.slice(i, i + 4));
  return groups.map((g) => [...g].map((d) => UNITS[Number(d)]).join(' ')).join('، ');
}

function periodOfDay(hour24: number): string {
  if (hour24 >= 5 && hour24 < 12) return 'الصبح';
  if (hour24 >= 12 && hour24 < 15) return 'الضهر';
  if (hour24 >= 15 && hour24 < 18) return 'العصر';
  return 'بالليل';
}

/** "2:30" -> "اتنين ونص", "3:45" -> "أربعة إلا ربع". */
export function egyptianTime(hour: number, minute: number, period?: string): string {
  let h24 = hour;
  if (period === 'pm' && hour < 12) h24 = hour + 12;
  if (period === 'am' && hour === 12) h24 = 0;
  const say = (h: number) => HOURS[h % 12]!;
  let words: string;
  if (minute === 0) words = say(h24);
  else if (minute === 15) words = `${say(h24)} وربع`;
  else if (minute === 20) words = `${say(h24)} وتلت`;
  else if (minute === 30) words = `${say(h24)} ونص`;
  else if (minute === 40) words = `${say(h24 + 1)} إلا تلت`;
  else if (minute === 45) words = `${say(h24 + 1)} إلا ربع`;
  else words = `${say(h24)} و${egyptianNumber(minute)} ${minute <= 10 ? 'دقايق' : 'دقيقة'}`;
  // Only say morning/evening when the text said it (AM/PM or a 24-hour time).
  return period || hour > 12 ? `${words} ${periodOfDay(h24)}` : words;
}

const PERIOD = String.raw`\s*(AM|PM|am|pm|a\.m\.|p\.m\.|ص|م)(?![\p{L}])`;
const TIME = new RegExp(String.raw`(?<![\d/.:])(\d{1,2}):(\d{2})(?![\d/:])(?:${PERIOD})?`, 'gu');
const HOUR_ONLY = new RegExp(String.raw`(?<![\d/.:,])(\d{1,2})${PERIOD}`, 'gu');
// Digit groups written with spaces or hyphens: "010 1234 5678", "+20 10-1234-5678".
const GROUPED = /(?<![\d/.:A-Za-z])(\+?)(\d+(?:[ -]\d+)+)(?![\d/:A-Za-z]|\.\d)/g;
// One number: "250", "1,500", "+201012345678". Arabic letters may touch it ("ب250").
const NUMBER = /(?<![\d/.:A-Za-z])(\+?)(\d{1,3}(?:,\d{3})+|\d+)(?![\d/:A-Za-z]|[.,]\d)/g;
// Words that announce a reference to read digit by digit.
const REFERENCE_BEFORE = /(رقم|كود|الكود|الرقم|#)\s*$/u;

function toPeriod(p: string | undefined): string | undefined {
  if (!p) return undefined;
  return /^(pm|p\.m\.|م)$/i.test(p) ? 'pm' : 'am';
}

/**
 * Spoken form of an Egyptian Arabic sentence for the voice. Leaves dates
 * ("8/12"), decimals ("2.5") and numbers glued to letters ("A4") as they are.
 */
export function toSpokenEgyptian(text: string): string {
  let out = normalizeDigits(text);

  out = out.replace(TIME, (whole, h: string, m: string, p?: string) => {
    const hour = Number(h);
    const minute = Number(m);
    if (hour > 23 || minute > 59) return whole;
    return egyptianTime(hour, minute, toPeriod(p));
  });
  out = out.replace(HOUR_ONLY, (whole, h: string, p: string) => {
    const hour = Number(h);
    if (hour < 1 || hour > 12) return whole;
    return egyptianTime(hour, 0, toPeriod(p));
  });

  out = out.replace(GROUPED, (whole, plus: string, num: string) => {
    const groups = num.split(/[ -]/);
    // Short runs such as "5-10" are a range, not a phone number.
    if (!plus && groups.join('').length < 7 && !num.startsWith('0')) return whole;
    const spoken = groups.map((g) => egyptianDigits(g)).join('، ');
    return plus ? `زائد ${spoken}` : spoken;
  });

  out = out.replace(NUMBER, (_whole, plus: string, num: string, offset: number) => {
    const digits = num.replace(/,/g, '');
    const isReference =
      plus === '+' ||
      (digits.length > 1 && digits.startsWith('0')) ||
      digits.length >= 7 ||
      REFERENCE_BEFORE.test(out.slice(0, offset));
    if (isReference) {
      const spoken = egyptianDigits(digits);
      return plus ? `زائد ${spoken}` : spoken;
    }
    return egyptianNumber(Number(digits));
  });

  return out.replace(/(\S)\s*%/gu, '$1 في المية');
}
