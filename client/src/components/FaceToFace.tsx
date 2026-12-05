import {
  AI_DISCLOSURE,
  AUTOMATIC_TRANSLATION_NOTE,
  isSupportedDirection,
  LANGUAGE_NATIVE_LABELS,
  LanguageSchema,
  type Gender,
  type Language,
  type ReviewWarning,
} from '@cyrkil/shared';
import { useEffect, useRef, useState } from 'react';
import type { Recognizer } from '../call/recognizer.ts';
import { loadGlossary } from './GlossaryEditor.tsx';
import { MicIcon, SendIcon } from './icons.tsx';
import { EmergencyNotice, Logo } from './Lobby.tsx';

type Side = 'top' | 'bottom';
interface Person {
  language: Language;
  gender: Gender;
}
interface Line {
  id: number;
  by: Side;
  original: string;
  translation: string | null;
  warnings: ReviewWarning[];
  sensitive: boolean;
  audio: string | null;
  status: 'translating' | 'done' | 'held' | 'failed';
}

const other = (s: Side): Side => (s === 'top' ? 'bottom' : 'top');

/** Plays one translated clip at a time through the phone's speaker. */
let faceAudio: HTMLAudioElement | null = null;
const player = {
  get audio() {
    faceAudio ??= new Audio();
    return faceAudio;
  },
  unlock() {
    // A silent play inside a tap lets later clips play on iOS.
    const a = player.audio;
    a.muted = true;
    void a
      .play()
      .catch(() => undefined)
      .finally(() => (a.muted = false));
  },
  play(base64: string | null) {
    if (!base64) return;
    player.audio.src = `data:audio/mpeg;base64,${base64}`;
    void player.audio.play().catch(() => undefined);
  },
  stop() {
    faceAudio?.pause();
  },
};

function PersonPicker(props: { title: string; value: Person; onChange: (p: Person) => void }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <legend className="px-1 text-xs font-semibold tracking-wider text-white/50 uppercase">
        {props.title}
      </legend>
      <div className="flex gap-1.5">
        {LanguageSchema.options.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={props.value.language === l}
            onClick={() => props.onChange({ ...props.value, language: l })}
            className={`flex-1 rounded-xl px-2 py-2 text-sm ${props.value.language === l ? 'bg-white text-gray-900' : 'bg-white/5 text-white/70'}`}
            dir="auto"
          >
            {LANGUAGE_NATIVE_LABELS[l]}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        {(['male', 'female'] as const).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={props.value.gender === g}
            onClick={() => props.onChange({ ...props.value, gender: g })}
            className={`flex-1 rounded-xl px-2 py-1.5 text-xs ${props.value.gender === g ? 'bg-white text-gray-900' : 'bg-white/5 text-white/70'}`}
          >
            {g === 'male' ? 'Male · راجل' : 'Female · ست'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** One person's half of the screen. The top half is turned to face across the table. */
function Half(props: {
  side: Side;
  me: Person;
  lines: Line[];
  listening: boolean;
  speech: boolean;
  onSpeak: () => void;
  onType: (text: string) => void;
  onPlay: (line: Line) => void;
}) {
  const [typed, setTyped] = useState('');
  const end = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [props.lines]);
  const top = props.side === 'top';
  return (
    <section
      className={`flex min-h-0 flex-1 flex-col gap-2 p-3 ${top ? 'rotate-180 bg-indigo-950/40' : ''}`}
      aria-label={top ? 'Person across the table' : 'Person holding the phone'}
    >
      <ol className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
        {props.lines.map((l) => {
          const mine = l.by === props.side;
          return (
            <li
              key={l.id}
              dir="auto"
              className={`max-w-[88%] rounded-2xl px-3 py-2 ${mine ? 'self-end bg-indigo-600/70 text-sm text-white/80' : 'self-start bg-white/10 ring-1 ring-white/10'}`}
            >
              {mine ? (
                l.original
              ) : l.status === 'translating' ? (
                <span className="text-white/50">…</span>
              ) : (
                <>
                  <span className="block text-lg leading-snug font-medium">
                    {l.translation ?? '—'}
                  </span>
                  {l.warnings.length > 0 && (
                    <span className="mt-1 block rounded-lg bg-amber-400/20 p-1.5 text-xs text-amber-100">
                      ⚠ {l.warnings.map((w) => w.detail).join(' ')}{' '}
                      {l.audio && (
                        <button
                          type="button"
                          onClick={() => props.onPlay(l)}
                          className="ml-1 rounded-full bg-amber-300 px-2 font-semibold text-gray-900"
                        >
                          Play anyway
                        </button>
                      )}
                    </span>
                  )}
                  {l.sensitive && (
                    <span className="mt-1 block text-xs text-sky-200">
                      ⓘ {AUTOMATIC_TRANSLATION_NOTE[props.me.language]}
                    </span>
                  )}
                </>
              )}
            </li>
          );
        })}
        <div ref={end} />
      </ol>
      <div className="flex items-center gap-2">
        {props.speech && (
          <button
            type="button"
            onClick={props.onSpeak}
            aria-label={props.listening ? 'Stop listening' : 'Tap to speak'}
            className={`flex h-14 shrink-0 items-center gap-2 rounded-full px-5 font-semibold ${props.listening ? 'animate-pulse bg-red-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'}`}
          >
            <MicIcon className="h-5 w-5" />
            {props.listening ? 'Listening…' : LANGUAGE_NATIVE_LABELS[props.me.language]}
          </button>
        )}
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) props.onType(typed.trim());
            setTyped('');
          }}
        >
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            dir="auto"
            placeholder={props.speech ? 'or type' : 'Type here'}
            aria-label={`Type (${props.side})`}
            className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-3 text-base ring-1 ring-white/10 placeholder:text-white/40 focus:outline-none"
          />
          <button
            type="submit"
            aria-label={`Send (${props.side})`}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10"
          >
            <SendIcon className="h-5 w-5" />
          </button>
        </form>
      </div>
    </section>
  );
}

