import type { CallSession, CallState } from '../call/session.ts';

/**
 * Consented call summary. Nothing is kept until both people agree; then the
 * sentences stay in server memory until the call ends, and each person can
 * get a summary written in their own language.
 */
export function SummaryPanel({ s, session }: { s: CallState; session: CallSession }) {
  const { state, busy, text, error } = s.summary;
  return (
    <>
      {state === 'asked-by-peer' && (
        <div className="animate-fade-up mb-3 flex flex-col gap-2 rounded-2xl bg-white p-4 text-gray-900 shadow-xl">
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Call summary
          </p>
          <p className="text-sm">
            The other person would like a summary of this call. If you agree, what you both say from
            now on is kept in memory until the call ends, and each of you gets a summary in your own
            language. Nothing is saved after the call.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => session.summaryConsent(true)}
              className="flex-1 rounded-xl bg-indigo-600 p-2.5 font-semibold text-white"
            >
              Agree · موافق · D'accord
            </button>
            <button
              type="button"
              onClick={() => session.summaryConsent(false)}
              className="flex-1 rounded-xl bg-gray-100 p-2.5"
            >
              No · لا · Non
            </button>
          </div>
        </div>
      )}
      {state === 'asked-by-me' && (
        <p className="mb-3 rounded-2xl bg-white/5 px-3 py-2 text-xs text-white/70 ring-1 ring-white/10">
          📝 Waiting for the other person to agree to a call summary…
        </p>
      )}
      {state === 'declined' && (
        <p className="mb-3 rounded-2xl bg-white/5 px-3 py-2 text-xs text-white/70 ring-1 ring-white/10">
          📝 The other person declined the summary. Nothing was kept.
        </p>
      )}
      {state === 'on' && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl bg-emerald-400/10 px-3 py-2 text-xs text-emerald-100 ring-1 ring-emerald-400/25">
          <span className="flex-1">
            📝 Summary on: both agreed. Sentences are kept in memory until the call ends.
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => session.makeSummary()}
            className="rounded-full bg-emerald-400 px-3 py-1 font-semibold text-gray-900 disabled:opacity-50"
          >
            {busy ? 'Writing…' : 'Summarize'}
          </button>
          <button
            type="button"
            onClick={() => session.summaryConsent(false)}
            className="rounded-full px-2 py-1 text-emerald-100/70"
            aria-label="Stop the summary and forget the kept sentences"
          >
            Stop
          </button>
        </div>
      )}
      {error && <p className="mb-3 text-xs text-amber-200">{error}</p>}
      {text && (
        <div className="animate-fade-up mb-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
          <p className="mb-1 text-xs font-semibold tracking-wider text-white/50 uppercase">
            Call summary
          </p>
          <p className="text-sm whitespace-pre-line" dir="auto">
            {text}
          </p>
        </div>
      )}
    </>
  );
}
