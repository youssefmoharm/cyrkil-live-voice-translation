import { LANGUAGE_LABELS } from '@cyrkil/shared';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CallSession, CallState } from '../call/session.ts';
import { Captions } from './Captions.tsx';
import { CallEnded, formatDuration } from './Feedback.tsx';
import {
  CamIcon,
  CamOffIcon,
  MicIcon,
  MicOffIcon,
  PhoneDownIcon,
  SendIcon,
  ShareIcon,
  UserIcon,
} from './icons.tsx';
import { KeyFacts } from './KeyFacts.tsx';
import { SummaryPanel } from './SummaryPanel.tsx';
import { EmergencyNotice } from './Lobby.tsx';

function Video(props: {
  stream: MediaStream | null;
  muted?: boolean;
  mirror?: boolean;
  className: string;
  onElement?: (el: HTMLVideoElement | null) => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [blocked, setBlocked] = useState(false);
  const { stream, onElement } = props;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    onElement?.(el);
    // Autoplay with sound can be refused; then ask for one tap.
    if (stream)
      el.play().then(
        () => setBlocked(false),
        () => setBlocked(true),
      );
  }, [stream, onElement]);

  return (
    <div className={`relative overflow-hidden ${props.className}`}>
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={props.muted}
        className={`h-full w-full object-cover ${props.mirror ? '-scale-x-100' : ''}`}
      />
      {blocked && (
        <button
          type="button"
          className="absolute inset-0 m-auto h-12 w-52 rounded-full bg-white/95 font-semibold text-gray-900 shadow-xl"
          onClick={() => ref.current?.play().then(() => setBlocked(false))}
        >
          🔊 Tap to turn on sound
        </button>
      )}
    </div>
  );
}

function ShareLink() {
  const [copied, setCopied] = useState(false);
  const url = location.href;
  async function share() {
    if (navigator.share) {
      await navigator
        .share({ title: 'CYRKIL call', text: 'Join my translated video call', url })
        .catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }
  return (
    <div className="animate-fade-up flex flex-col gap-3 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10">
      <div>
        <p className="font-semibold">Invite the other person</p>
        <p className="text-sm text-white/60">
          Send them this link. They open it on their phone and tap Join.
        </p>
      </div>
      <code className="truncate rounded-xl bg-black/40 px-3 py-2 text-xs text-white/70">{url}</code>
      <button
        type="button"
        onClick={share}
        className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3 font-semibold text-gray-900 transition active:scale-[0.98]"
      >
        <ShareIcon className="h-5 w-5" />
        {copied ? 'Link copied' : 'Share link'}
      </button>
    </div>
  );
}

function CallTimer({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="tabular-nums">
      {formatDuration(Math.max(0, Math.floor((now - since) / 1000)))}
    </span>
  );
}

function statusOf(s: CallState): { text: string; tone: 'ok' | 'wait' | 'bad' } {
  if (!s.online) return { text: 'Reconnecting…', tone: 'bad' };
  if (s.phase === 'connecting') return { text: 'Connecting…', tone: 'wait' };
  if (s.phase === 'waiting') return { text: 'Waiting for the other person', tone: 'wait' };
  if (s.phase === 'consent' && !s.disclosure)
    return { text: 'Waiting for the other person to accept', tone: 'wait' };
  if (s.rtc === 'connected') return { text: 'Connected', tone: 'ok' };
  if (s.rtc === 'failed' || s.rtc === 'disconnected')
    return { text: 'Video reconnecting…', tone: 'bad' };
  return { text: 'Connecting video…', tone: 'wait' };
}

const DOT = {
  ok: 'bg-emerald-400',
  wait: 'bg-amber-300 animate-pulse',
  bad: 'bg-red-400 animate-pulse',
};

function ControlButton(props: {
  label: string;
  ariaLabel?: string;
  onClick: () => void;
  danger?: boolean;
  off?: boolean;
  children: React.ReactNode;
}) {
  const color = props.danger
    ? 'bg-red-600 text-white shadow-lg shadow-red-900/40 w-16'
    : props.off
      ? 'bg-white text-gray-900 w-14'
      : 'bg-white/10 text-white ring-1 ring-white/10 w-14';
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.ariaLabel ?? props.label}
      className="flex flex-col items-center gap-1 text-[11px] text-white/60"
    >
      <span
        className={`grid h-14 ${color} place-items-center rounded-full transition active:scale-90`}
      >
        {props.children}
      </span>
      {props.label}
    </button>
  );
}

