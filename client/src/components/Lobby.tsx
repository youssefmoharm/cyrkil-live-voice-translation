import {
  type AccessMode,
  type CallMode,
  LANGUAGE_LABELS,
  LANGUAGE_NATIVE_LABELS,
  LanguageSchema,
  NOT_FOR_EMERGENCIES,
  type Formality,
  type Gender,
  type GlossaryEntry,
  type Language,
  type Participant,
} from '@cyrkil/shared';
import { useState } from 'react';
import { GlossaryEditor, loadGlossary, saveGlossary } from './GlossaryEditor.tsx';
import { CheckIcon, GlobeIcon } from './icons.tsx';

const saved = (): Partial<Participant> => {
  try {
    return JSON.parse(localStorage.getItem('cyrkil-settings') ?? '{}') as Partial<Participant>;
  } catch {
    return {};
  }
};

const FLAGS: Record<Language, string> = { 'ar-EG': '🇪🇬', 'en-US': '🇺🇸', 'fr-FR': '🇫🇷' };

export function EmergencyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <p
      role="note"
      className={
        compact
          ? 'text-center text-[10px] leading-snug text-amber-200/60'
          : 'flex gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100/90'
      }
    >
      {!compact && <span aria-hidden="true">⚠️</span>}
      <span>
        <strong className="text-amber-200">Not for emergency calls.</strong>{' '}
        {NOT_FOR_EMERGENCIES.replace('Do not use it for emergency calls. ', '')}
      </span>
    </p>
  );
}

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-16 w-16 text-3xl' : 'h-10 w-10 text-lg';
  return (
    <div
      className={`grid ${box} place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 font-bold text-white shadow-lg shadow-indigo-900/50`}
      aria-hidden="true"
    >
      C
    </div>
  );
}

