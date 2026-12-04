# Architecture

> **Status:** implemented as described below, except where marked _open_. See the README for run instructions and the turn-taking policy.

## Goal

Two people hold a video call on their phones in a mobile browser. One speaks Egyptian Arabic (`ar-EG`), the other English (`en-US`) or French (`fr-FR`). Each hears the other in their own language, with the original voice still audible but quieter underneath.

## Code map

| Path                     | Contents                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `shared/src/messages.ts` | zod schema for every client → server message, and the server → client message types                                       |
| `shared/src/strings.ts`  | "Please repeat", AI disclosure and automatic-translation note in each language                                            |
| `server/src/app.ts`      | HTTP routes (`/api/config`, `/api/speech-token`, `/api/ice-servers`, `/api/metrics`) and the `/ws` room/signaling handler |
| `server/src/pipeline/`   | Rooms, the per-utterance pipeline, reviewer, number parser, latency log                                                   |
| `server/src/providers/`  | Gemini translation (+ prompt), Azure TTS and token, Metered TURN, mock providers                                          |
| `client/src/call/`       | `CallSession` (WebRTC + socket + pipeline), Azure recogniser, translation player (queue + ducking), clock sync            |
| `client/src/components/` | Lobby, call screen, captions                                                                                              |

## 1. Call: WebRTC peer-to-peer

- Video and audio flow directly between the two phones (P2P).
- The server's `/ws` endpoint relays signaling only: join, offer, answer, ICE candidates, leave (schemas in `shared/src/signaling.ts`).
- When a direct connection fails (common on mobile networks), media is relayed through **Metered TURN** servers. The server requests TURN credentials using `METERED_API_KEY`, so the key never reaches the browser.

## 2. Translation pipeline, per utterance

Runs once per utterance (a phrase ending in a pause), in each direction:

```
speaker's mic
  -> 1. Azure Speech ASR        speech -> text (+ confidence), in the speaker's language
  -> 2. Gemini translation      text -> text, into the listener's language
  -> 3. Internal reviewer       checks numbers, names and confidence before speaking
  -> 4. Azure TTS               text -> speech, in a voice for the listener's language
  -> listener's speaker
```

1. **ASR**: Azure Speech recognizes the utterance and detects where it ends.
2. **Translation**: Gemini translates the text, including colloquial Egyptian Arabic.
3. **Internal reviewer**: compares source and translation for numbers and names, and checks ASR confidence. On a number or name mismatch, playback is held and the listener sees a warning with "Play anyway".
4. **TTS**: Azure TTS speaks the reviewed translation.

## 3. Audio on the listener's phone

- **Ducking**: lower the remote person's original voice while the translated speech plays, then restore it.
- **AEC (acoustic echo cancellation)**: keep translated audio coming out of the phone's speaker from being picked up by its microphone and translated again (starting with `getUserMedia({ audio: { echoCancellation: true } })`).

## Secrets

- API keys live only in environment variables (`.env` locally, which is gitignored; `.env.example` lists the names).
- Keys are read by the server only and never shipped in the client bundle.

## Decisions

- **ASR runs in the browser** with the Azure Speech SDK and a 10-minute token from `/api/speech-token`. This saves a server hop and gives Azure's VAD, end-of-utterance timing and confidence directly on the phone.
- **Reviewer:** rules in code. Numbers are compared deterministically (digits, Arabic-Indic digits, spoken Egyptian numbers, 12/24-hour clock). Names are checked against the list Gemini returns (source form must be in the original, target form in the translation). Low confidence (< 0.45) means "please repeat" without translating.
- **Latency target:** under 2000 ms on average from end of speech to start of translated audio, measured with server-aligned clocks.

## Open questions

- Whether a second model pass for meaning checks (reviewer case 4) fits in the latency budget.
- Streaming TTS (start playback before the whole clip is synthesized) if measurements show TTS dominates.
