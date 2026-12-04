// Runs every assignment test sentence through the real translator and the
// internal reviewer, and prints a Markdown results table.
//
//   npm run check:sentences                 # print the table
//   npm run check:sentences -- results.md   # also write it to a file
//
// Needs GEMINI_API_KEY in .env. Prints no keys.
import { writeFileSync } from 'node:fs';
import type { Language } from '@cyrkil/shared';
import { loadConfig } from '../src/config.ts';
import { ASSIGNMENT_SENTENCES } from '../src/pipeline/assignment-sentences.ts';
import { review } from '../src/pipeline/reviewer.ts';
import { GeminiTranslator } from '../src/providers/gemini.ts';

const config = loadConfig();
if (!config.geminiApiKey) {
  console.error('GEMINI_API_KEY is not set (put it in .env).');
  process.exit(1);
}
const translator = new GeminiTranslator(
  config.geminiApiKey,
  config.geminiModel,
  config.geminiThinking,
);

const seen = new Set<string>();
const rows: string[] = [
  `Model: \`${config.geminiModel}\`, run ${new Date().toISOString()}`,
  '',
  '| Direction | Sentence | Must keep | Translation | Reviewer | Translate ms |',
  '|---|---|---|---|---|---:|',
];
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

for (const c of ASSIGNMENT_SENTENCES) {
  if (seen.has(c.sentence)) continue;
  seen.add(c.sentence);
  const targets: Language[] = c.source === 'ar-EG' ? ['en-US', 'fr-FR'] : ['ar-EG'];
  for (const target of targets) {
    const t0 = performance.now();
    let translation: string;
    let verdict: string;
    try {
      const result = await translator.translate({
        text: c.sentence,
        source: c.source,
        target,
        speakerGender: 'male',
        listenerGender: 'male',
        formality: 'vous',
      });
      const out = review({ original: c.sentence, confidence: 0.9, result });
      translation = result.translation;
      verdict = [
        out.approved ? 'played' : `HELD: ${out.warnings.map((w) => w.detail).join(' ')}`,
        out.sensitive ? 'automatic-translation note' : '',
      ]
        .filter(Boolean)
        .join('; ');
    } catch (err) {
      translation = '';
      verdict = `ERROR: ${String(err)}`;
    }
    const ms = Math.round(performance.now() - t0);
    rows.push(
      `| ${c.source} → ${target} | ${cell(c.sentence)} | ${cell(c.mustKeep)} | ${cell(translation)} | ${cell(verdict)} | ${ms} |`,
    );
    console.error(`${c.source} → ${target}: ${ms} ms`);
  }
}

const table = rows.join('\n');
console.log(table);
if (process.argv[2]) writeFileSync(process.argv[2], `${table}\n`);
