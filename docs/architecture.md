# Architecture

> **Status:** only the "Today" section exists. Everything else in this document is **planned** and may change.

## Goal

Two people hold a video call on their phones in a mobile browser. One speaks Egyptian Arabic (`ar-EG`), the other English (`en-US`) or French (`fr-FR`). Each hears the other in their own language, with the original voice still audible but quieter underneath.

## Today

| Package   | Contents                                                              |
| --------- | --------------------------------------------------------------------- |
| `client/` | Vite + React + Tailwind page with a language picker (no behavior yet) |
| `server/` | Fastify: `GET /health`, and a `/ws` WebSocket that echoes messages    |
| `shared/` | zod schemas and types: supported languages, future signaling messages |

## 1. Call: WebRTC peer-to-peer (planned)

- Video and audio flow directly between the two phones (P2P).
- The server's `/ws` endpoint relays signaling only: join, offer, answer, ICE candidates, leave (schemas in `shared/src/signaling.ts`).
- When a direct connection fails (common on mobile networks), media is relayed through **Metered TURN** servers. The server requests TURN credentials using `METERED_API_KEY`, so the key never reaches the browser.

## 2. Translation pipeline, per utterance (planned)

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
3. **Internal reviewer**: compares source and translation for numbers and names, and checks ASR confidence. What happens on a failed check (retry, keep the original term, warn the user) is still to be decided.
4. **TTS**: Azure TTS speaks the reviewed translation.

## 3. Audio on the listener's phone (planned)

- **Ducking**: lower the remote person's original voice while the translated speech plays, then restore it.
- **AEC (acoustic echo cancellation)**: keep translated audio coming out of the phone's speaker from being picked up by its microphone and translated again (starting with `getUserMedia({ audio: { echoCancellation: true } })`).

## Secrets

- API keys live only in environment variables (`.env` locally, which is gitignored; `.env.example` lists the names).
- Keys are read by the server only and never shipped in the client bundle.

## Open questions

- Where ASR runs: stream audio phone -> server -> Azure, or the Azure Speech SDK in the browser with a short-lived token issued by the server.
- How the reviewer works: rules (numbers, names), a second model pass, or both.
- Target end-to-end latency per utterance.
