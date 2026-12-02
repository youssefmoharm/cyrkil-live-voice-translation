# CYRKIL — Live Voice Translation

<p align="center">
  <strong>Real-time voice translation in video calls between Egyptian Arabic, American English and French.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Initial%20Development-orange?style=flat-square" alt="Status: Initial Development" />
  <img src="https://img.shields.io/badge/Platform-Mobile%20Web-blue?style=flat-square" alt="Platform: Mobile Web" />
  <img src="https://img.shields.io/badge/AI-Live%20Voice%20Translation-purple?style=flat-square" alt="AI: Live Voice Translation" />
</p>

> [!IMPORTANT]
> This repository is in **initial development**. Everything below describes the requirements and the **proposed** design. No feature described here is implemented yet, and no performance or translation-quality results have been measured. Sections will be updated as implementation progresses.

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

All features below are **planned**.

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

STUN lets each phone discover its public address. When a direct peer-to-peer path cannot be established (for example, behind symmetric NAT or restrictive carrier networks, which is common on mobile data), a TURN server relays the media. **STUN/TURN support is part of the proposed architecture and has not yet been verified** on these scenarios.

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

---

## 6. System Architecture

> *The architecture is preliminary and will evolve during implementation.*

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

| Layer | Candidate Technologies | Status |
|---|---|---|
| Frontend | React, TypeScript | Planned |
| Styling | Tailwind CSS | Planned |
| Backend | Node.js | Planned |
| API Communication | REST, WebSocket | Planned |
| Video Communication | WebRTC | Planned |
| NAT Traversal | STUN / TURN | Planned |
| Speech Recognition | Multilingual ASR provider | Under evaluation |
| Translation | AI-powered translation API or LLM | Under evaluation |
| Voice Generation | Multilingual TTS provider | Under evaluation |
| Version Control | Git, GitHub | In use |

**Why a mobile web app:** one link opens the prototype on any phone, nothing needs to be installed, and Android and iOS are covered by a single codebase.

The final choice of each model or service, and the reason for choosing it, will be documented here as implementation progresses.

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

### Latency Breakdown

| Processing Stage | Latency (ms) |
|---|---|
| Speech Recognition | TBD |
| Translation | TBD |
| Internal Review | TBD |
| Text-to-Speech | TBD |
| Audio Delivery | TBD |
| **Total End-to-End** | **TBD** |

### Latency Results by Language Direction

| Language Direction | Samples | Mean (ms) | Median (ms) | P90 (ms) | Target |
|---|---:|---:|---:|---:|---|
| Egyptian Arabic → English | TBD | TBD | TBD | TBD | < 2000 ms average |
| English → Egyptian Arabic | TBD | TBD | TBD | TBD | < 2000 ms average |
| Egyptian Arabic → French | TBD | TBD | TBD | TBD | < 2000 ms average |
| French → Egyptian Arabic | TBD | TBD | TBD | TBD | < 2000 ms average |

No results will be reported until real measurements have been collected.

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

## 12. Proposed Project Structure

The following structure is **proposed**. These directories do not exist yet and will be created as implementation progresses.

```text
cyrkil-live-voice-translation/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── hooks/
│       ├── services/
│       ├── utils/
│       └── styles/
│
├── backend/
│   └── src/
│       ├── controllers/
│       ├── services/
│       ├── routes/
│       ├── middleware/
│       ├── config/
│       └── utils/
│
├── ai-services/
│   ├── speech-to-text/
│   ├── translation/
│   ├── text-to-speech/
│   └── reviewer/
│
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── testing/
│   └── vision/
│
├── tests/
│   ├── integration/
│   └── test-cases/
│
├── .env.example
├── .gitignore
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

> **Pending.** Installation instructions will be added once the application structure and technology stack are finalized.

The guide will cover:

- Prerequisites.
- Environment configuration and API credential setup (`.env.example`).
- Dependency installation.
- Running the frontend and backend.
- Local testing.
- Deployment over HTTPS and opening the prototype on two phones through a web link.

---

## 16. Project Status

**Current status: Initial Development**

| Area | Status |
|---|---|
| Requirements analysis | In progress |
| System design | In progress |
| Implementation | Not started |
| Testing and measurements | Not started |
| Vision document | In progress |

This section will be updated with what is complete, what is not, and where the translation goes wrong.

---

## 17. Known Limitations

The following are **anticipated** limitations of the prototype. They are not verified failures and will be confirmed or updated after testing.

- Background noise can reduce speech-recognition accuracy.
- Network instability can increase translation latency.
- Translation quality depends on the capabilities of the selected AI providers.
- Variations within Egyptian Arabic (regional accents, slang) may affect recognition.
- Code-switching between Arabic and English or French may introduce transcription errors.
- Real-time performance depends on the availability of external services.
- Free or trial tiers of AI services may impose rate or usage limits.
- The prototype supports only two participants and three languages.

---

## 18. Future Improvements

Potential enhancements, outside the initial MVP scope:

- Additional Arabic dialects (Gulf, Levantine, Maghrebi), then other languages.
- Group calls with more than two languages.
- Personal glossaries for names and recurring terms.
- Post-call summaries in each language, with both participants' consent.
- Voice cloning, with the explicit consent of the voice's owner.
- Voice message translation.
- Meeting platform integration.
- Accessibility modes (text-only or audio-only).
- On-device speech processing for weak networks.

---

## 19. Final Deliverables

Due **8 December 2026**:

- [ ] Product vision document (PDF or Word, 3–5 pages, with a diagram of the audio path).
- [ ] Source code repository with commit history and short run instructions.
- [ ] A way to open the prototype on two phones (web link).
- [ ] A continuous, unedited video of at least three minutes showing a real call between two phones: one part Egyptian Arabic with English, and one part Egyptian Arabic with French.
- [ ] Latency measurement table (median and worst 10%).
- [ ] Test-sentence results table.
- [ ] A short paragraph on what is complete, what is not, and where the translation goes wrong.

---

<p align="center"><strong>CYRKIL — Making multilingual communication more natural.</strong></p>
