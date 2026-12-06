// Extracts the numeric values a sentence contains, so the reviewer can check
// that every number in the original also appears in the translation.
//
// Handles Western digits, Arabic-Indic digits, and spoken Egyptian Arabic
// number words (e.g. "ميتين وخمسين" -> 250, "صفر واحد صفر" -> "010").
// Also reads basic English and French number words ("twenty bucks" -> 20),
// for typed input and in case the recogniser leaves numbers as words. "one",
// "un" and "une" are skipped: they are far more often pronouns or articles.

const ARABIC_INDIC = /[٠-٩۰-۹]/g;

export function normalizeDigits(text: string): string {
  return text.replace(ARABIC_INDIC, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

// Strips Arabic diacritics and unifies letter variants (أ/إ/آ -> ا, ة -> ه, ى -> ي).
function normalizeArabic(word: string): string {
  return word.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

const UNITS: Record<string, number> = {
  صفر: 0,
  واحد: 1,
  واحده: 1,
  اتنين: 2,
  اثنين: 2,
  اتنان: 2,
  تلاته: 3,
  تلات: 3,
  تالته: 3,
  تالت: 3,
  ثلاثه: 3,
  اربعه: 4,
  اربع: 4,
  خمسه: 5,
  خمس: 5,
  سته: 6,
  سبعه: 7,
  سبع: 7,
  تمانيه: 8,
  ثمانيه: 8,
  تمن: 8,
  تسعه: 9,
  تسع: 9,
};
const TEENS: Record<string, number> = {
  عشره: 10,
  عشر: 10,
  حداشر: 11,
  احداشر: 11,
  اتناشر: 12,
  طناشر: 12,
  تلتاشر: 13,
  تلطاشر: 13,
  اربعتاشر: 14,
  اربعطاشر: 14,
  خمستاشر: 15,
  خمسطاشر: 15,
  ستاشر: 16,
  سطاشر: 16,
  سبعتاشر: 17,
  سبعطاشر: 17,
  تمنتاشر: 18,
  تمنطاشر: 18,
  تسعتاشر: 19,
  تسعطاشر: 19,
};
const TENS: Record<string, number> = {
  عشرين: 20,
  تلاتين: 30,
  ثلاثين: 30,
  اربعين: 40,
  خمسين: 50,
  ستين: 60,
  سبعين: 70,
  تمانين: 80,
  ثمانين: 80,
  تسعين: 90,
};
const HUNDREDS: Record<string, number> = {
  ميه: 100,
  مايه: 100,
  مائه: 100,
  مية: 100,
  ميتين: 200,
  مييتين: 200,
  تلتميه: 300,
  ثلاثمائه: 300,
  ربعميه: 400,
  اربعمائه: 400,
  خمسميه: 500,
  خمسمائه: 500,
  ستميه: 600,
  ستمائه: 600,
  سبعميه: 700,
  سبعمائه: 700,
  تمنميه: 800,
  ثمانمائه: 800,
  تسعميه: 900,
  تسعمائه: 900,
};
const THOUSANDS: Record<string, number> = { الف: 1000, الفين: 2000, الاف: 1000, مليون: 1_000_000 };

const LATIN: Record<string, number> = {
  zero: 0,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  thousand: 1000,
  zéro: 0,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  vingt: 20,
  vingts: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
  cent: 100,
  mille: 1000,
};
// "six" is the same word in both languages, already listed once.

// Clock fractions after an hour: "اتنين ونص" = 2:30, "تلاتة وربع" = 3:15.
const FRACTIONS: Record<string, number> = { نص: 30, نصف: 30, ربع: 15, تلت: 20, ثلث: 20 };

type Tok =
  | {
      kind: 'num';
      value: number;
      digits: string;
      single: boolean;
      latin?: boolean;
      arabicWord?: boolean;
    }
  | { kind: 'and'; latin?: boolean }
  | { kind: 'frac'; minutes: number }
  | { kind: 'other'; word?: string };

function wordValue(raw: string): { value: number; single: boolean } | null {
  const w = normalizeArabic(raw);
  if (w in UNITS) return { value: UNITS[w]!, single: true };
  if (w in TEENS) return { value: TEENS[w]!, single: false };
  if (w in TENS) return { value: TENS[w]!, single: false };
  if (w in HUNDREDS) return { value: HUNDREDS[w]!, single: false };
  if (w in THOUSANDS) return { value: THOUSANDS[w]!, single: false };
  return null;
}

function tokenize(text: string): Tok[] {
  const toks: Tok[] = [];
  for (const piece of normalizeDigits(text)
    .split(/[\s،,؛;!?؟]+/)
    .filter(Boolean)) {
    // A leading "و" ("and") is glued to the next word in Arabic: "وخمسين".
    let word = piece.replace(/[.:]+$/, '');
    if (/\d/.test(word)) {
      // "€250", "14h30", "2:30", "1,500": every digit group is one number.
      for (const m of word.matchAll(/\d+(?:[.,]\d+)*/g)) {
        const digits = m[0].replace(/,/g, '');
        toks.push({ kind: 'num', value: Number(digits), digits, single: false });
      }
      continue;
    }
    if (/^[a-zà-ÿ'-]+$/i.test(word)) {
      // English / French: "twenty-five", "quatre-vingt-dix", "two hundred and fifty".
      const lower = word.toLowerCase().replace(/quatre-vingts?/g, 'eighty');
      for (const part of lower.split('-')) {
        const prev = toks.at(-1);
        if (part === 'and' || part === 'et') toks.push({ kind: 'and', latin: true });
        else if (
          (part === 'un' || part === 'une') &&
          prev?.kind === 'and' &&
          prev.latin &&
          toks.at(-2)?.kind === 'num'
        )
          // "vingt et un" = 21; elsewhere "un" is just an article.
          toks.push({ kind: 'num', value: 1, digits: '1', single: false, latin: true });
        else if (part in LATIN)
          toks.push({
            kind: 'num',
            value: LATIN[part]!,
            digits: String(LATIN[part]),
            single: false,
            latin: true,
          });
        else toks.push({ kind: 'other' });
      }
      continue;
    }
    if (word === 'و') {
      toks.push({ kind: 'and' });
      continue;
    }
    const frac = normalizeArabic(word.startsWith('و') ? word.slice(1) : word);
    if (frac in FRACTIONS) {
      if (word.startsWith('و')) toks.push({ kind: 'and' });
      toks.push({ kind: 'frac', minutes: FRACTIONS[frac]! });
      continue;
    }
    // Glued prefixes: "وخمسين" (and fifty), "بعشرين" (for twenty), "وبميتين".
    if (!wordValue(word)) {
      const m = /^(و?)(ب|ل|ف)?(.+)$/.exec(word);
      if (m && (m[1] || m[2]) && wordValue(m[3]!)) {
        if (m[1]) toks.push({ kind: 'and' });
        word = m[3]!;
      }
    }
    const v = wordValue(word);
    toks.push(
      v
        ? {
            kind: 'num',
            value: v.value,
            digits: String(v.value),
            single: v.single,
            arabicWord: true,
          }
        : { kind: 'other', word: normalizeArabic(word) },
    );
  }
  return toks;
}

/**
 * Returns the numbers in `text` as digit strings. Spoken compounds joined by
 * "و" are summed ("ميتين وخمسين" -> "250"); runs of single digits are read as
 * one digit string, as in phone numbers ("صفر واحد صفر" -> "010"). Digit
 * groups separated only by spaces or hyphens are joined ("010 2345" -> "0102345"),
 * including the no-break and thin spaces French typography puts in numbers.
 */
export function extractNumbers(text: string): string[] {
  const merged = normalizeDigits(text).replace(
    /(\d)[ \u00a0\u2007-\u200a\u202f\u2010-\u2012-](?=\d)/g,
    '$1',
  );
  const toks = tokenize(merged);
  const out: string[] = [];
  let i = 0;
  while (i < toks.length) {
    const t = toks[i]!;
    if (t.kind !== 'num') {
      i++;
      continue;
    }
    if (t.latin) {
      // English/French words: "two hundred and fifty" -> 250, "vingt et un" handled as 20.
      let total = 0;
      let current = 0;
      while (i < toks.length) {
        const x = toks[i]!;
        if (
          x.kind === 'and' &&
          x.latin &&
          toks[i + 1]?.kind === 'num' &&
          (toks[i + 1] as { latin?: boolean }).latin
        ) {
          i++;
          continue;
        }
        if (x.kind !== 'num' || !x.latin) break;
        if (x.value === 100) current = (current || 1) * 100;
        else if (x.value === 1000) {
          total += (current || 1) * 1000;
          current = 0;
        } else current += x.value;
        i++;
      }
      out.push(String(total + current));
      continue;
    }
    // Run of single spoken digits: a digit string (phone number style).
    if (t.single && toks[i + 1]?.kind === 'num' && (toks[i + 1] as { single: boolean }).single) {
      let s = '';
      while (toks[i]?.kind === 'num' && (toks[i] as { single: boolean }).single) {
        s += (toks[i] as { digits: string }).digits;
        i++;
      }
      out.push(s);
      continue;
    }
    // Compound spoken number: sum the parts joined by "و" (and "X الف" multiplies).
    const before = toks[i - 1];
    let total = t.value;
    i++;
    if (toks[i]?.kind === 'num' && (toks[i] as { value: number }).value === 1000 && total < 1000) {
      total *= 1000;
      i++;
    }
    while (toks[i]?.kind === 'and' && toks[i + 1]?.kind === 'num') {
      total += (toks[i + 1] as { value: number }).value;
      i += 2;
    }
    // A lone "واحد" is usually "someone / a" ("واحد صاحبي" = a friend of mine),
    // not the number 1, except as a time ("الساعة واحدة").
    const loneOne =
      t.arabicWord &&
      total === 1 &&
      !(before?.kind === 'other' && /^(ال)?ساعه$/.test(before.word ?? ''));
    if (!loneOne)
      out.push(t.digits.startsWith('0') && total === t.value ? t.digits : String(total));
    // "اتنين ونص" (half past two): the minutes count as their own number.
    if (total <= 12 && toks[i]?.kind === 'and' && toks[i + 1]?.kind === 'frac') {
      out.push(String((toks[i + 1] as { minutes: number }).minutes));
      i += 2;
    }
  }
  return out;
}

/** 12-hour and 24-hour forms of the same hour are treated as equal (14 == 2). */
function equivalent(a: string, b: string): boolean {
  if (a === b) return true;
  const x = Number(a);
  const y = Number(b);
  if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
  return (x >= 13 && x <= 23 && x - 12 === y) || (y >= 13 && y <= 23 && y - 12 === x);
}

/**
 * A phone number or reference ("01023456789") that the translation wrote as
 * comma-separated groups ("010, 2345, 6789"): finds the run of consecutive
 * numbers whose digits, in order, are exactly the source digits.
 */
function findSplit(n: string, remaining: string[]): { start: number; count: number } | null {
  if (n.length < 7 && !(n.startsWith('0') && n.length >= 4)) return null;
  for (let start = 0; start < remaining.length; start++) {
    let joined = '';
    for (let end = start; end < remaining.length && joined.length < n.length; end++) {
      joined += remaining[end];
      if (joined === n && end > start) return { start, count: end - start + 1 };
      if (!n.startsWith(joined)) break;
    }
  }
  return null;
}

/** Numbers in the source that do not appear in the translation. */
export function missingNumbers(source: string, translation: string): string[] {
  const remaining = extractNumbers(translation);
  const missing: string[] = [];
  for (const n of extractNumbers(source)) {
    const idx = remaining.findIndex((m) => equivalent(n, m));
    if (idx !== -1) {
      remaining.splice(idx, 1);
      continue;
    }
    const split = findSplit(n, remaining);
    if (split) remaining.splice(split.start, split.count);
    else missing.push(n);
  }
  return missing;
}
