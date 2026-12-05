import { z } from 'zod';
import { LanguageSchema } from './languages.ts';

// Post-call feedback. Ratings, tags and call stats only: never call content.

export const FEEDBACK_ISSUES = [
  'translation',
  'delay',
  'audio',
  'video',
  'recognition',
  'connection',
] as const;
export const FeedbackIssueSchema = z.enum(FEEDBACK_ISSUES);
export type FeedbackIssue = z.infer<typeof FeedbackIssueSchema>;

export const FEEDBACK_ISSUE_LABELS: Record<FeedbackIssue, string> = {
  translation: 'Wrong translation',
  delay: 'Too slow',
  audio: 'Voice / audio',
  video: 'Video quality',
  recognition: "Didn't hear me",
  connection: 'Dropped / reconnecting',
};

export const FeedbackSchema = z.object({
  roomId: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/),
  /** 1 (bad) to 5 (great). */
  rating: z.number().int().min(1).max(5),
  issues: z.array(FeedbackIssueSchema).max(FEEDBACK_ISSUES.length).default([]),
  comment: z.string().trim().max(1000).default(''),
  language: LanguageSchema,
  peerLanguage: LanguageSchema.nullable(),
  /** Seconds both people were in the live call. */
  durationSec: z
    .number()
    .int()
    .min(0)
    .max(24 * 3600),
  /** Number of translated sentences in the call. */
  translations: z.number().int().min(0).max(100_000),
});
export type Feedback = z.infer<typeof FeedbackSchema>;
export type FeedbackInput = z.input<typeof FeedbackSchema>;
