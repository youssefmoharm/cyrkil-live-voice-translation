import type { ReviewWarning } from '@cyrkil/shared';
import type { TranslationResult } from '../providers/types.ts';
import { missingNumbers } from './numbers.ts';

// Words that mark medical, legal or financial content, as a deterministic
// backstop to the model's own `sensitive` flag.
const SENSITIVE =
  /(doctor|hospital|ambulance|medic|pain|surgery|prescription|lawyer|court|contract|police|loan|bank|médecin|hôpital|douleur|avocat|tribunal|contrat|banque|prêt|دكتور|دكتوره|مستشفى|مستشفي|اسعاف|إسعاف|دوا|علاج|عمليه|عملية|محامي|محكمه|محكمة|قضيه|قضية|عقد|بنك|قرض)/i;

export interface ReviewInput {
  original: string;
  confidence: number | null;
  result: TranslationResult;
}

export interface ReviewOutcome {
  /** False when the translation must not be played without confirmation. */
  approved: boolean;
  warnings: ReviewWarning[];
  sensitive: boolean;
}

const squash = (s: string) => s.toLowerCase().replace(/[\s\p{P}]+/gu, '');

/**
 * Reviews a translation before it is played. Low ASR confidence is handled
 * earlier (the pipeline says "please repeat" and never translates).
 */
export function review({ original, result }: ReviewInput): ReviewOutcome {
  const warnings: ReviewWarning[] = [];

  const missing = missingNumbers(original, result.translation);
  if (missing.length > 0) {
    warnings.push({
      kind: 'number-mismatch',
      detail: `Number(s) ${missing.join(', ')} from the original are not in the translation.`,
    });
  }

  // Names the model reported: the source form must really be in the original
  // (otherwise ignore it), and the target form must really be in the translation.
  const orig = squash(original);
  const trans = squash(result.translation);
  for (const { source, target } of result.names) {
    if (!source.trim() || !orig.includes(squash(source))) continue;
    if (!target.trim() || !trans.includes(squash(target))) {
      warnings.push({
        kind: 'name-mismatch',
        detail: `"${source}" may have been changed or dropped.`,
      });
    }
  }

  return {
    approved: warnings.length === 0,
    warnings,
    sensitive: result.sensitive || SENSITIVE.test(original) || SENSITIVE.test(result.translation),
  };
}
