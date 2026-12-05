import { MAX_GLOSSARY_ENTRIES, type GlossaryEntry } from '@cyrkil/shared';
import { useState } from 'react';

const KEY = 'cyrkil-glossary';

/** The personal glossary lives on this phone only (localStorage). */
export function loadGlossary(): GlossaryEntry[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as GlossaryEntry[];
    return Array.isArray(list)
      ? list
          .filter((e) => typeof e?.term === 'string' && e.term.trim())
          .slice(0, MAX_GLOSSARY_ENTRIES)
      : [];
  } catch {
    return [];
  }
}

export function saveGlossary(list: GlossaryEntry[]): void {
  if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
  else localStorage.removeItem(KEY);
}

/**
 * Family names, company names and recurring terms. Each is kept exactly as
 * written, or always translated the way the user chose.
 */
export function GlossaryEditor(props: {
  value: GlossaryEntry[];
  onChange: (list: GlossaryEntry[]) => void;
}) {
  const [term, setTerm] = useState('');
  const [translation, setTranslation] = useState('');
  const full = props.value.length >= MAX_GLOSSARY_ENTRIES;

  function add() {
    const t = term.trim().slice(0, 60);
    if (!t || full) return;
    const next = [
      ...props.value.filter((e) => e.term !== t),
      { term: t, translation: translation.trim().slice(0, 60) },
    ];
    props.onChange(next);
    setTerm('');
    setTranslation('');
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-white/50">
        Names and words that must never be translated wrongly: family, company, products. Saved on
        this phone only.
      </p>
      {props.value.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="My glossary">
          {props.value.map((e) => (
            <li
              key={e.term}
              className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm ring-1 ring-white/10"
            >
              <span className="min-w-0 flex-1 truncate">
                <strong dir="auto">{e.term}</strong>
                <span className="text-white/50">
                  {' '}
                  → {e.translation ? <span dir="auto">{e.translation}</span> : 'kept as is'}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${e.term}`}
                onClick={() => props.onChange(props.value.filter((x) => x.term !== e.term))}
                className="rounded-full px-2 text-white/50 active:bg-white/10"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <div className="flex gap-2">
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            maxLength={60}
            dir="auto"
            placeholder="Name or term, e.g. Moharram"
            aria-label="Glossary term"
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-base ring-1 ring-white/10 placeholder:text-white/35 focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
          <input
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            maxLength={60}
            dir="auto"
            placeholder="Say it as (optional)"
            aria-label="Fixed translation (optional)"
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-base ring-1 ring-white/10 placeholder:text-white/35 focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!term.trim() || full}
          className="rounded-xl bg-white/10 py-2 text-sm font-medium ring-1 ring-white/15 active:bg-white/20 disabled:opacity-40"
        >
          {full ? `Glossary full (${MAX_GLOSSARY_ENTRIES})` : '+ Add to my glossary'}
        </button>
      </form>
    </div>
  );
}
