import { useEffect, useState } from 'react';
import { loadGlossary, saveGlossary } from './GlossaryEditor.tsx';
import { Logo } from './Lobby.tsx';

interface ServerView {
  callOpen: boolean;
  peopleConnected: number;
  contextSentences: number;
  summaryOn: boolean;
  summarySentences: number;
  feedbackEntries: number;
  feedbackOnDisk: boolean;
}

export const LAST_ROOM_KEY = 'cyrkil-last-room';

type Status = 'never' | 'deleted' | 'memory' | 'kept';
const BADGE: Record<Status, { text: string; cls: string }> = {
  never: { text: 'Never stored', cls: 'bg-emerald-400/15 text-emerald-200' },
  deleted: { text: 'Deleted', cls: 'bg-emerald-400/15 text-emerald-200' },
  memory: { text: 'In memory now', cls: 'bg-amber-400/15 text-amber-200' },
  kept: { text: 'Kept', cls: 'bg-sky-400/15 text-sky-200' },
};

function Row(props: {
  title: string;
  status: Status;
  detail: string;
  action?: { label: string; run: () => void | Promise<void> };
}) {
  const b = BADGE[props.status];
  return (
    <li className="flex flex-col gap-1 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <div className="flex items-center gap-2">
        <span className="flex-1 text-sm font-medium">{props.title}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.cls}`}>
          {b.text}
        </span>
      </div>
      <p className="text-xs text-white/55">{props.detail}</p>
      {props.action && (
        <button
          type="button"
          onClick={() => void props.action!.run()}
          className="self-start rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-200 ring-1 ring-red-400/30"
        >
          {props.action.label}
        </button>
      )}
    </li>
  );
}

/**
 * Privacy dashboard: what was kept and what was deleted, for the last call
 * (asked live from the server, counts only) and on this phone, with delete
 * buttons for everything that is kept.
 */
export function PrivacyDashboard() {
  const [room, setRoom] = useState<string | null>(
    () => new URLSearchParams(location.search).get('room') ?? localStorage.getItem(LAST_ROOM_KEY),
  );
  const [server, setServer] = useState<ServerView | null>(null);
  const [tick, setTick] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [local, setLocal] = useState(() => ({
    settings: localStorage.getItem('cyrkil-settings') !== null,
    glossary: loadGlossary().length,
  }));

  useEffect(() => {
    if (!room) return;
    let gone = false;
    fetch(`/api/privacy?room=${encodeURIComponent(room)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: ServerView | null) => !gone && setServer(v))
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [room, tick]);

  const refreshLocal = () =>
    setLocal({
      settings: localStorage.getItem('cyrkil-settings') !== null,
      glossary: loadGlossary().length,
    });

  async function deleteFeedback() {
    if (!room) return;
    const res = await fetch(`/api/feedback?room=${encodeURIComponent(room)}`, {
      method: 'DELETE',
    });
    const { removed } = (await res.json()) as { removed: number };
    setMessage(`Deleted ${removed} feedback entr${removed === 1 ? 'y' : 'ies'} for this call.`);
    setTick((t) => t + 1);
  }

  const s = server;
  return (
    <main className="bg-app min-h-dvh text-white">
      <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5">
        <header className="flex items-center gap-3 pt-4">
          <Logo />
          <div>
            <p className="text-lg leading-tight font-semibold">Privacy dashboard</p>
            <p className="text-xs text-white/50">What was kept, and what was deleted</p>
          </div>
        </header>

        {message && (
          <p role="status" className="rounded-xl bg-emerald-400/15 p-3 text-sm text-emerald-100">
            {message}
          </p>
        )}

        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-white/50 uppercase">
            {room ? `Last call (${room})` : 'Calls'}
          </h2>
          <ul className="flex flex-col gap-2">
            <Row
              title="Your voice (audio)"
              status="never"
              detail="Streamed to Azure for speech recognition and voice, never recorded or saved by CYRKIL."
            />
            <Row
              title="Video"
              status="never"
              detail="Goes phone to phone (WebRTC). It does not pass through or get saved on our server."
            />
            <Row
              title="What was said (text and translations)"
              status={s?.contextSentences ? 'memory' : 'deleted'}
              detail={
                s?.contextSentences
                  ? `The call is still open: the last ${s.contextSentences} sentence(s) are in server memory as translation context. They are deleted when the call ends.`
                  : 'Only the last 6 sentences are kept, in memory, during the call. Deleted when the call ended. Never written to disk or logs.'
              }
            />
            <Row
              title="Call summary transcript"
              status={s?.summarySentences ? 'memory' : 'deleted'}
              detail={
                s?.summaryOn
                  ? `Both people agreed to a summary: ${s.summarySentences} sentence(s) in memory until the call ends.`
                  : 'Only kept if both people agree to a summary, and only until the call ends.'
              }
            />
            <Row
              title="Feedback you sent"
              status={s?.feedbackEntries ? 'kept' : 'deleted'}
              detail={
                s?.feedbackEntries
                  ? `${s.feedbackEntries} entry: rating, issue tags, optional comment, duration and number of sentences (no call content)${s.feedbackOnDisk ? ', saved in a file on the server' : ', in server memory'}.`
                  : 'No feedback is stored for this call.'
              }
              action={
                s?.feedbackEntries
                  ? { label: 'Delete my feedback', run: deleteFeedback }
                  : undefined
              }
            />
            <Row
              title="Delay measurements"
              status="kept"
              detail="Timings per stage (milliseconds) and the language pair, used for the latency report. No words, no audio."
            />
            <Row
              title="Server logs"
              status="kept"
              detail="Message ids, language pairs, timings and error codes only, never what was said."
            />
          </ul>
          {room && (
            <button
              type="button"
              onClick={() => setTick((t) => t + 1)}
              className="self-start text-xs text-indigo-300 underline"
            >
              Refresh
            </button>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-white/50 uppercase">
            On this phone
          </h2>
          <ul className="flex flex-col gap-2">
            <Row
              title="My settings (language, gender, options)"
              status={local.settings ? 'kept' : 'deleted'}
              detail="Saved in this browser so you don't pick them every time."
              action={
                local.settings
                  ? {
                      label: 'Delete',
                      run: () => {
                        localStorage.removeItem('cyrkil-settings');
                        refreshLocal();
                      },
                    }
                  : undefined
              }
            />
            <Row
              title="My glossary"
              status={local.glossary ? 'kept' : 'deleted'}
              detail={`${local.glossary} entr${local.glossary === 1 ? 'y' : 'ies'}, saved in this browser only. Sent with each call, never stored on the server.`}
              action={
                local.glossary
                  ? {
                      label: 'Delete',
                      run: () => {
                        saveGlossary([]);
                        refreshLocal();
                      },
                    }
                  : undefined
              }
            />
            <Row
              title="Last call link"
              status={room ? 'kept' : 'deleted'}
              detail="The id of your last call, so this page can show it."
              action={
                room
                  ? {
                      label: 'Forget',
                      run: () => {
                        localStorage.removeItem(LAST_ROOM_KEY);
                        setRoom(null);
                        setServer(null);
                      },
                    }
                  : undefined
              }
            />
          </ul>
        </section>

        <a href="/" className="mt-auto p-2 pb-4 text-center text-sm text-white/50">
          Back
        </a>
      </div>
    </main>
  );
}
