import type { CallSession, CallState } from '../call/session.ts';
import { FileTextIcon } from './icons.tsx';
import { Button, Callout, Spinner } from './ui.tsx';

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
        <section
          aria-labelledby="summary-ask"
          className="animate-fade-up mb-3 flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4"
        >
          <p
            id="summary-ask"
            className="flex items-center gap-2 text-sm font-semibold text-accent-text"
          >
            <FileTextIcon className="h-4 w-4" />
            Call summary request
          </p>
          <p className="text-sm leading-relaxed text-fg/90">
            The other person would like a summary of this call. If you agree, what you both say from
            now on is kept in memory until the call ends, and each of you gets a summary in your own
            language. Nothing is saved after the call.
          </p>
          <div className="flex flex-col gap-2 min-[400px]:flex-row">
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => session.summaryConsent(true)}
            >
              Agree · موافق · D'accord
            </Button>
            <Button className="flex-1" onClick={() => session.summaryConsent(false)}>
              No · لا · Non
            </Button>
          </div>
        </section>
      )}
      {state === 'asked-by-me' && (
        <Callout icon={FileTextIcon} className="mb-3" role="status">
          <span className="text-[13px] text-muted">
            Waiting for the other person to agree to a call summary…
          </span>
        </Callout>
      )}
      {state === 'declined' && (
        <Callout icon={FileTextIcon} className="mb-3" role="status">
          <span className="text-[13px] text-muted">
            The other person declined the summary. Nothing was kept.
          </span>
        </Callout>
      )}
      {state === 'on' && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-ok/25 bg-ok/[0.07] p-2.5 pl-3 text-[13px]">
          <FileTextIcon className="h-4 w-4 shrink-0 text-ok-text" />
          <span className="min-w-0 flex-1 text-fg/90">
            <span className="font-medium text-ok-text">Summary on.</span> Both agreed. Sentences are
            kept in memory until the call ends.
          </span>
          <span className="flex gap-1.5">
            <Button
              size="sm"
              variant="primary"
              disabled={busy}
              onClick={() => session.makeSummary()}
            >
              {busy ? (
                <>
                  <Spinner className="h-3.5 w-3.5" />
                  Writing…
                </>
              ) : (
                'Summarize'
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => session.summaryConsent(false)}
              aria-label="Stop the summary and forget the kept sentences"
            >
              Stop
            </Button>
          </span>
        </div>
      )}
      {error && (
        <Callout tone="warn" className="mb-3" role="alert">
          <span className="text-[13px]">{error}</span>
        </Callout>
      )}
      {text && (
        <section className="animate-fade-up mb-3 rounded-xl border border-line bg-surface p-3.5">
          <h2 className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-muted">
            <FileTextIcon className="h-4 w-4" />
            Call summary
          </h2>
          <p className="text-sm leading-relaxed whitespace-pre-line" dir="auto">
            {text}
          </p>
        </section>
      )}
    </>
  );
}
