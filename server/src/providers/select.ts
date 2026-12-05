import type { Config } from '../config.ts';
import { GeminiTranslator } from './gemini.ts';
import { GroqTranslator } from './groq.ts';
import type { Translator } from './types.ts';

/** Uses the first translator; if it fails (rate limit, outage), tries the next. */
export class FallbackTranslator implements Translator {
  private readonly chain: Translator[];

  constructor(chain: Translator[]) {
    this.chain = chain;
  }

  async translate(...args: Parameters<Translator['translate']>) {
    let lastError: unknown;
    for (const t of this.chain) {
      try {
        return await t.translate(...args);
      } catch (err) {
        lastError = err;
        if (args[1]?.aborted) break; // out of time: don't start another call
      }
    }
    throw lastError;
  }

  async summarize(...args: Parameters<NonNullable<Translator['summarize']>>) {
    let lastError: unknown = new Error('No summarizer available');
    for (const t of this.chain) {
      if (!t.summarize) continue;
      try {
        return await t.summarize(...args);
      } catch (err) {
        lastError = err;
        if (args[2]?.aborted) break;
      }
    }
    throw lastError;
  }
}

/**
 * The real translator from config, or null when no translation key is set.
 * Groq first when its key is set (generous free tier), Gemini as fallback.
 */
export function createTranslator(config: Config): { translator: Translator; label: string } | null {
  const groq = config.groqApiKey ? new GroqTranslator(config.groqApiKey, config.groqModel) : null;
  const gemini = config.geminiApiKey
    ? new GeminiTranslator(config.geminiApiKey, config.geminiModel, config.geminiThinking)
    : null;
  type Option = { t: Translator; l: string };
  // A second Groq model has its own rate limits, and answers faster than Gemini.
  const groqBackup =
    groq && config.groqFallbackModel && config.groqFallbackModel !== config.groqModel
      ? new GroqTranslator(config.groqApiKey!, config.groqFallbackModel)
      : null;
  const groqOpt: Option | null = groq && {
    t: groqBackup ? new FallbackTranslator([groq, groqBackup]) : groq,
    l: groqBackup
      ? `groq:${config.groqModel} → fallback groq:${config.groqFallbackModel}`
      : `groq:${config.groqModel}`,
  };
  const geminiOpt: Option | null = gemini && { t: gemini, l: `gemini:${config.geminiModel}` };
  const ordered =
    config.translationProvider === 'gemini' ? [geminiOpt, groqOpt] : [groqOpt, geminiOpt];
  const available = ordered.filter((x): x is Option => x !== null);
  if (available.length === 0) return null;
  return {
    translator:
      available.length === 1 ? available[0]!.t : new FallbackTranslator(available.map((x) => x.t)),
    label: available.map((x) => x.l).join(' → fallback '),
  };
}
