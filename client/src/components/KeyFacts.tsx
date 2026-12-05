import { useState } from 'react';
import type { CallState } from '../call/session.ts';

/**
 * Key facts card: every checked number, price, time, phone number, name and
 * address said in the call, pinned for both people. Collapsed until opened.
 */
export function KeyFacts({ facts }: { facts: CallState['facts'] }) {
  const [open, setOpen] = useState(false);
  if (facts.length === 0) return null;
  return (
    <div className="mb-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/15 active:bg-white/20"
      >
        📌 Key facts <span className="rounded-full bg-indigo-500 px-1.5">{facts.length}</span>
        <span className="text-white/40">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <ul className="animate-fade-up mt-2 flex flex-wrap gap-1.5 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10">
          {facts.map((f) => (
            <li
              key={f.translated}
              className={`rounded-xl px-2.5 py-1 text-sm ${f.kind === 'number' ? 'bg-amber-300/15 text-amber-100' : 'bg-sky-300/15 text-sky-100'}`}
            >
              <span dir="auto" className="font-semibold">
                {f.translated}
              </span>
              {f.original && (
                <span dir="auto" className="ml-1 text-xs opacity-70">
                  ({f.original})
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
