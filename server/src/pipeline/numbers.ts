// Extracts the numeric values a sentence contains, so the reviewer can check
// that every number in the original also appears in the translation.
//
// Handles Western digits, Arabic-Indic digits, and spoken Egyptian Arabic
// number words (e.g. "ميتين وخمسين" -> 250, "صفر واحد صفر" -> "010").
// English and French number words are not parsed: Azure's recogniser already
// writes those as digits (inverse text normalisation).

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

type Tok =
  | { kind: 'num'; value: number; digits: string; single: boolean }
  | { kind: 'and' }
  | { kind: 'other' };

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
    if (word === 'و') {
      toks.push({ kind: 'and' });
      continue;
    }
    if (word.startsWith('و') && wordValue(word.slice(1)) && !wordValue(word)) {
      toks.push({ kind: 'and' });
      word = word.slice(1);
    }
    const v = wordValue(word);
    toks.push(
      v
        ? { kind: 'num', value: v.value, digits: String(v.value), single: v.single }
        : { kind: 'other' },
    );
  }
  return toks;
}

/**
 * Returns the numbers in `text` as digit strings. Spoken compounds joined by
 * "و" are summed ("ميتين وخمسين" -> "250"); runs of single digits are read as
 * one digit string, as in phone numbers ("صفر واحد صفر" -> "010"). Digit
 * groups separated only by spaces or hyphens are joined ("010 2345" -> "0102345").
 */
export function extractNumbers(text: string): string[] {
  const merged = normalizeDigits(text).replace(/(\d)[ -](?=\d)/g, '$1');
  const toks = tokenize(merged);
  const out: string[] = [];
  let i = 0;
  while (i < toks.length) {
    const t = toks[i]!;
    if (t.kind !== 'num') {
      i++;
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
    out.push(t.digits.startsWith('0') && total === t.value ? t.digits : String(total));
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

/** Numbers in the source that do not appear in the translation. */
export function missingNumbers(source: string, translation: string): string[] {
  const remaining = extractNumbers(translation);
  const missing: string[] = [];
  for (const n of extractNumbers(source)) {
    const idx = remaining.findIndex((m) => equivalent(n, m));
    if (idx === -1) missing.push(n);
    else remaining.splice(idx, 1);
  }
  return missing;
}
