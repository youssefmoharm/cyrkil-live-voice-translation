import { LANGUAGE_LABELS, type Participant } from '@cyrkil/shared';
import { useState } from 'react';
import { CallSession } from './call/session.ts';
import { CallScreen } from './components/CallScreen.tsx';
import { FaceToFace } from './components/FaceToFace.tsx';
import { VoiceMessage } from './components/VoiceMessage.tsx';
import { LAST_ROOM_KEY, PrivacyDashboard } from './components/PrivacyDashboard.tsx';
import { Lobby } from './components/Lobby.tsx';

function roomFromUrl(): string | null {
  const room = new URLSearchParams(location.search).get('room');
  return room && /^[a-zA-Z0-9_-]{4,64}$/.test(room) ? room : null;
}

function newRoomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((b) => (b % 36).toString(36)).join('');
}

export function App() {
  const [session, setSession] = useState<CallSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const invitedRoom = roomFromUrl();

  async function start(participant: Participant) {
    setError(null);
    const roomId = invitedRoom ?? newRoomId();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        // Echo cancellation keeps translated audio from our own speaker out of
        // the mic (first defence against re-translating it).
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
    } catch {
      setError(
        window.isSecureContext
          ? 'Camera and microphone access was refused. Allow it in your browser settings and try again.'
          : 'Camera and microphone need HTTPS. Open this page through its https:// link.',
      );
      return;
    }
    if (!invitedRoom) history.replaceState(null, '', `?room=${roomId}`);
    localStorage.setItem(LAST_ROOM_KEY, roomId); // for the privacy dashboard
    setSession(
      new CallSession(roomId, participant, stream, (peerLanguage) => {
        // Back to the lobby, which now knows the other person's language.
        setSession(null);
        setError(
          `The other person speaks ${LANGUAGE_LABELS[peerLanguage]}. Choose a different language to join.`,
        );
      }),
    );
  }

  if (session) return <CallScreen session={session} />;
  const mode = new URLSearchParams(location.search).get('mode');
  if (mode === 'face') return <FaceToFace />;
  if (mode === 'voice') return <VoiceMessage />;
  if (mode === 'privacy') return <PrivacyDashboard />;
  return <Lobby invitedRoom={invitedRoom} error={error} onStart={start} />;
}
