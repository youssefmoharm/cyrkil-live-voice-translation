# CYRKIL — Live Voice Translation

<p align="center">
  <strong>Real-time voice translation in video calls between Egyptian Arabic, American English and French.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Prototype-green?style=flat-square" alt="Status: Prototype" />
  <img src="https://img.shields.io/badge/Platform-Mobile%20Web-blue?style=flat-square" alt="Platform: Mobile Web" />
  <img src="https://img.shields.io/badge/AI-Live%20Voice%20Translation-purple?style=flat-square" alt="AI: Live Voice Translation" />
</p>

> [!IMPORTANT]
> This is a **working prototype**, built for the CYRKIL practical assignment (deadline 8 December 2026). The full call and translation pipeline is implemented and every assignment test sentence has been run through the real translator in all four directions (see [Test results](#10-testing--quality-assurance)). End-to-end latency on two phones is reported in [Latency results](#8-performance--latency-requirements). It is not a production service: see [Known Limitations](#17-known-limitations).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Product Vision](#3-product-vision)
4. [Supported Languages](#4-supported-languages)
5. [Core Features](#5-core-features)
6. [System Architecture](#6-system-architecture)
7. [Technology Stack](#7-technology-stack)
8. [Performance & Latency Requirements](#8-performance--latency-requirements)
9. [Egyptian Arabic Translation Quality](#9-egyptian-arabic-translation-quality)
10. [Testing & Quality Assurance](#10-testing--quality-assurance)
11. [Privacy & Security](#11-privacy--security)
12. [Proposed Project Structure](#12-proposed-project-structure)
13. [Development Roadmap](#13-development-roadmap)
14. [GitHub Development Workflow](#14-github-development-workflow)
15. [Installation & Setup](#15-installation--setup)
16. [Project Status](#16-project-status)
17. [Known Limitations](#17-known-limitations)
18. [Future Improvements](#18-future-improvements)
19. [Final Deliverables](#19-final-deliverables)

---

## 1. Project Overview

CYRKIL Live Voice Translation is a prototype of an AI-powered service that lets two people who speak different languages hold a natural conversation in a real-time video call between two phones.

Each participant speaks their own language. The other participant hears the translation in a natural synthesized voice, almost at the same moment, and sees live captions of both the original and the translated text.

The prototype focuses on three languages:

- Egyptian Arabic
- American English
- French

## 2. Problem Statement

Language barriers make real-time conversation difficult for people communicating across countries and cultures.

Traditional translation tools interrupt the conversation: users must stop speaking, type text, or wait for a result.

Live call translation services are now appearing on the market, but Egyptian Arabic is generally not supported. Written Modern Standard Arabic (MSA) is not what people speak on calls. Real Egyptian speech is full of colloquial expressions, sayings, and words mixed in from English and French.

CYRKIL addresses this gap by integrating voice translation that understands Egyptian Arabic as it is actually spoken directly into live video communication.

## 3. Product Vision

The goal is to make conversations between speakers of different languages feel as natural as conversations in a shared language.

The platform aims to provide:

- Natural, uninterrupted conversation.
- Low-latency translation.
- Context-aware understanding of Egyptian Arabic, including idioms and code-switching.
- Translations into Arabic in understandable Egyptian Arabic, not stiff MSA.
- Natural synthesized speech.
- Bidirectional communication.
- Reliable calls across different networks.
- Transparency and consent by design.

The full product vision (users, distribution routes, component placement, latency strategy, privacy, business model and expansion) is covered in a separate vision document (see [Final Deliverables](#19-final-deliverables)).

## 4. Supported Languages

At the start of each call, **each participant selects their own language**: Egyptian Arabic, American English or French.

The prototype must support four translation directions:

| # | Source Language | Target Language |
|---|---|---|
| 1 | Egyptian Arabic | American English |
| 2 | American English | Egyptian Arabic |
| 3 | Egyptian Arabic | French |
| 4 | French | Egyptian Arabic |

Language-specific requirements:

- **Egyptian Arabic output:** translations into Arabic must be in understandable Egyptian Arabic, not formal MSA.
- **Code-switching:** Egyptian Arabic speech that mixes in English or French words must be handled correctly.
- **Grammatical gender:** each user sets their gender in the settings so that Arabic addressed to them uses the correct grammatical forms.
- **French formality:** the Egyptian polite form *hadretak* maps to *vous*. Users can choose between *tu* and *vous*.

## 5. Core Features

All features below are **implemented** in the prototype. Where a feature has only been partly verified, [Project Status](#16-project-status) says so.

### 5.1 Real-Time Video Communication

- Two-participant video call between **two mobile devices**.
- Runs in the phone's mobile browser (no installation required).
- Language selection at the start of the call.
- Microphone and camera controls.
- Real-time connection status.
- WebRTC peer-to-peer connectivity for audio and video.
- STUN/TURN for NAT traversal, so the two phones can connect across different networks.

The call must work when the two phones are on **different networks**. The target network scenarios are:

| Scenario | Phone A | Phone B |
|---|---|---|
| 1 | Wi-Fi | Wi-Fi (different network) |
| 2 | Wi-Fi | Mobile data |
| 3 | Mobile data | Wi-Fi |
| 4 | Mobile data | Mobile data |

STUN lets each phone discover its public address. When a direct peer-to-peer path cannot be established (for example, behind symmetric NAT or restrictive carrier networks, which is common on mobile data), a TURN server relays the media. STUN is always on; TURN is used when `METERED_DOMAIN` and `METERED_API_KEY` are set.

The call must also stay up under street noise and a weak network, and translation must resume when the network recovers.

### 5.2 Bidirectional Voice Translation

- Automatic Speech Recognition (ASR).
- Context-aware Machine Translation (MT).
- Natural Text-to-Speech (TTS).
- Translation in both directions at the same time.
- Live captions showing the **original text and the translated text**.

### 5.3 Egyptian Arabic Intelligence

- Recognition of spoken Egyptian Arabic, not only MSA.
- Expressions and sayings translated **by meaning, not word for word**. For example, *"hamoot men el-dehk"* means "I'm dying of laughter" and has nothing to do with death.
- Arabic mixed with English or French in the same sentence, for example *"hab'atlak el-location 'ala el-WhatsApp"* ("I'll send you the location on WhatsApp").
- Numbers, prices, dates and times carried over **exactly**. For example, *"miteen w khamseen"* (250) must not become *"miteen w khamastashar"* (215).
- Names and addresses kept as they are and **not translated**.
- Politeness and gender handled as described in [Supported Languages](#4-supported-languages).

### 5.4 Internal Translation Reviewer

The Internal Translation Reviewer is a validation layer that runs **after translation and before the translated audio is played**. Different failure types trigger different responses:

| # | Scenario | Detection | Expected Behavior |
|---|---|---|---|
| 1 | **Low ASR confidence** | Recognition confidence below a defined threshold | Do not translate or guess. Say "please repeat" **in the speaker's language**. |
| 2 | **Number or numerical-value mismatch** | Numbers, prices, dates or times in the source differ from those in the translation | Hold playback. Show a warning and request confirmation before the translation is delivered. |
| 3 | **Proper-name or address mismatch** | A name or address in the source is missing, altered or translated in the output | Hold playback. Show a warning and request confirmation before the translation is delivered. |
| 4 | **Important translation inconsistency** | Other significant meaning mismatches between source and translation (method to be defined during implementation) | Request clarification or confirmation where appropriate. |
| 5 | **Sensitive content** | Medical, legal or financial terms detected | Deliver the translation, and show **both participants** a note that the translation is automatic. |

```mermaid
flowchart TD
    A[Speech segment ends] --> B[ASR]
    B --> C{ASR confidence<br/>above threshold?}
    C -- No --> R[Say 'please repeat'<br/>in speaker's language]
    C -- Yes --> D[Machine Translation]
    D --> E{Numbers, names and<br/>addresses match?}
    E -- No --> W[Hold playback<br/>Show warning and<br/>request confirmation]
    W -- Confirmed --> F
    E -- Yes --> F{Sensitive content?<br/>medical / legal / financial}
    F -- Yes --> N[Show 'automatic translation'<br/>note to both participants]
    N --> T[TTS and playback]
    F -- No --> T
```

### 5.5 Audio Management

Audio management is essential for a natural conversation. Two mechanisms are often confused but solve **different problems**:

| Mechanism | Problem it solves | How |
|---|---|---|
| **Acoustic Echo Cancellation (AEC)** | Audio coming out of the phone's speaker, including translated speech, is picked up by the microphone and sent back as echo, or translated again | Removes the device's own speaker output from the microphone signal before it is sent or processed |
| **Original Voice Ducking** | The original speaker's voice and the translated voice compete for the listener's attention | Temporarily lowers the volume of the original audio stream while translated audio is playing, then restores it |

AEC is a capture-side mechanism on the speaking device. Ducking is a playback-side mechanism on the listening device. They are not interchangeable, and both are required.

Additional audio mechanisms:

- **Feedback-loop prevention:** translated audio played on a device must never be re-captured and translated again. AEC is the first line of defence. The pipeline will also be designed to ignore the device's own TTS output.
- **Voice Activity Detection (VAD):** detects the start and end of each utterance. The end of an utterance triggers translation and is the starting point for latency measurement.
- **Audio synchronization:** translated audio and captions are delivered in the order the utterances were spoken.
- **Turn-taking:** defined, sensible behavior when both participants speak at once, or when one participant interrupts a translation that is still playing.
- **Overlap prevention:** translated audio segments are not played on top of each other.

### 5.6 Consent & Privacy

- At the start of the call, the other participant hears, **in their own language**, that the call is translated by AI, and can refuse.
- No audio or text is kept after the call unless **both participants** explicitly agree.
- Full requirements are listed in [Privacy & Security](#11-privacy--security).

### 5.7 Optional additions

The task's "additions you may propose", built on top of the core call. Each one is **off by default or on its own screen**, so a normal call, its delay and the reviewer are unchanged. Turn them on in the lobby under **More options**, or open their screens from the lobby. How to test each one by hand: [docs/additions.md](docs/additions.md).

| Addition | Where | What it does |
|---|---|---|
| Personal glossary | More options → My glossary | Names and recurring terms are always rendered as you chose. The reviewer holds a translation that breaks one, and the recogniser gets them as hints. Saved on the phone only. |
| Text-only / audio-only | More options → Accessibility | Text only (hearing loss): large captions, vibration, no voice (no TTS cost or delay). Audio only (low vision): large buttons, and a held translation is spoken with a warning in front of it. |
| Tone carry-over | More options → Carry over my tone | Questions, surprise and urgency are detected by rules (ar/en/fr) and given to the voice as SSML prosody. No extra model call. |
| Medical / admin mode | More options → Call type | A spoken and written appointment warning, every line marked as automatic, and an **Interpreter** button (`HUMAN_INTERPRETER_CONTACT`). |
| Customer service mode | More options → Call type | French agent with an Egyptian customer (presets): polite register, quick replies for the agent, and a hand-over to a human. |
| Key facts card (our idea) | In the call, 📌 | Every *checked* number, price, time, phone number, name and address stays pinned for both people. |
| Face-to-face mode | Lobby → Face-to-face (`/?mode=face`) | One phone on the table with a split screen. The top half is turned to face the other person. |
| Voice messages | Lobby → Voice message (`/?mode=voice`) | Record, or upload a WhatsApp voice note. You get a Whisper transcript (Groq), the translation and the translated voice. The audio is never stored. |
| Call summary | In the call, 📝 | Only after **both** agree. Each person gets bullet points in their own language. Kept in memory until someone hangs up. |
| Privacy dashboard | Lobby / end screen (`/?mode=privacy`) | Shows live what the server holds for the call (counts only), with delete buttons for feedback and for the data on the phone. |

---

## 6. System Architecture

The system is organized into two **separate processing paths**:

1. **Real-time video communication path:** audio and video travel between the two phones over WebRTC. Signaling is handled by the backend. STUN/TURN provides NAT traversal.
2. **AI translation path:** each participant's speech is sent to the backend pipeline (ASR → MT → Internal Reviewer → TTS). Translated audio and captions are sent to the other participant.

```mermaid
flowchart LR
    subgraph A["Phone A (mobile browser)"]
        FA["Frontend<br/>call UI · captions · settings"]
        MA["Media<br/>mic · camera · AEC · ducking"]
    end

    subgraph B["Phone B (mobile browser)"]
        FB["Frontend<br/>call UI · captions · settings"]
        MB["Media<br/>mic · camera · AEC · ducking"]
    end

    subgraph S["Backend (Node.js)"]
        SIG["Signaling<br/>(WebSocket)"]
        subgraph P["AI translation pipeline"]
            ASR["ASR"] --> MT["Translation"] --> REV["Internal Reviewer"] --> TTS["TTS"]
        end
    end

    NAT["STUN / TURN"]

    MA <== "WebRTC audio + video (path 1)" ==> MB
    MA -.- NAT
    MB -.- NAT
    FA <-- "session setup" --> SIG
    FB <-- "session setup" --> SIG
    MA -- "speech audio (path 2)" --> ASR
    TTS -- "translated audio + captions" --> FB
```

*Only the A → B translation direction is drawn. The B → A direction is symmetrical.*

### Why the two paths are separated

- The video call must not depend on the translation pipeline. If an AI service is slow or temporarily unavailable, the participants can still see and hear each other.
- Network or provider delays in the translation path do not freeze or drop the video.
- Each path can be monitored, measured and optimized independently.

### Component Responsibilities

| Component | Responsibilities |
|---|---|
| **Frontend** | Video call interface, language selection, settings (gender, *tu*/*vous*), microphone and camera controls, live captions, translated audio playback with ducking, consent prompts, connection status |
| **Backend** | Call session management, WebRTC signaling over WebSocket, audio stream handling, AI service integration, Internal Reviewer, error handling and reconnection |
| **AI translation pipeline** | Speech recognition, translation routed by each participant's selected language, internal review, natural voice generation, delivery of translated audio and captions |

### Translation Flow

```mermaid
flowchart TD
    A["Participant A speaks"] --> V["VAD detects end of utterance"]
    V --> ASR["Speech Recognition"]
    ASR --> MT["Translation"]
    MT --> REV["Internal Reviewer"]
    REV -- "Valid" --> TTS["Text-to-Speech"]
    REV -- "Low confidence" --> PR["'Please repeat'<br/>to Participant A"]
    REV -- "Mismatch" --> CF["Warning and confirmation"]
    TTS --> B["Participant B hears translation<br/>(original voice ducked)"]
    MT --> CAP["Captions: original + translated"]
```

---

## 7. Technology Stack

Technology selection will prioritize Egyptian Arabic support, latency, integration complexity and delivery time.

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS | One mobile web app for iOS Safari and Android Chrome |
| Backend | Node.js 22, Fastify, WebSocket | Signaling and the translation pipeline on one small server |
| Video Communication | WebRTC peer-to-peer | Media goes phone to phone, independent of the AI path |
| NAT Traversal | Google STUN, Metered TURN (optional) | TURN is needed on many mobile-data networks; the key stays on the server |
| Speech Recognition | Azure Speech SDK, **in the browser** (`ar-EG`, `en-US`, `fr-FR`) | Has an Egyptian Arabic model, built-in end-of-speech detection (VAD), confidence scores, and streams from the phone directly, which saves a hop. The browser only gets a 10-minute token |
| Translation | Groq (`openai/gpt-oss-120b` with low reasoning since the latency work; `llama-3.3-70b-versatile` before; `GROQ_MODEL` to change), with Google Gemini (`gemini-3.6-flash`, minimal thinking) as automatic fallback | An LLM is needed for Egyptian idioms, code-switching, gender and *tu/vous*. Groq was made the default because its free tier is fast and generous; Gemini takes over if Groq fails or is rate limited (`TRANSLATION_PROVIDER` picks which one goes first). Each sentence is sent with the last 6 sentences of the call (context) and the recogniser's other guesses, so misheard or cut-off words can be corrected. Returns JSON with the names it kept and a sensitive-content flag |
| Internal Reviewer | Rules in code (`server/src/pipeline/reviewer.ts`) | Numbers are checked deterministically, including spoken Egyptian numbers (*miteen w khamseen* = 250) |
| Voice Generation | Azure neural TTS (`ar-EG-Salma/Shakir`, `en-US-Ava/Andrew`, `fr-FR-Denise/Henri`) | Natural Egyptian Arabic voices; the voice matches the speaker's gender |
| Version Control | Git, GitHub | |

**Why a mobile web app:** one link opens the prototype on any phone, nothing needs to be installed, and Android and iOS are covered by a single codebase.

Without keys the server runs in **mock mode**: translation is faked (`[fr-FR] original text`), there is no audio, and you type instead of speaking. Everything else (call, captions, reviewer, consent, latency log) works, so the app can be developed and demonstrated offline.

### How an utterance flows

1. The phone's mic stream (with echo cancellation) feeds WebRTC **and** the Azure recogniser.
2. Azure detects the end of the sentence (400 ms of silence by default, `SPEECH_SILENCE_MS`) and returns the final text, its other guesses and a confidence score. Phrase lists help with mixed-in English/French words, Egyptian places and names.
3. The phone sends `{text, confidence, speechEndedAt}` to the server over the WebSocket.
4. Confidence below `MIN_ASR_CONFIDENCE` (0.45): the server answers "please repeat" in the speaker's language and translates nothing.
5. The LLM (Groq, or Gemini as fallback) translates; the reviewer checks numbers and names; Azure TTS synthesizes the translation.
6. The listener's phone plays the audio (ducking the original voice) and shows both texts. If the reviewer found a mismatch, playback is held and the listener sees a warning with **Play anyway**.

### Turn-taking policy

- Translations are queued per phone and **never overlap**; they play in the order they were spoken, even if a later one was translated faster.
- While a translation is playing on a phone, speech picked up by that phone's mic is **not translated** (it is most likely the speaker's own echo). The caption shows it greyed out as "not sent".
- To interrupt, tap **Skip to talk**: playback stops at once and the next sentence is translated.
- If both people speak at once, both sentences are translated; each phone plays the other person's sentence when it arrives.

---

## 8. Performance & Latency Requirements

Low latency is critical to a natural conversation.

**Primary requirement:** average end-to-end translation latency **below 2 seconds (2000 ms)**.

### Measurement Methodology

| Item | Definition |
|---|---|
| **Start point** | End of the original speaker's utterance (as detected by VAD) |
| **End point** | Start of translated audio playback on the receiving participant's device |
| **Unit** | Milliseconds (ms) |
| **Statistics** | Number of samples, mean, median, P90 |
| **Recorded per sample** | Language direction, network condition (see [network scenarios](#51-real-time-video-communication)) |

- **P90** is the 90th percentile: 90% of measured results are at or below this value. It represents the "worst 10%" of measurements.
- Each translation direction is tested **independently**, under **comparable conditions** (same devices, network scenario and type of test sentences).
- Measurements will be collected from timestamped logs, without recording call content.

### Latency results (two phones)

Measured on a real call between two phones with `GET /api/metrics`, from the end of the speaker's sentence to the start of translated audio on the other phone.

**First measurement, before optimisation.** Date: 5 December 2026. Phone A and Phone B: `<model, Wi-Fi / mobile data>`. Server: the author's PC behind a Cloudflare tunnel. Arabic ↔ English only; Arabic ↔ French not measured yet.

| Language Direction | Samples | Mean (ms) | Median (ms) | P90, worst 10% (ms) | Target |
|---|---:|---:|---:|---:|---|
| Egyptian Arabic → English | 18 | 3579 | 3449 | 4480 | < 2000 ms average |
| English → Egyptian Arabic | 4 | 2702 | 2599 | 3450 | < 2000 ms average |
| Egyptian Arabic → French | not yet measured | | | | < 2000 ms average |
| French → Egyptian Arabic | not yet measured | | | | < 2000 ms average |
| **All measured directions** | 22 | 3420 | 3447 | 4467 | < 2000 ms average |

**Result:** the first call is **above the 2-second target** (about 3.4 s on average). The work to bring it down is tracked in the next section and in the commit history.

**Second measurement, after the first optimisation** (clock fix, warm connections, 500 ms pause; see [How latency is kept down](#how-latency-is-kept-down)). Same day, same setup. Arabic → English only.

| Language Direction | Samples | Mean (ms) | Median (ms) | P90, worst 10% (ms) | Target |
|---|---:|---:|---:|---:|---|
| Egyptian Arabic → English | 18 | 2561 | 2411 | 3696 | < 2000 ms average |

**Result:** about 1 s faster than the first call (mean 3579 → 2561 ms), still **above the 2-second target**. 4 of 18 sentences were under 2 s. Translation and text-to-speech are now the largest stages, so the next change streams the translated voice (see below).

**Third measurement, with the streamed voice** (see [How latency is kept down](#how-latency-is-kept-down)). Same day, same setup, two calls on this version. All four directions measured; French with only 2 samples each.

| Language Direction | Samples | Mean (ms) | Median (ms) | P90, worst 10% (ms) | Target |
|---|---:|---:|---:|---:|---|
| Egyptian Arabic → English | 6 | 2071 | 1970 | 2505 | < 2000 ms average |
| English → Egyptian Arabic | 25 | 1741 | 1638 | 2481 | < 2000 ms average |
| Egyptian Arabic → French | 2 | 1999 | 1999 | 2354 | < 2000 ms average |
| French → Egyptian Arabic | 2 | 1911 | 1911 | 2098 | < 2000 ms average |
| **All directions** | 35 | 1822 | 1724 | 2481 | < 2000 ms average |

**Result, with a correction:** as measured, the average is 1822 ms (25 of 35 sentences under 2 s). **These totals are too low.** The speech-recognition stage read a median of 3 to 7 ms, which is impossible: Azure only finalises a sentence after 500 ms of silence. The clock fix used in the 2nd and 3rd calls timed the end of speech from interim results, which arrive a few hundred ms late, so it hid most of that wait. Replacing the measured recognition stage with the 500 ms pause gives an estimated **≈ 2.2 s for English → Arabic, ≈ 2.5 s for Arabic → English, ≈ 2.3 to 2.4 s for the two French directions (2 samples each), and ≈ 2.7 s for the 2nd call**. So the target is **not yet met**. The timing is fixed again in the code (see the clock-fix note below), and the next call will measure it directly.

### Where the time goes

Per-stage medians, also from `/api/metrics`:

| Processing Stage | 1st call, Arabic → English (ms) | 1st call, English → Arabic (ms) | 2nd call, Arabic → English (ms) | 3rd (streamed voice), English → Arabic (ms) | 3rd (streamed voice), Arabic → English (ms) |
|---|---:|---:|---:|---:|---:|
| Speech recognition final result (`asrMs`, after the silence wait) | 1519 | 331 | 263 | 3 | 7 |
| Phone → server (`uplinkMs`) | 117 | 121 | 129 | 107 | 110 |
| Translation, LLM (`translateMs`) | 1003 | 1031 | 775 | 846 | 1144 |
| Internal Review (`reviewMs`) | 0 | 0 | 0 | 0 | 0 |
| Text-to-Speech (`ttsMs`; from the 3rd call, time to the first audio piece) | 646 | 790 | 740 | 458 | 690 |
| Server → listener's phone and playback start (`deliveryMs`) | 248 | 129 | 253 | 135 | 122 |
| **Total End-to-End** | **3449** | **2599** | **2411** | **1638** | **1970** |

What this first measurement shows:

- **Speech recognition time grew during the call** on the Arabic phone, from about 0.7 s at the start of a call to 2.6 s after a few minutes. A real delay does not grow like that, so this points to the way the end of speech was timed (from the recogniser's audio clock, which drifts from the phone's real clock), not to slower recognition. At the start of each call, before the drift builds up, the stage was about 0.7 s.
- **Translation (about 1 s) and text-to-speech (about 0.65 to 0.8 s)** are the two largest real stages.
- The internal reviewer adds nothing measurable (0 ms), so accuracy checks on numbers, names and addresses cost no time.

For reference, the translation step alone, measured in the offline test-sentence run (35 requests through Groq, paced for the free tier), had a **median of 1.15 s**, a P90 of 3.3 s, and a range of 0.6 to 4.4 s. Most requests took 0.7 to 3 s; the slow ones were the free tier queueing requests, not the length of the sentence. See [Test results](#test-sentence-results).

### How latency is kept down

- Speech recognition streams from the phone straight to Azure, so the server only receives text.
- The silence that ends a sentence is 400 ms by default (700 ms in the first measurement, 500 ms in the 2nd and 3rd) and can be lowered with `SPEECH_SILENCE_MS`.
- Groq was chosen as the translator for its fast inference; a short prompt and JSON output keep responses small.
- The internal reviewer is plain code, not a second model call, so it adds almost nothing.
- **Clock fix for the recognition stage.** The speech SDK's audio clock drifts by about 1% from the phone's real clock, which made the recognition stage look longer and longer during a call. The first fix (2nd and 3rd calls) re-anchored every sentence on its interim results, but those arrive a few hundred ms late, so the stage read too low (near 0). The current fix keeps the session's own clock and only corrects it for the *change* in interim-result timing over the call, so the constant delay cancels out. In a simulation with 1% drift it reads up to about 0.2 s high (the safe direction), never low.
- **Connections kept warm.** All calls to Groq, Gemini and Azure text-to-speech share one keep-alive connection pool (60 s idle instead of Node's default 4 s), and the server re-opens them every 25 s while anyone is in a call, so a sentence does not pay for a new TLS handshake.
- **Shorter end-of-speech pause:** 400 ms by default (700 ms in the first call, 500 ms in the 2nd and 3rd).
- **Faster translation model:** Groq `openai/gpt-oss-120b` (about 500 tokens/s on Groq's model page, against 280 for `llama-3.3-70b-versatile`), with low reasoning effort. It must pass the assignment test sentences (`npm run check:sentences`) before a demo; `GROQ_MODEL=llama-3.3-70b-versatile` switches back.
- **Fast fallback on rate limits.** On Groq's free tier the faster model can answer HTTP 429 (too many requests). The server then skips it for the time Groq asks (10 s if not given) and uses `llama-3.3-70b-versatile` at once, which has its own limits, and Gemini after that. A rate limit costs one quick refused request, not a wait (`GROQ_FALLBACK_MODEL` changes or turns off the second model).
- **Streamed voice.** The translated voice is sent to the listener's phone in pieces as Azure produces it, and plays from the first piece (MediaSource), instead of waiting for the whole MP3. From this change on, `ttsMs` is the time to the first audio piece. Phones without MediaSource for MP3 collect the pieces and play them as one file, as before. Translations the reviewer holds back are still synthesized in full, so "Play anyway" stays instant.
- The next step, listed in the vision document, is streaming translation while the speaker is still talking.

---

## 9. Egyptian Arabic Translation Quality

Egyptian Arabic is challenging because colloquial speech often differs significantly from literal MSA translations.

The test strategy covers:

| Category | What the Translation Must Preserve |
|---|---|
| Greetings | Friendly, informal tone (not literal titles) |
| Idioms and sayings | Meaning, not literal words |
| Numbers and prices | Exact values (e.g. 250 vs. 215) |
| Phone numbers | Every digit, in order |
| Dates and times | Exact day and time |
| Names | Unchanged and untranslated |
| Addresses | Unchanged and untranslated |
| Code-switching | Correct handling of English or French words inside Arabic speech |
| Gender | Correct Arabic grammatical forms for the addressed user |
| French formality | Correct *tu*/*vous* usage, *hadretak* → *vous* |
| Sensitive content | Meaning, plus the "automatic translation" note |
| Network or repeat requests | Request to repeat recognized as such |

Results will be reported in a **test-sentence results table** covering both directions for each language pair, including sentences that were translated incorrectly.

---

## 10. Testing & Quality Assurance

The prototype will be evaluated with functional, integration and real-world tests on two phones.

| Area | What Is Tested |
|---|---|
| **Functional** | Call setup, language selection, bidirectional translation, live captions, translated audio playback, consent prompt |
| **Translation** | All four directions, Egyptian Arabic output quality, numbers and names, idioms, code-switching, gender, *tu*/*vous* |
| **Internal Reviewer** | Low-confidence "please repeat", number and name mismatch warnings, sensitive-content notes |
| **Audio** | AEC and no re-translation of played audio, ducking, synchronization, turn-taking, interruptions, overlap prevention |
| **Performance** | End-to-end latency per direction, per-stage latency, behavior on a weak network |
| **Resilience** | Background noise, network drop and recovery, translation resuming after reconnection |
| **Mobile** | Two different phones, the four [network scenarios](#51-real-time-video-communication), microphone and camera permissions, browser compatibility, STUN/TURN connectivity |

### Test-sentence results

Full table: [docs/testing/test-sentence-results.md](docs/testing/test-sentence-results.md), produced with `npm run check:sentences` on 5 December 2026.

- **Translator:** Groq `llama-3.3-70b-versatile` (Gemini as fallback, not needed in this run).
- **Coverage:** all 17 sentences from the assignment, plus 4 variants written the way the speech recogniser outputs them (digits instead of spoken numbers), played in all four directions: 35 translations in total (14 Arabic sentences × English and French, 4 English → Arabic, 3 French → Arabic).
- **Reviewer:** every translation passed the number and name check and was played. The automatic-translation note appeared on the doctor sentence in both languages.
- **Translation time:** median 1.15 s, mostly 0.7 to 3 s per sentence (translation step only, not end to end).

What came out right:

| Area | Result |
|---|---|
| Numbers and prices | 250 vs 215 kept in both languages; the phone number 010 2345 6789 kept in full and in order; 2:30 pm / 14h30 and 3 January kept |
| Names and addresses | Mohamed Abdel Rahman, 12 Tahrir Street, Dokki kept untranslated |
| Idioms | *Ala 'eini w rasi* → "Gladly" / "Avec grand plaisir"; *khalliha 'alayya* → "This one's on me" / "C'est pour moi"; *el-kalam da mesh hezar* → "This is no joke" |
| Code-switching | *hab'atlak el-location 'ala el-WhatsApp* → "I'll send you the location on WhatsApp" |
| Egyptian Arabic output | Replies are colloquial Egyptian, not MSA: *momken teb'atli el-fatura*, *nebqa netkallem el-osboo' el-gai*, *hakallem hadretak tani* (polite form kept from *vous*) |
| Greeting | *Ezzayak ya basha* → "How are you, man?" / "Salut, comment ça va ?", with no "pasha" title |

Where the translation went wrong or is weak:

- *Hamoot men el-dehk* became "That is hilarious" in English and **"C'est hilarante !"** in French: the meaning is roughly right (no death), but the speaker's "I'm dying of laughter" became a comment on something else, and the French has a gender agreement error (*hilarant*).
- The **automatic-translation note was shown on the price sentence in English but not in French**: the sensitive-content flag comes from the LLM and is not fully consistent.
- *On peut se tutoyer ?* → *momken nekallem ba'd b-enta?* keeps the meaning but reads a little awkwardly in Egyptian Arabic.
- "Could you send me the invoice by Friday?" → *qabl yom el-gom'a* ("before Friday"), slightly stricter than "by Friday".
- In French, "12 Tahrir Street" kept the English word *Street* instead of *rue*.

These results are text only. Speech recognition errors on real Egyptian speech (see [Known Limitations](#17-known-limitations)) come on top of them.

---

## 11. Privacy & Security

Privacy and consent are design requirements, not optional features.

- **AI disclosure and consent:** at the start of the call, the other participant hears, in their language, that the call is translated by AI, and can refuse.
- **Mutual consent for retention:** no audio or text is kept after the call unless both participants explicitly agree.
- **Logs:** technical logs contain no call content.
- **Credentials:** API keys are never written in the code or committed. They are provided through environment variables (`.env`, excluded from Git) with a `.env.example` template.
- **Transport security:** HTTPS and secure WebSocket (WSS). Browsers also require HTTPS for microphone and camera access.
- **Voice cloning:** any future voice-cloning feature requires the explicit consent of the voice's owner.
- **Testing:** no call is recorded and no one is tested without their consent.

> **The platform is not designed or intended for emergency calls, medical consultations, or legal consultations.**
> It is a test prototype and does not replace a professional interpreter for medical, legal, financial or administrative matters.

---

## 12. Project Structure

```text
cyrkil-live-voice-translation/
├── client/            React + Vite mobile web app
│   └── src/
│       ├── call/          WebRTC call, Azure speech recognition, playback queue and ducking
│       └── components/    Lobby, consent, live captions, feedback screens
├── server/            Fastify server: signaling, translation pipeline, metrics
│   ├── src/
│   │   ├── pipeline/      Translate an utterance, internal reviewer, number parsing, test sentences
│   │   └── providers/     Groq, Gemini, Azure TTS, mock providers
│   └── scripts/           check:sentences (runs the assignment sentences through the translator), smoke (end-to-end test of a running server)
├── shared/            Types and messages shared by client and server
├── docs/
│   ├── architecture.md
│   └── testing/test-sentence-results.md
├── .env.example       Every setting, with no keys
└── README.md
```

---

## 13. Development Roadmap

| Phase | Focus |
|---|---|
| 01 | Requirements Analysis & System Design |
| 02 | Project Setup & Frontend Development |
| 03 | Real-Time Video Communication (WebRTC, STUN/TURN) |
| 04 | Speech Recognition & Translation |
| 05 | Text-to-Speech Integration |
| 06 | Egyptian Arabic Intelligence & Internal Reviewer |
| 07 | Audio Management & Performance Optimization |
| 08 | Testing, Documentation & Final Demonstration |

Delivery deadline: **8 December 2026**. The detailed daily execution plan is maintained separately in the project management workspace.

---

## 14. GitHub Development Workflow

This repository uses Git and GitHub for version control and development tracking.

- Meaningful commit messages.
- Feature-based branches.
- Incremental implementation.
- Documentation updated alongside development.
- Testing before integrating major changes.
- No secrets in the repository.

### Commit Convention

This repository follows the [Conventional Commits](https://www.conventionalcommits.org/) style:

```text
chore: initialize project structure
docs: add system architecture
feat: implement WebRTC video calling
feat: integrate speech recognition
feat: implement bidirectional translation
feat: integrate text to speech
feat: add Egyptian Arabic reviewer
fix: prevent audio feedback loop
test: add translation test cases
docs: update installation instructions
```

---

## 15. Installation & Setup

**Prerequisites:** Node.js 22.18 or later.

```bash
npm install
cp .env.example .env      # fill in keys; leave empty to run in mock mode
npm run dev               # server on :3001, client on :5173 (proxies /api and /ws)
```

Open http://localhost:5173 in two browser windows: start a call in one, open the shared link in the other.

**Keys** (all optional, all server-side, never committed; `.env` is gitignored):

| Variable | Used for |
|---|---|
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Speech recognition (browser token) and TTS |
| `GROQ_API_KEY`, `GROQ_MODEL` | Translation, main provider (Groq free tier; model defaults to `openai/gpt-oss-120b`, set `llama-3.3-70b-versatile` to go back) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Translation fallback, used when Groq fails or is rate limited (model defaults to `gemini-3.6-flash`) |
| `TRANSLATION_PROVIDER` | `groq` (default) or `gemini`: which one is tried first when both keys are set |
| `METERED_DOMAIN`, `METERED_API_KEY` | TURN relay for mobile data |
| `MIN_ASR_CONFIDENCE` | "Please repeat" threshold (default 0.45) |
| `SPEECH_SILENCE_MS` | Pause that ends a sentence (default 400; lower is faster, higher cuts fewer sentences) |
| `GEMINI_THINKING` | Thinking level for the Gemini fallback (default `minimal`) |
| `MOCK_AI=1` | Force mock mode even with keys |
| `FEEDBACK_FILE` | Optional file where post-call feedback is appended (JSON Lines) |
| `PORT` | Server port (default 3001) |

**Production / phones:** browsers only allow the camera and microphone over HTTPS, so phones need an `https://` link.

```bash
npm run build             # builds the client into client/dist
npm start                 # one server on $PORT serving the app, /api and /ws
```

**Hosted:** the repo includes a Render Blueprint (`render.yaml`) that runs this same build on a permanent HTTPS address, redeployed on every push to `main`. Step-by-step setup: [docs/deploy-render.md](docs/deploy-render.md). Free option without a card, plus the Android APK: [docs/deploy-azure.md](docs/deploy-azure.md). For local testing you can still run it behind a tunnel such as `cloudflared tunnel --url http://localhost:3001`. Then:

1. Phone A opens the link, picks a language, taps **Start a call**, and shares the link.
2. Phone B opens the shared link (iOS Safari or Android Chrome), picks a language, taps **Join the call**.
3. Both hear and see the AI-translation notice in their own language and tap **OK** (or refuse, which ends the call).

**Tests:** `npm test` (unit and WebSocket tests for the reviewer, number parsing, ordering, consent and latency logging), `npm run typecheck`, `npm run lint`.

**Smoke test of a running server:** with the server running (`npm start`), `npm run smoke -w server` drives the real HTTP API and the `/ws` call protocol like two phones: all 4 directions, consent, low confidence, room full, language clash, reconnect, summary, interpreter request, feedback and privacy. Pass a URL to test a deployed copy, e.g. `npm run smoke -w server -- https://your-app.onrender.com`, and `--grace` to also wait 31 s for a dropped phone.

**Assignment test sentences:** every sentence from the assignment PDF is in `server/src/pipeline/assignment-sentences.ts`. `npm test` checks that the reviewer plays a correct translation of each and holds a wrong number or name. With `GROQ_API_KEY` or `GEMINI_API_KEY` set, `npm run check:sentences -- docs/testing/test-sentence-results.md` sends each sentence through the real translator in every required direction and writes the results table (translation, reviewer verdict, time).

**Latency report:** `GET /api/metrics` returns, per direction, the number of samples, mean, median and P90 of end-to-end latency, plus per-stage timings. It holds timings only, never call content. The two phones' clocks are aligned to the server's with a ping exchange, so "end of speech on phone A" and "audio starts on phone B" can be compared.

**Call feedback:** when someone hangs up after a live call, the app asks for a 1 to 5 star rating, optional issue tags (wrong translation, too slow, audio, video, not heard, connection) and an optional comment. `GET /api/feedback` returns the average rating, the rating and issue counts, and each response with the call's duration and number of translated sentences. No call content is stored.

---

## 16. Project Status

**Current status: working prototype, tested on two phones with real AI providers.**

| Area | Status |
|---|---|
| Video call (WebRTC, share link, reconnection) | Done; tested on two phones |
| Language choice at the start of the call | Done |
| ASR → translation → reviewer → TTS, all four directions | Done; tested with real providers (Azure, Groq) |
| Captions (original + translation) | Done |
| Ducking, no-overlap queue, echo gating, Skip to talk | Done |
| Internal reviewer (numbers, names, please-repeat, sensitive note) | Done, with unit tests |
| Egyptian Arabic output, gender setting, *tu*/*vous* option | Done |
| AI disclosure and consent, refusal ends the call | Done |
| "Not for emergency calls" notice | Shown in the lobby and during the call |
| No call content kept or logged | Done; metrics and feedback hold timings and ratings only |
| Latency logging (`/api/metrics`) | Done; results in [section 8](#8-performance--latency-requirements) |
| Test-sentence results | Done; see [section 10](#test-sentence-results) |
| Post-call feedback (`/api/feedback`) | Done |
| Voice cloning, call summary, glossary | Not built (proposed in the vision document) |

### What is complete, what is not, and where the translation goes wrong

The full path works on two phones: a video call, language choice, AI disclosure and consent, speech recognition, translation in all four directions with Egyptian Arabic (not MSA) output, natural voices with ducking, live captions, and the internal reviewer. Numbers, prices, times, phone numbers, names and addresses were kept exactly in every test sentence, and idioms like *ala 'eini w rasi* and *khalliha 'alayya* were translated by meaning. What is not complete: the service runs on the author's PC behind a tunnel rather than a real host, it depends on free tiers, there is no voice cloning or call summary, and latency has not been tuned below the cascade's natural floor. The translation goes wrong mostly at the edges: idioms can lose who is speaking (*hamoot men el-dehk* → "That is hilarious"), the French output can have small grammar errors ("C'est hilarante"), the "automatic translation" flag is not always consistent between languages, and the biggest risk on a live call is speech recognition mishearing fast or noisy Egyptian speech before the translator ever sees it.

---

## 17. Known Limitations

This is a test prototype, not a product, and it is not for real medical, legal or emergency calls.

- **Free-tier rate limits.** Groq, Gemini and Azure are used on free tiers. Under a burst of sentences, Groq queues or rejects requests; that is where the slow 3 to 4 s translations come from. Gemini takes over when Groq fails, but a long demo can still hit daily limits.
- **Hosting.** The server runs on the author's PC and reaches the phones through a Cloudflare tunnel. If the PC sleeps, loses its connection or the tunnel restarts, calls stop and the link may change. A real deployment needs a hosted server in a region close to the users.
- **Egyptian Arabic speech recognition.** Azure's `ar-EG` model handles clear speech well, but fast speech, street noise, strong regional accents and English or French words inside Arabic sentences cause misheard words. The translator gets the recogniser's other guesses and the last few sentences to correct some of this, and low-confidence results trigger "please repeat", but a confident wrong transcript is translated as is.
- **Cascade latency.** Recognition, translation and voice generation run one after the other, and the end-of-speech silence alone is 400 ms. The first two-phone measurement averaged about 3.4 s (see [section 8](#8-performance--latency-requirements)); the optimisations listed there aim to bring it under 2 s, but the cascade cannot reach the sub-second, speak-while-listening feel of a single speech-to-speech model. Weak mobile networks and free-tier queueing push individual sentences above 2 s (see the P90 in [section 8](#8-performance--latency-requirements)).
- **LLM consistency.** The same sentence can get a slightly different translation or sensitive-content flag from one run to the next.
- **Scope.** Two participants, three languages, mobile browser only. No voice cloning or group calls (see [Future Improvements](#18-future-improvements)).
- **Additions tested in mock mode.** The optional additions ([5.7](#57-optional-additions)) have automated tests and were driven in a browser with fake AI. Voice-message transcription (Groq Whisper) and the call summary (Groq) still need a run with real keys.

---

## 18. Future Improvements

The additions that are built are listed in [5.7](#57-optional-additions). These need a partner, an approval, or a model that does not exist yet for Egyptian Arabic, so they stay proposals. The vision document gives the full reasoning.

| Proposal | Why it is not in the prototype yet, and the way there |
|---|---|
| Voice cloning, with consent | Custom voices (e.g. Azure Personal Voice) need approved access and a recorded consent statement from the voice's owner. Opt-in, revocable, and played only to the call partner. |
| Group calls, 3+ languages | Needs a media server (SFU) instead of phone to phone, and each sentence is translated once per other language, so cost and delay grow. The per-listener pipeline is ready for it. |
| Other Arabic dialects | Gulf and Levantine first (Azure recognisers exist), then Maghrebi (heavy French mixing). Each needs a style guide, spoken-number words, voices and native testers. |
| WhatsApp, regular calls, operators | Personal WhatsApp calls are end-to-end encrypted. The WhatsApp Business Calling API is the open door (customer service mode). Operators (like Free) need a per-country deal. |
| Meeting platforms | A bot or app joins Zoom, Teams or Meet as a participant and plays the translation. Each platform has its own SDK and review. |
| On-device processing for weak networks | Text-only mode already saves bandwidth. Next is speech detection and recognition on the phone, sending text (about 1 kB per sentence) instead of audio. On-device Egyptian Arabic quality is the limit today. |
| Pricing | Per minute, like the AI cost: free minutes, a personal subscription, and business packages (glossary, admin, privacy controls). |

---

## 19. Final Deliverables

Due **8 December 2026**:

- [x] Product vision document (Word, sent with the submission).
- [x] Source code repository with commit history and short run instructions ([section 15](#15-installation--setup)).
- [x] A way to open the prototype on two phones: a web link, given in the submission email.
- [ ] A continuous, unedited video of at least three minutes showing a real call between two phones: one part Egyptian Arabic with English, and one part Egyptian Arabic with French. Link: `<video link>`
- [ ] Latency measurement table, median and worst 10% ([section 8](#8-performance--latency-requirements)).
- [x] Test-sentence results table ([section 10](#test-sentence-results), [full table](docs/testing/test-sentence-results.md)).
- [x] A short paragraph on what is complete, what is not, and where the translation goes wrong ([section 16](#what-is-complete-what-is-not-and-where-the-translation-goes-wrong)).

---

<p align="center"><strong>CYRKIL — Making multilingual communication more natural.</strong></p>
