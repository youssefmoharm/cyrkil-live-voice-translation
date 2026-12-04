import { LANGUAGE_LABELS } from '@cyrkil/shared';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CallSession } from '../call/session.ts';
import { Captions } from './Captions.tsx';
import { EmergencyNotice } from './Lobby.tsx';

function Video(props: {
  stream: MediaStream | null;
  muted?: boolean;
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
        className="h-full w-full object-cover"
      />
      {blocked && (
        <button
          type="button"
          className="absolute inset-0 m-auto h-12 w-48 rounded-full bg-white/90 font-semibold text-gray-900"
          onClick={() => ref.current?.play().then(() => setBlocked(false))}
        >
          Tap to turn on sound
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
  }
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/10 p-4 text-center">
      <p>Send this link to the other person. They open it on their phone and tap Join.</p>
      <code className="break-all rounded bg-black/40 px-2 py-1 text-xs">{url}</code>
      <button
        type="button"
        onClick={share}
        className="rounded-full bg-white px-5 py-2 font-semibold text-gray-900"
      >
        {copied ? 'Link copied' : 'Share link'}
      </button>
    </div>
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
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gray-950 p-6 text-center text-white">
        <p className="text-xl">{s.endedReason}</p>
        <a href="/" className="rounded-full bg-white px-5 py-2 font-semibold text-gray-900">
          New call
        </a>
      </main>
    );
  }

  const status = !s.online
    ? 'Reconnecting…'
    : s.phase === 'connecting'
      ? 'Connecting…'
      : s.phase === 'waiting'
        ? 'Waiting for the other person'
        : s.phase === 'consent' && !s.disclosure
          ? 'Waiting for the other person to accept'
          : s.rtc === 'connected'
            ? 'Connected'
            : s.rtc === 'failed' || s.rtc === 'disconnected'
              ? 'Video reconnecting…'
              : 'Connecting video…';

  return (
    <main className="flex h-dvh flex-col bg-gray-950 text-white">
      <section className="relative h-[42dvh] shrink-0 bg-black">
        <Video
          stream={s.remoteStream}
          className="h-full w-full object-cover"
          onElement={setRemoteEl}
        />
        <Video
          stream={s.localStream}
          muted
          className="absolute! right-3 bottom-3 h-28 w-20 rounded-lg border border-white/30"
        />
        <div className="absolute top-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs">
          {status}
          {s.peer && ` · ${LANGUAGE_LABELS[s.peer.language]}`}
        </div>
        {s.playing && (
          <button
            type="button"
            onClick={() => session.skipPlayback()}
            className="absolute top-3 right-3 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold"
          >
            🔊 Translating… Skip to talk
          </button>
        )}
      </section>

      {s.notice && <p className="bg-amber-500/20 px-4 py-2 text-sm text-amber-100">{s.notice}</p>}

      <section className="min-h-0 flex-1 overflow-y-auto p-3">
        {s.phase === 'waiting' && <ShareLink />}
        {s.phase === 'consent' && s.disclosure && (
          <div
            className="mb-3 flex flex-col gap-3 rounded-2xl bg-white p-4 text-gray-900"
            dir="auto"
          >
            <p className="text-lg">{s.disclosure}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => session.answerConsent(true)}
                className="flex-1 rounded-xl bg-indigo-600 p-3 font-semibold text-white"
              >
                OK · موافق · D'accord
              </button>
              <button
                type="button"
                onClick={() => session.answerConsent(false)}
                className="flex-1 rounded-xl border border-gray-300 p-3"
              >
                Refuse · رفض · Refuser
              </button>
            </div>
          </div>
        )}
        <Captions
          captions={s.captions}
          sensitiveNote={session.sensitiveNote}
          onPlayHeld={(id) => session.playHeld(id)}
        />
        {s.partial && (
          <p className="mt-2 text-right text-sm text-white/50 italic" dir="auto">
            {s.partial}…
          </p>
        )}
      </section>

      <footer className="flex flex-col gap-2 border-t border-white/10 p-3">
        {s.phase === 'live' && (
          <form
            className="flex gap-2"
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
              placeholder={
                s.speechMode === 'azure' ? 'Speak, or type here' : 'Type a sentence to translate'
              }
              className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-base"
            />
            <button type="submit" className="rounded-full bg-white/20 px-4">
              Send
            </button>
          </form>
        )}
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => session.toggleMic()}
            className={`rounded-full px-4 py-3 ${s.micOn ? 'bg-white/15' : 'bg-red-600'}`}
          >
            {s.micOn ? 'Mute' : 'Unmute'}
          </button>
          <button
            type="button"
            onClick={() => session.toggleCam()}
            className={`rounded-full px-4 py-3 ${s.camOn ? 'bg-white/15' : 'bg-red-600'}`}
          >
            {s.camOn ? 'Camera off' : 'Camera on'}
          </button>
          <button
            type="button"
            onClick={() => session.hangUp()}
            className="rounded-full bg-red-600 px-5 py-3 font-semibold"
          >
            Hang up
          </button>
        </div>
        <EmergencyNotice compact />
      </footer>
    </main>
  );
}
