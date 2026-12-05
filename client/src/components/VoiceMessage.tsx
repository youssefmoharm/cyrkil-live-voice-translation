import {
  AUTOMATIC_TRANSLATION_NOTE,
  isSupportedDirection,
  LANGUAGE_NATIVE_LABELS,
  LanguageSchema,
  type Gender,
  type Language,
  type ReviewWarning,
} from '@cyrkil/shared';
import { useEffect, useRef, useState } from 'react';
import { MicIcon } from './icons.tsx';
import { EmergencyNotice, Logo } from './Lobby.tsx';

interface Result {
  transcript: string;
  translation: string;
  warnings: ReviewWarning[];
  sensitive: boolean;
  audio: string | null;
}

const MAX_RECORD_MS = 2 * 60_000;

function LanguageRow(props: { value: Language; onChange: (l: Language) => void; label: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-semibold tracking-wider text-white/50 uppercase">
        {props.label}
      </legend>
      <div className="flex gap-1.5">
        {LanguageSchema.options.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={props.value === l}
            onClick={() => props.onChange(l)}
            className={`flex-1 rounded-xl px-2 py-2 text-sm ${props.value === l ? 'bg-white text-gray-900' : 'bg-white/5 text-white/70'}`}
            dir="auto"
          >
            {LANGUAGE_NATIVE_LABELS[l]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Translation of recorded voice messages: record one here or pick a file
 * (e.g. a WhatsApp voice note), then read the transcript and translation and
 * play the translated voice. Nothing is stored on the server.
 */
export function VoiceMessage() {
  const [source, setSource] = useState<Language>('ar-EG');
  const [target, setTarget] = useState<Language>('fr-FR');
  const [gender, setGender] = useState<Gender>('male');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef<number | null>(null);
  const ok = isSupportedDirection(source, target);

  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function send(blob: Blob) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const q = new URLSearchParams({
        source,
        target,
        speakerGender: gender,
        listenerGender: gender,
      });
      const res = await fetch(`/api/voice-message?${q}`, {
        method: 'POST',
        headers: { 'content-type': blob.type || 'audio/ogg' },
        body: blob,
      });
      const body = (await res.json()) as Result & { error?: string };
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleRecord() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        if (stopTimer.current !== null) clearTimeout(stopTimer.current);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        void send(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      stopTimer.current = window.setTimeout(() => rec.stop(), MAX_RECORD_MS);
    } catch {
      setError('Microphone access was refused.');
    }
  }

  return (
    <main className="bg-app min-h-dvh text-white">
      <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5">
        <header className="flex items-center gap-3 pt-4">
          <Logo />
          <div>
            <p className="text-lg leading-tight font-semibold">Voice message</p>
            <p className="text-xs text-white/50">Translate a recorded message</p>
          </div>
        </header>
        <LanguageRow label="Message is in" value={source} onChange={setSource} />
        <LanguageRow label="Translate to" value={target} onChange={setTarget} />
        <fieldset>
          <legend className="mb-1.5 text-xs font-semibold tracking-wider text-white/50 uppercase">
            Speaker (for Arabic grammar and the voice)
          </legend>
          <div className="flex gap-1.5">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={gender === g}
                onClick={() => setGender(g)}
                className={`flex-1 rounded-xl px-2 py-2 text-sm ${gender === g ? 'bg-white text-gray-900' : 'bg-white/5 text-white/70'}`}
              >
                {g === 'male' ? 'Male · راجل' : 'Female · ست'}
              </button>
            ))}
          </div>
        </fieldset>
        {!ok && (
          <p role="alert" className="text-sm text-amber-200">
            One side must be Egyptian Arabic and the other English or French.
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!ok || busy}
            onClick={() => void toggleRecord()}
            className={`flex flex-1 items-center justify-center gap-2 rounded-2xl p-4 font-semibold disabled:opacity-40 ${recording ? 'animate-pulse bg-red-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'}`}
          >
            <MicIcon className="h-5 w-5" />
            {recording ? 'Stop and translate' : 'Record'}
          </button>
          <label
            className={`flex flex-1 cursor-pointer items-center justify-center rounded-2xl bg-white/10 p-4 font-semibold ring-1 ring-white/15 ${!ok || busy || recording ? 'pointer-events-none opacity-40' : ''}`}
          >
            📎 Upload file
            <input
              type="file"
              accept="audio/*,.opus,.ogg,.m4a,.mp3,.wav,.webm"
              className="sr-only"
              aria-label="Upload a voice message"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void send(f);
              }}
            />
          </label>
        </div>
        <p className="-mt-3 text-xs text-white/40">
          Up to 2 minutes or 15 MB, e.g. a WhatsApp voice note. The audio is translated in memory
          and never stored.
        </p>

        {busy && (
          <p className="flex items-center gap-2 text-sm text-white/70">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Transcribing and translating…
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm text-red-200">
            {error}
          </p>
        )}
        {result && (
          <section className="animate-fade-up flex flex-col gap-3 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/50 uppercase">
                Transcript
              </p>
              <p dir="auto" className="text-sm text-white/80">
                {result.transcript}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/50 uppercase">
                Translation
              </p>
              <p dir="auto" className="text-lg leading-snug font-medium">
                {result.translation}
              </p>
            </div>
            {result.warnings.length > 0 && (
              <p className="rounded-xl bg-amber-400/20 p-2 text-xs text-amber-100">
                ⚠ Check before trusting this translation:{' '}
                {result.warnings.map((w) => w.detail).join(' ')}
              </p>
            )}
            {result.sensitive && (
              <p className="text-xs text-sky-200" dir="auto">
                ⓘ {AUTOMATIC_TRANSLATION_NOTE[target]}
              </p>
            )}
            {result.audio && (
              <>
                <audio
                  controls
                  autoPlay={result.warnings.length === 0}
                  src={`data:audio/mpeg;base64,${result.audio}`}
                  className="w-full"
                />
                <a
                  download="translated-message.mp3"
                  href={`data:audio/mpeg;base64,${result.audio}`}
                  className="text-center text-sm text-indigo-300 underline"
                >
                  Download translated voice (MP3)
                </a>
              </>
            )}
          </section>
        )}

        <EmergencyNotice />
        <a href="/" className="mt-auto p-2 pb-4 text-center text-sm text-white/50">
          Back to video call
        </a>
      </div>
    </main>
  );
}
