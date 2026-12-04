import {
  LANGUAGE_NATIVE_LABELS,
  LanguageSchema,
  NOT_FOR_EMERGENCIES,
  type Formality,
  type Gender,
  type Language,
  type Participant,
} from '@cyrkil/shared';
import { useState } from 'react';

const saved = (): Partial<Participant> => {
  try {
    return JSON.parse(localStorage.getItem('cyrkil-settings') ?? '{}') as Partial<Participant>;
  } catch {
    return {};
  }
};

export function EmergencyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <p
      role="note"
      className={
        compact
          ? 'text-center text-[11px] leading-snug text-amber-200/80'
          : 'rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900'
      }
    >
      <strong>Not for emergency calls.</strong>{' '}
      {NOT_FOR_EMERGENCIES.replace('Do not use it for emergency calls. ', '')}
    </p>
  );
}

export function Lobby(props: {
  invited: boolean;
  error: string | null;
  onStart: (p: Participant) => Promise<void>;
}) {
  const initial = saved();
  const [language, setLanguage] = useState<Language>(initial.language ?? 'ar-EG');
  const [gender, setGender] = useState<Gender>(initial.gender ?? 'male');
  const [formality, setFormality] = useState<Formality>(initial.formality ?? 'vous');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const p: Participant = { language, gender, formality };
    localStorage.setItem('cyrkil-settings', JSON.stringify(p));
    setBusy(true);
    await props.onStart(p);
    setBusy(false);
  }

  const option = (active: boolean) =>
    `flex-1 rounded-xl border p-3 text-center text-base ${active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-300 bg-white text-gray-800'}`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-6">
      <header className="pt-4">
        <h1 className="text-2xl font-semibold">CYRKIL Live Translation</h1>
        <p className="mt-1 text-gray-600">
          {props.invited
            ? "You've been invited to a translated video call."
            : 'Start a video call where each person speaks their own language.'}
        </p>
      </header>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-gray-700">I speak</legend>
        {LanguageSchema.options.map((code) => (
          <button
            key={code}
            type="button"
            className={option(language === code)}
            onClick={() => setLanguage(code)}
          >
            {LANGUAGE_NATIVE_LABELS[code]}
          </button>
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-gray-700">
          I am (so Arabic addressed to me uses the right grammar)
        </legend>
        <div className="flex gap-2">
          <button
            type="button"
            className={option(gender === 'male')}
            onClick={() => setGender('male')}
          >
            Male · راجل
          </button>
          <button
            type="button"
            className={option(gender === 'female')}
            onClick={() => setGender('female')}
          >
            Female · ست
          </button>
        </div>
      </fieldset>

      {language === 'fr-FR' && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-gray-700">On s'adresse à moi en…</legend>
          <div className="flex gap-2">
            <button
              type="button"
              className={option(formality === 'vous')}
              onClick={() => setFormality('vous')}
            >
              vous
            </button>
            <button
              type="button"
              className={option(formality === 'tu')}
              onClick={() => setFormality('tu')}
            >
              tu
            </button>
          </div>
        </fieldset>
      )}

      <EmergencyNotice />

      {props.error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{props.error}</p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={submit}
        className="rounded-xl bg-indigo-600 p-4 text-lg font-semibold text-white disabled:opacity-60"
      >
        {busy ? 'Starting…' : props.invited ? 'Join the call' : 'Start a call'}
      </button>
    </main>
  );
}
