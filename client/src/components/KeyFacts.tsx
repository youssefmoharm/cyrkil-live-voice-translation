import { useState } from 'react';
import type { CallState } from '../call/session.ts';
import { ChevronDownIcon, PinIcon } from './icons.tsx';
import { cx } from './ui.tsx';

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
        aria-controls="key-facts"
        onClick={() => setOpen(!open)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 text-xs font-medium text-fg transition-colors hover:border-line-strong"
      >
        <PinIcon className="h-3.5 w-3.5 text-muted" />
        Key facts
        <span className="rounded-md bg-accent px-1.5 text-[11px] leading-4 text-white tabular-nums">
          {facts.length}
        </span>
        <ChevronDownIcon
          className={cx('h-3.5 w-3.5 text-subtle transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <ul
          id="key-facts"
          className="animate-fade-up mt-2 flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-2.5"
        >
          {facts.map((f) => (
            <li
              key={f.translated}
              className={cx(
                'rounded-lg border px-2.5 py-1 text-sm',
                f.kind === 'number'
                  ? 'border-warn/25 bg-warn/[0.08] text-warn-text'
                  : 'border-sky-400/20 bg-sky-400/[0.07] text-info-text',
              )}
            >
              <span dir="auto" className="font-medium">
                {f.translated}
              </span>
              {f.original && (
                <span dir="auto" className="ml-1 text-xs opacity-75">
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