export function CallScreen({ session }: { session: CallSession }) {
  const s = useSyncExternalStore(session.subscribe, session.getState);
  const [typed, setTyped] = useState('');
  const setRemoteEl = useCallback(
    (el: HTMLVideoElement | null) => session.setRemoteElement(el),
    [session],
  );

  if (s.phase === 'ended' || s.phase === 'room-full') {
    return (
      <CallEnded
        reason={s.endedReason}
        summary={session.summary}
        onSubmit={(rating, issues, comment) => session.sendFeedback(rating, issues, comment)}
      />
    );
  }

  const status = statusOf(s);
  const hasRemoteVideo = !!s.remoteStream && s.rtc === 'connected';
  const access = session.access;
  const appointment = session.mode === 'appointment';
  const service = session.mode === 'customer-service';
  const quickReplies = session.quickReplies;

  return (
    <main className="flex h-dvh flex-col bg-[#05060f] text-white">
      {access === 'audio-only' && (
        // Screen readers announce call status changes (low-vision mode).
        <p className="sr-only" aria-live="polite">
          {status.text}
        </p>
      )}
      <section
        className={`relative ${access === 'audio-only' ? 'h-[16dvh]' : 'h-[40dvh]'} shrink-0 overflow-hidden rounded-b-3xl [clip-path:inset(0_round_0_0_1.5rem_1.5rem)] bg-gradient-to-b from-indigo-950 to-[#0b0d1f] shadow-2xl shadow-black/60`}
      >
        <Video stream={s.remoteStream} className="h-full w-full" onElement={setRemoteEl} />

        {!hasRemoteVideo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
            <span className="relative grid h-24 w-24 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
              <span className="absolute inset-0 animate-ping rounded-full bg-indigo-400/20" />
              <UserIcon className="h-10 w-10 text-white/60" />
            </span>
            <p className="pr-28 pl-6 text-sm text-white/70">
              {s.peer ? `${LANGUAGE_LABELS[s.peer.language]} speaker` : status.text}
            </p>
          </div>
        )}

        {/* Top bar: status, peer language, timer */}
        <div className="pt-safe absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pb-8">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="inline-flex max-w-full items-center gap-2 self-start rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium backdrop-blur">
              <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[status.tone]}`} />
              <span className="truncate">{status.text}</span>
            </span>
            {s.peer && (
              <span className="self-start rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/80 backdrop-blur">
                They speak {LANGUAGE_LABELS[s.peer.language]}
              </span>
            )}
          </div>
          {s.liveSince !== null && (
            <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <CallTimer since={s.liveSince} />
            </span>
          )}
        </div>

        {/* Self view (hidden in audio-only mode, where the video area is small) */}
        <div
          hidden={access === 'audio-only'}
          className="absolute right-3 bottom-3 h-32 w-24 overflow-hidden rounded-2xl bg-gray-800 shadow-xl ring-2 ring-white/20"
        >
          <Video stream={s.localStream} muted mirror className="h-full w-full" />
          {!s.camOn && (
            <div className="absolute inset-0 grid place-items-center bg-gray-800">
              <CamOffIcon className="h-6 w-6 text-white/50" />
            </div>
          )}
          {!s.micOn && (
            <span className="absolute bottom-1.5 left-1.5 grid h-6 w-6 place-items-center rounded-full bg-red-600">
              <MicOffIcon className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        {s.playing && (
          <button
            type="button"
            onClick={() => session.skipPlayback()}
            className="animate-fade-up absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-indigo-600 py-2 pr-4 pl-3 text-xs font-semibold shadow-lg shadow-indigo-900/50"
          >
            <span className="sound-bars">
              <span />
              <span />
              <span />
            </span>
            Translating · Tap to talk
          </button>
        )}
      </section>

      {s.notice && (
        <p className="animate-fade-up mx-3 mt-3 rounded-2xl bg-amber-400/15 px-4 py-2.5 text-sm text-amber-100 ring-1 ring-amber-400/25">
          {s.notice}
        </p>
      )}

      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-2">
        {appointment && s.phase !== 'consent' && (
          <div
            role="note"
            dir="auto"
            className="mb-3 rounded-2xl bg-amber-400/15 p-3 text-sm text-amber-100 ring-1 ring-amber-400/30"
          >
            <p className="mb-1 text-xs font-semibold tracking-wider text-amber-300 uppercase">
              ⚕ Medical / admin appointment
            </p>
            {session.appointmentWarning}
          </div>
        )}
        {s.interpreter && (
          <div
            role="status"
            className="animate-fade-up mb-3 rounded-2xl bg-sky-400/15 p-3 text-sm text-sky-100 ring-1 ring-sky-400/30"
          >
            <p className="font-semibold">
              {s.interpreter.byMe
                ? 'You asked for a human interpreter.'
                : 'The other person asked for a human interpreter.'}
            </p>
            {s.interpreter.contact ? (
              <p>
                Interpreter service:{' '}
                <a
                  className="font-semibold underline"
                  href={
                    /^https?:/.test(s.interpreter.contact)
                      ? s.interpreter.contact
                      : `tel:${s.interpreter.contact.replace(/[^+\d]/g, '')}`
                  }
                >
                  {s.interpreter.contact}
                </a>
              </p>
            ) : (
              <p className="text-sky-100/80">
                In the full service an on-call interpreter joins this call. This prototype has no
                interpreter service connected, so please pause on important points.
              </p>
            )}
          </div>
        )}
        {service && s.phase !== 'consent' && (
          <p className="mb-3 rounded-2xl bg-emerald-400/10 px-3 py-2 text-xs text-emerald-100 ring-1 ring-emerald-400/25">
            🎧 Customer service call ·{' '}
            {quickReplies.length ? 'you are the agent' : 'you are the customer'}
          </p>
        )}
        <KeyFacts facts={s.facts} />
        <SummaryPanel s={s} session={session} />
        {s.phase === 'waiting' && <ShareLink />}
        {s.phase === 'consent' && s.disclosure && (
          <div
            className="animate-fade-up mb-3 flex flex-col gap-3 rounded-3xl bg-white p-5 text-gray-900 shadow-xl"
            dir="auto"
          >
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              AI translation
            </p>
            <p className="text-lg leading-snug">{s.disclosure}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => session.answerConsent(true)}
                className="flex-1 rounded-2xl bg-indigo-600 p-3 font-semibold text-white transition active:scale-[0.98]"
              >
                OK · موافق · D'accord
              </button>
              <button
                type="button"
                onClick={() => session.answerConsent(false)}
                className="flex-1 rounded-2xl bg-gray-100 p-3 text-gray-700 transition active:scale-[0.98]"
              >
                Refuse · رفض · Refuser
              </button>
            </div>
          </div>
        )}
        {s.phase === 'live' && s.captions.length === 0 && !s.partial && (
          <div className="animate-fade-up flex flex-col items-center gap-1 py-8 text-center text-white/50">
            <MicIcon className="h-8 w-8 text-white/30" />
            <p className="text-sm">
              {s.speechMode === 'azure'
                ? 'Start talking. Captions appear here.'
                : 'Type a sentence below to translate it.'}
            </p>
          </div>
        )}
        <Captions
          large={access === 'text-only'}
          captions={s.captions}
          sensitiveNote={session.sensitiveNote}
          onPlayHeld={(id) => session.playHeld(id)}
        />
        {s.partial && (
          <div className="animate-fade-up mt-2 ml-auto flex max-w-[85%] items-center gap-2 rounded-2xl rounded-br-md bg-indigo-600/30 px-3 py-2 text-sm text-white/70 italic">
            <span dir="auto">{s.partial}</span>
            <span className="typing-dots shrink-0 not-italic">
              <span />
              <span />
              <span />
            </span>
          </div>
        )}
      </section>

      <footer
        className={`${access === 'audio-only' ? '[&_button>span]:h-20 [&_button>span]:w-20' : ''} pb-safe flex flex-col gap-3 border-t border-white/5 bg-black/30 px-3 pt-3 backdrop-blur`}
      >
        {s.phase === 'live' && quickReplies.length > 0 && (
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5" aria-label="Quick replies">
            {quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => session.sendTyped(q)}
                className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs ring-1 ring-white/15 active:bg-white/20"
                dir="auto"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        {s.phase === 'live' && (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) session.sendTyped(typed.trim());
              setTyped('');
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              dir="auto"
              enterKeyHint="send"
              placeholder={
                s.speechMode === 'azure' ? 'Speak, or type here' : 'Type a sentence to translate'
              }
              className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-3 text-base ring-1 ring-white/10 placeholder:text-white/40 focus:ring-2 focus:ring-indigo-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!typed.trim()}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-indigo-600 transition active:scale-90 disabled:bg-white/10 disabled:text-white/40"
            >
              <SendIcon className="h-5 w-5" />
            </button>
          </form>
        )}
        <div className="flex items-start justify-center gap-4">
          <ControlButton
            label={s.micOn ? 'Mute' : 'Unmute'}
            off={!s.micOn}
            onClick={() => session.toggleMic()}
          >
            {s.micOn ? <MicIcon /> : <MicOffIcon />}
          </ControlButton>
          <ControlButton
            label={s.camOn ? 'Camera' : 'Camera on'}
            off={!s.camOn}
            onClick={() => session.toggleCam()}
          >
            {s.camOn ? <CamIcon /> : <CamOffIcon />}
          </ControlButton>
          {s.phase === 'live' && (s.summary.state === 'off' || s.summary.state === 'declined') && (
            <ControlButton
              label="Summary"
              ariaLabel="Ask for a call summary"
              onClick={() => session.summaryConsent(true)}
            >
              <span className="text-2xl" aria-hidden="true">
                📝
              </span>
            </ControlButton>
          )}
          {(appointment || service) && s.phase === 'live' && (
            <ControlButton
              label={service ? 'Human' : 'Interpreter'}
              ariaLabel="Ask for a human interpreter"
              onClick={() => session.requestInterpreter()}
            >
              <span className="text-2xl" aria-hidden="true">
                🧑‍💼
              </span>
            </ControlButton>
          )}
          <ControlButton label="End" ariaLabel="End call" danger onClick={() => session.hangUp()}>
            <PhoneDownIcon className="h-7 w-7" />
          </ControlButton>
        </div>
        <EmergencyNotice compact />
      </footer>
    </main>
  );
}
