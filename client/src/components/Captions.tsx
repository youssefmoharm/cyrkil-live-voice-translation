import { useEffect, useRef } from 'react';
import type { Caption } from '../call/session.ts';

const TONE_BADGE = { question: '❓ question', surprise: '😮 surprise', urgent: '⚡ urgent' };

/** Live captions: the original and the translated text of each utterance. */
export function Captions(props: {
  captions: Caption[];
  sensitiveNote: string;
  /** Text-only mode: larger translation text. */
  large?: boolean;
  onPlayHeld: (id: string) => void;
}) {
  const end = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView,
    // which React would mistake for a cleanup function.
    end.current?.scrollIntoView({ block: 'end' });
  }, [props.captions]);

  return (
    <ol className="flex flex-col gap-2">
      {props.captions.map((c) => (
        <li
          key={`${c.mine ? 'me' : 'peer'}-${c.id}`}
          className={`animate-fade-up max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm ${c.mine ? 'self-end rounded-br-md bg-gradient-to-br from-indigo-600 to-violet-600' : 'self-start rounded-bl-md bg-white/10 ring-1 ring-white/10'} ${c.status === 'ignored' ? 'opacity-40' : ''}`}
        >
          <p className="mb-0.5 text-[10px] font-semibold tracking-wider text-white/50 uppercase">
            {c.mine ? 'You said' : 'They said'}
            {c.tone && c.tone !== 'neutral' && (
              <span className="ml-2 rounded-full bg-white/15 px-1.5 py-px tracking-normal normal-case">
                {TONE_BADGE[c.tone]}
              </span>
            )}
          </p>
          <p className="text-xs text-white/60" dir="auto">
            {c.original}
          </p>
          {c.status === 'translating' && (
            <p className="mt-1 flex items-center gap-2 text-sm text-white/60">
              <span className="typing-dots">
                <span />
                <span />
                <span />
              </span>
              Translating
            </p>
          )}
          {c.status === 'ignored' && (
            <p className="text-xs">
              Not sent: heard while a translation was playing. Tap Skip first to talk over it.
            </p>
          )}
          {c.translation && (
            <p
              className={`mt-1 ${props.large ? 'text-2xl' : 'text-[17px]'} leading-snug font-medium ${c.status === 'repeat' ? 'text-amber-200' : ''}`}
              dir="auto"
            >
              {c.translation}
            </p>
          )}
          {c.warnings.length > 0 && (
            <div className="mt-2 rounded-xl bg-amber-400/20 p-2 text-xs text-amber-100">
              <p className="font-semibold">⚠ Check before trusting this translation</p>
              <ul>
                {c.warnings.map((w, i) => (
                  <li key={i}>{w.detail}</li>
                ))}
              </ul>
              {!c.mine && c.status === 'held' && (
                <button
                  type="button"
                  onClick={() => props.onPlayHeld(c.id)}
                  className="mt-1 rounded-full bg-amber-300 px-3 py-1 font-semibold text-gray-900"
                >
                  Play anyway
                </button>
              )}
              {c.mine && (
                <p className="mt-1">
                  The other person was asked to confirm. You may want to repeat it.
                </p>
              )}
            </div>
          )}
          {c.sensitive && (
            <p className="mt-1 text-xs text-sky-200" dir="auto">
              ⓘ {props.sensitiveNote}
            </p>
          )}
        </li>
      ))}
      <div ref={end} />
    </ol>
  );
}
