import { FEEDBACK_ISSUE_LABELS, FEEDBACK_ISSUES, type FeedbackIssue } from '@cyrkil/shared';
import { useState } from 'react';
import type { CallSummary } from '../call/session.ts';
import { CheckIcon, StarIcon } from './icons.tsx';
import { Logo } from './Lobby.tsx';

const RATING_WORDS = ['', 'Bad', 'Poor', 'Okay', 'Good', 'Great'];

export function formatDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

function NewCallButton({ primary = true }: { primary?: boolean }) {
  return (
    <a
      href="/"
      className={`block rounded-2xl p-4 text-center text-base font-semibold transition active:scale-[0.98] ${
        primary
          ? 'bg-gradient-to-r from-indigo-500 to-violet-500 shadow-lg shadow-indigo-900/40'
          : 'bg-white/10'
      }`}
    >
      New call
    </a>
  );
}

/**
 * Shown when a call ends. After a real call (both people were live) it asks
 * for a star rating, what went wrong, and an optional comment.
 */
export function CallEnded(props: {
  reason: string | null;
  summary: CallSummary;
  onSubmit: (rating: number, issues: FeedbackIssue[], comment: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(0);
  const [issues, setIssues] = useState<FeedbackIssue[]>([]);
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'form' | 'sending' | 'sent' | 'skipped'>('form');
  const [error, setError] = useState<string | null>(null);
  const { summary } = props;

  function toggle(issue: FeedbackIssue) {
    setIssues((list) =>
      list.includes(issue) ? list.filter((i) => i !== issue) : [...list, issue],
    );
  }

  async function send() {
    setState('sending');
    setError(null);
    try {
      await props.onSubmit(rating, issues, comment.trim());
      setState('sent');
    } catch {
      setError("Couldn't send your feedback. Check your connection and try again.");
      setState('form');
    }
  }

  const askFeedback = summary.wasLive && state !== 'skipped';

  return (
    <main className="bg-app min-h-dvh text-white">
      <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col px-5">
        <header className="animate-fade-up flex flex-col items-center pt-10 text-center">
          <Logo size="lg" />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Call ended</h1>
          {props.reason && <p className="mt-1 text-sm text-white/60">{props.reason}</p>}
          {summary.wasLive && (
            <dl className="mt-5 grid w-full grid-cols-2 gap-2">
              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <dt className="text-xs text-white/50">Duration</dt>
                <dd className="text-xl font-semibold tabular-nums">
                  {formatDuration(summary.durationSec)}
                </dd>
              </div>
              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <dt className="text-xs text-white/50">Sentences translated</dt>
                <dd className="text-xl font-semibold tabular-nums">{summary.translations}</dd>
              </div>
            </dl>
          )}
        </header>

        {summary.summaryText && (
          <section className="animate-fade-up mt-6 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10">
            <h2 className="mb-1 text-xs font-semibold tracking-wider text-white/50 uppercase">
              Call summary
            </h2>
            <p className="text-sm whitespace-pre-line" dir="auto">
              {summary.summaryText}
            </p>
            <p className="mt-2 text-xs text-white/40">
              Shown on this phone only. The server forgot the call when it ended.
            </p>
          </section>
        )}

        {askFeedback && state !== 'sent' && (
          <section
            aria-labelledby="feedback-title"
            className="animate-fade-up mt-6 flex flex-col gap-5 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10"
          >
            <div className="text-center">
              <h2 id="feedback-title" className="text-lg font-semibold">
                How was the call?
              </h2>
              <p className="text-xs text-white/50">Your rating helps us improve the translation.</p>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n > 1 ? 's' : ''}: ${RATING_WORDS[n]}`}
                    onClick={() => setRating(n)}
                    className="p-1.5 transition active:scale-90"
                  >
                    <StarIcon
                      filled={n <= rating}
                      className={`h-10 w-10 ${n <= rating ? 'animate-pop text-amber-300' : 'text-white/25'}`}
                    />
                  </button>
                ))}
              </div>
              <p className="h-5 text-sm font-medium text-amber-200">{RATING_WORDS[rating]}</p>
            </div>

            {rating > 0 && (
              <div className="animate-fade-up flex flex-col gap-4">
                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-white/80">
                    {rating >= 4 ? 'Anything we could do better?' : 'What went wrong?'}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {FEEDBACK_ISSUES.map((issue) => {
                      const on = issues.includes(issue);
                      return (
                        <button
                          key={issue}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(issue)}
                          className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm ring-1 transition ${
                            on
                              ? 'bg-indigo-500/25 text-indigo-100 ring-indigo-400'
                              : 'bg-white/5 text-white/70 ring-white/15 active:bg-white/10'
                          }`}
                        >
                          {on && <CheckIcon className="h-3.5 w-3.5" />}
                          {FEEDBACK_ISSUE_LABELS[issue]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-white/80">
                    Comments <span className="font-normal text-white/40">(optional)</span>
                  </span>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    dir="auto"
                    placeholder="Tell us what happened…"
                    className="resize-none rounded-2xl bg-black/30 p-3 text-base ring-1 ring-white/10 placeholder:text-white/30 focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                  />
                </label>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm text-red-200">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={rating === 0 || state === 'sending'}
                onClick={send}
                className="rounded-2xl bg-white p-3.5 font-semibold text-gray-900 transition active:scale-[0.98] disabled:opacity-40"
              >
                {state === 'sending' ? 'Sending…' : 'Send feedback'}
              </button>
              <button
                type="button"
                onClick={() => setState('skipped')}
                className="p-2 text-sm text-white/50"
              >
                Skip
              </button>
            </div>
          </section>
        )}

        {state === 'sent' && (
          <section className="animate-fade-up mt-6 flex flex-col items-center gap-2 rounded-3xl bg-emerald-400/10 p-6 text-center ring-1 ring-emerald-400/25">
            <span className="animate-pop grid h-12 w-12 place-items-center rounded-full bg-emerald-400 text-gray-900">
              <CheckIcon className="h-7 w-7" />
            </span>
            <p className="text-lg font-semibold">Thanks for your feedback!</p>
            <p className="text-sm text-white/60">It helps make every call better.</p>
          </section>
        )}

        <a href="/?mode=privacy" className="mt-6 text-center text-xs text-white/45 underline">
          🔒 See what was kept and what was deleted
        </a>

        <div className="mt-auto pt-8">
          <NewCallButton primary={!askFeedback || state === 'sent'} />
        </div>
      </div>
    </main>
  );
}