function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-2xl bg-white/5 p-1 ring-1 ring-white/10">
      {props.options.map((o) => {
        const active = o.value === props.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => props.onChange(o.value)}
            className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active ? 'bg-white text-gray-900 shadow' : 'text-white/70 active:bg-white/10'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle(props: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full bg-white/15 p-0.5 transition peer-checked:bg-indigo-500 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300 [&>span]:transition peer-checked:[&>span]:translate-x-5"
      >
        <span className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium">{props.label}</span>
        <span className="text-xs text-white/45">{props.hint}</span>
      </span>
    </label>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <legend className="mb-2 text-xs font-semibold tracking-wider text-white/50 uppercase">
      {children}
    </legend>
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
  const [mode, setMode] = useState<CallMode>(initial.mode ?? 'standard');
  const [role, setRole] = useState<'agent' | 'customer'>(initial.role ?? 'customer');
  const [carryTone, setCarryTone] = useState(initial.carryTone ?? false);
  const [access, setAccess] = useState<AccessMode>(initial.access ?? 'standard');
  const [glossary, setGlossary] = useState<GlossaryEntry[]>(loadGlossary);
  const [busy, setBusy] = useState(false);

  function updateGlossary(list: GlossaryEntry[]) {
    setGlossary(list);
    saveGlossary(list);
  }

  async function submit() {
    const p: Participant = { language, gender, formality };
    if (access !== 'standard') p.access = access;
    if (carryTone) p.carryTone = true;
    if (mode !== 'standard') p.mode = mode;
    if (mode === 'customer-service') p.role = role;
    localStorage.setItem('cyrkil-settings', JSON.stringify(p));
    if (glossary.length) p.glossary = glossary;
    setBusy(true);
    await props.onStart(p);
    setBusy(false);
  }

  return (
    <main className="bg-app min-h-dvh text-white">
      <div className="pt-safe mx-auto flex min-h-dvh max-w-md flex-col px-5">
        <header className="flex items-center gap-3 pt-4">
          <Logo />
          <div>
            <p className="text-lg leading-tight font-semibold tracking-tight">CYRKIL</p>
            <p className="text-xs text-white/50">Live voice translation</p>
          </div>
        </header>

        <section className="animate-fade-up mt-8">
          {props.invited && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              You've been invited to a call
            </span>
          )}
          <h1 className="text-3xl leading-tight font-semibold tracking-tight">
            {props.invited ? 'Join the call in your own language' : 'Talk face to face,'}
            {!props.invited && (
              <span className="block bg-gradient-to-r from-indigo-300 to-sky-300 bg-clip-text text-transparent">
                each in your own language.
              </span>
            )}
          </h1>
          <p className="mt-2 text-sm text-white/60">
            A video call where everything you say is translated and spoken to the other person.
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-6 pb-40">
          <fieldset>
            <SectionLabel>I speak</SectionLabel>
            <div className="flex flex-col gap-2" role="radiogroup">
              {LanguageSchema.options.map((code) => {
                const active = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setLanguage(code)}
                    className={`flex items-center gap-3 rounded-2xl p-3.5 text-left ring-1 transition ${
                      active
                        ? 'bg-indigo-500/20 ring-2 ring-indigo-400'
                        : 'bg-white/5 ring-white/10 active:bg-white/10'
                    }`}
                  >
                    <span className="text-2xl" aria-hidden="true">
                      {FLAGS[code]}
                    </span>
                    <span className="flex-1">
                      <span className="block text-base font-medium" dir="auto">
                        {LANGUAGE_NATIVE_LABELS[code]}
                      </span>
                      <span className="block text-xs text-white/50">{LANGUAGE_LABELS[code]}</span>
                    </span>
                    <span
                      className={`grid h-6 w-6 place-items-center rounded-full transition ${
                        active ? 'bg-indigo-500 text-white' : 'ring-1 ring-white/25'
                      }`}
                    >
                      {active && <CheckIcon className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <SectionLabel>I am</SectionLabel>
            <Segmented
              value={gender}
              onChange={setGender}
              options={[
                { value: 'male', label: 'Male · راجل' },
                { value: 'female', label: 'Female · ست' },
              ]}
            />
            <p className="mt-1.5 text-xs text-white/40">
              So Arabic addressed to you uses the right grammar.
            </p>
          </fieldset>

          {language === 'fr-FR' && (
            <fieldset className="animate-fade-up">
              <SectionLabel>On s'adresse à moi en…</SectionLabel>
              <Segmented
                value={formality}
                onChange={setFormality}
                options={[
                  { value: 'vous', label: 'vous' },
                  { value: 'tu', label: 'tu' },
                ]}
              />
            </fieldset>
          )}

          <details className="group rounded-2xl bg-white/5 ring-1 ring-white/10">
            <summary className="flex cursor-pointer list-none items-center justify-between p-3.5 text-sm font-medium">
              <span>
                More options{' '}
                <span className="font-normal text-white/40">(optional, all off by default)</span>
              </span>
              <span className="text-white/40 transition group-open:rotate-180">▾</span>
            </summary>
            <div className="flex flex-col gap-5 px-3.5 pb-4">
              <fieldset className="min-w-0">
                <SectionLabel>Call type</SectionLabel>
                <Segmented
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: 'standard', label: 'Everyday' },
                    { value: 'appointment', label: 'Medical / admin' },
                    { value: 'customer-service', label: 'Customer service' },
                  ]}
                />
                {mode === 'customer-service' && (
                  <div className="animate-fade-up mt-2 flex flex-col gap-2">
                    <Segmented
                      value={role}
                      onChange={setRole}
                      options={[
                        { value: 'agent', label: "I'm the agent" },
                        { value: 'customer', label: "I'm the customer" },
                      ]}
                    />
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setRole('agent');
                          setLanguage('fr-FR');
                          setFormality('vous');
                        }}
                        className="flex-1 rounded-xl bg-white/5 px-2 py-2 ring-1 ring-white/10 active:bg-white/10"
                      >
                        🇫🇷 Preset: French agent
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRole('customer');
                          setLanguage('ar-EG');
                        }}
                        className="flex-1 rounded-xl bg-white/5 px-2 py-2 ring-1 ring-white/10 active:bg-white/10"
                      >
                        🇪🇬 Preset: Egyptian customer
                      </button>
                    </div>
                    <p className="text-xs text-white/45">
                      Polite register both ways, quick replies for the agent, and a button to hand
                      the call to a human interpreter.
                    </p>
                  </div>
                )}
                {mode === 'appointment' && (
                  <p className="mt-1.5 text-xs text-amber-200/80">
                    Appointment mode: clear warnings for both people, every translation marked as
                    automatic, and a button to ask for a human interpreter.
                  </p>
                )}
              </fieldset>

              <Toggle
                checked={carryTone}
                onChange={setCarryTone}
                label="Carry over my tone"
                hint="Questions, surprise and urgency are heard in the translated voice."
              />

              <fieldset className="min-w-0">
                <SectionLabel>Accessibility</SectionLabel>
                <Segmented
                  value={access}
                  onChange={setAccess}
                  options={[
                    { value: 'standard', label: 'Standard' },
                    { value: 'text-only', label: 'Text only' },
                    { value: 'audio-only', label: 'Audio only' },
                  ]}
                />
                <p className="mt-1.5 text-xs text-white/40">
                  {access === 'text-only'
                    ? 'For hearing loss: large captions and a vibration for each new one, no translated voice.'
                    : access === 'audio-only'
                      ? 'For low vision: no video, large buttons, and every translation is spoken, with a spoken warning when one needs checking.'
                      : 'Captions and translated voice (the normal call).'}
                </p>
              </fieldset>

              <fieldset className="min-w-0">
                <SectionLabel>
                  My glossary{glossary.length ? ` · ${glossary.length}` : ''}
                </SectionLabel>
                <GlossaryEditor value={glossary} onChange={updateGlossary} />
              </fieldset>
            </div>
          </details>

          {!props.invited && (
            <a
              href="/?mode=face"
              className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10 active:bg-white/10"
            >
              <span className="text-2xl" aria-hidden="true">
                📱
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium">Face-to-face mode</span>
                <span className="block text-xs text-white/50">
                  One phone on the table between two people
                </span>
              </span>
              <span className="text-white/40">›</span>
            </a>
          )}
          {!props.invited && (
            <a
              href="/?mode=voice"
              className="-mt-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10 active:bg-white/10"
            >
              <span className="text-2xl" aria-hidden="true">
                🎙️
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium">Translate a voice message</span>
                <span className="block text-xs text-white/50">
                  Record one, or upload a WhatsApp voice note
                </span>
              </span>
              <span className="text-white/40">›</span>
            </a>
          )}

          <EmergencyNotice />
          <a href="/?mode=privacy" className="-mt-3 text-center text-xs text-white/45 underline">
            🔒 Privacy dashboard: what is kept and what is deleted
          </a>
        </div>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 bg-gradient-to-t from-[#05060f] via-[#05060f]/95 to-transparent px-5 pt-8">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          {props.error && (
            <p
              role="alert"
              className="rounded-xl bg-red-500/15 p-3 text-sm text-red-200 ring-1 ring-red-400/30"
            >
              {props.error}
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={submit}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 p-4 text-lg font-semibold shadow-lg shadow-indigo-900/40 transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Starting…
              </>
            ) : (
              <>
                <GlobeIcon className="h-5 w-5" />
                {props.invited ? 'Join the call' : 'Start a call'}
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