/**
 * Face-to-face mode: one phone on the table between two people. Each one taps
 * their half to speak; the translation is shown on the other half (turned to
 * face them) and spoken from the phone's speaker.
 */
export function FaceToFace() {
  const [stage, setStage] = useState<'setup' | 'consent' | 'live'>('setup');
  const [people, setPeople] = useState<Record<Side, Person>>({
    bottom: { language: 'ar-EG', gender: 'male' },
    top: { language: 'en-US', gender: 'female' },
  });
  const [lines, setLines] = useState<Line[]>([]);
  const [listening, setListening] = useState<Side | null>(null);
  const [speech, setSpeech] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const rec = useRef<Recognizer | null>(null);
  const seq = useRef(0);
  const linesRef = useRef<Line[]>([]);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  const pairOk = isSupportedDirection(people.bottom.language, people.top.language);

  useEffect(
    () => () => {
      rec.current?.stop();
      mic.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  function update(id: number, patch: Partial<Line>) {
    setLines((list) => list.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  async function translate(by: Side, text: string) {
    const id = ++seq.current;
    const me = people[by];
    const them = people[other(by)];
    const context = linesRef.current
      .filter((l) => l.translation)
      .slice(-6)
      .map((l) => ({
        bySpeaker: l.by === by,
        original: l.original,
        translation: l.translation!,
      }));
    setLines((list) => [
      ...list,
      {
        id,
        by,
        original: text,
        translation: null,
        warnings: [],
        sensitive: false,
        audio: null,
        status: 'translating',
      },
    ]);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text,
          source: me.language,
          target: them.language,
          speakerGender: me.gender,
          listenerGender: them.gender,
          glossary: loadGlossary(),
          context,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const out = (await res.json()) as {
        translation: string;
        warnings: ReviewWarning[];
        sensitive: boolean;
        audio: string | null;
      };
      const held = out.warnings.length > 0;
      update(id, { ...out, status: held ? 'held' : 'done' });
      if (!held) player.play(out.audio);
    } catch {
      update(id, { status: 'failed', translation: '⚠ Translation failed, please repeat.' });
    }
  }

  async function speak(side: Side) {
    player.unlock();
    if (listening) {
      rec.current?.stop();
      rec.current = null;
      const was = listening;
      setListening(null);
      if (was === side) return;
    }
    player.stop();
    try {
      mic.current ??= await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const { Recognizer } = await import('../call/recognizer.ts');
      const r = new Recognizer(
        mic.current,
        people[side].language,
        {
          onUtterance: (u) => {
            r.stop();
            if (rec.current === r) rec.current = null;
            setListening(null);
            void translate(side, u.text);
          },
          onPartial: () => undefined,
          onError: (detail) => setError(`Speech recognition error: ${detail}`),
        },
        loadGlossary().map((g) => g.term),
      );
      rec.current = r;
      setListening(side);
      await r.start();
    } catch {
      rec.current = null;
      setListening(null);
      setSpeech(false);
      setError('Speech recognition is not available here (mock mode?). Type instead.');
    }
  }

  if (stage === 'setup') {
    return (
      <main className="bg-app min-h-dvh text-white">
        <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5">
          <header className="flex items-center gap-3 pt-4">
            <Logo />
            <div>
              <p className="text-lg leading-tight font-semibold">Face-to-face mode</p>
              <p className="text-xs text-white/50">One phone on the table, two languages</p>
            </div>
          </header>
          <p className="text-sm text-white/60">
            Put the phone flat between you. Each person taps their own half to speak; the
            translation appears on the other half, turned to face the other person, and is spoken
            aloud.
          </p>
          <PersonPicker
            title="Across the table (top)"
            value={people.top}
            onChange={(top) => setPeople({ ...people, top })}
          />
          <PersonPicker
            title="Holding the phone (bottom)"
            value={people.bottom}
            onChange={(bottom) => setPeople({ ...people, bottom })}
          />
          {!pairOk && (
            <p role="alert" className="text-sm text-amber-200">
              One person must speak Egyptian Arabic and the other English or French.
            </p>
          )}
          <EmergencyNotice />
          <div className="mt-auto flex flex-col gap-2 pb-4">
            <button
              type="button"
              disabled={!pairOk}
              onClick={() => {
                player.unlock();
                setStage('consent');
              }}
              className="rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 p-4 text-lg font-semibold disabled:opacity-40"
            >
              Continue
            </button>
            <a href="/" className="p-2 text-center text-sm text-white/50">
              Back to video call
            </a>
          </div>
        </div>
      </main>
    );
  }

  if (stage === 'consent') {
    return (
      <main className="flex h-dvh flex-col bg-[#05060f] text-white">
        {(['top', 'bottom'] as const).map((side) => (
          <section
            key={side}
            className={`flex flex-1 items-center justify-center p-6 ${side === 'top' ? 'rotate-180' : ''}`}
          >
            <p className="max-w-sm text-center text-lg leading-snug" dir="auto">
              {AI_DISCLOSURE[people[side].language]}
            </p>
          </section>
        ))}
        <div className="pb-safe flex gap-2 px-4">
          <button
            type="button"
            onClick={() => setStage('live')}
            className="flex-1 rounded-2xl bg-indigo-600 p-4 font-semibold"
          >
            We both agree · موافقين · D'accord
          </button>
          <a href="/" className="rounded-2xl bg-white/10 p-4">
            ✕
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-dvh flex-col bg-[#05060f] text-white">
      {(['top', 'bottom'] as const).map((side, i) => (
        <div
          key={side}
          className={`flex min-h-0 flex-1 flex-col ${i === 0 ? 'border-b border-white/15' : ''}`}
        >
          <Half
            side={side}
            me={people[side]}
            lines={lines}
            listening={listening === side}
            speech={speech}
            onSpeak={() => void speak(side)}
            onType={(t) => void translate(side, t)}
            onPlay={(l) => {
              update(l.id, { status: 'done' });
              player.play(l.audio);
            }}
          />
        </div>
      ))}
      {error && (
        <p className="bg-amber-400/15 px-3 py-1.5 text-center text-xs text-amber-100">{error}</p>
      )}
      <a href="/" className="pb-safe bg-black/40 py-1 text-center text-xs text-white/50">
        End face-to-face
      </a>
    </main>
  );
}
