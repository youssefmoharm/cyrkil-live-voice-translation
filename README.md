<div align="center">

# Cyrkil Live Voice Translation

**Speak Egyptian Arabic. Be heard in English or French, almost instantly.**

A prototype of live, two-way voice translation inside a video call between two phones,<br>
built for Egyptian Arabic as it is actually spoken.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Platform](https://img.shields.io/badge/platform-mobile%20web-blue)
![Languages](https://img.shields.io/badge/languages-Egyptian%20Arabic%20%C2%B7%20English%20%C2%B7%20French-2ea44f)
![Latency target](https://img.shields.io/badge/latency%20target-%3C%202s-purple)

</div>

> [!NOTE]
> **This project is in active development.** The repository currently holds planning and documentation only. The architecture, stack and setup steps below describe what is **planned**, not what is built. Nothing in this README should be read as a finished feature or a measured result. Sections will be updated as each part lands.

---

## Table of contents

- [Why this exists](#why-this-exists)
- [What the prototype will do](#what-the-prototype-will-do)
- [How a sentence travels](#how-a-sentence-travels)
- [Egyptian Arabic, done properly](#egyptian-arabic-done-properly)
- [Internal translation reviewer](#internal-translation-reviewer)
- [Consent, privacy and safety](#consent-privacy-and-safety)
- [Planned architecture](#planned-architecture)
- [Planned tech stack](#planned-tech-stack)
- [Getting started (planned)](#getting-started-planned)
- [Measuring latency](#measuring-latency)
- [Roadmap](#roadmap)
- [Deliverables](#deliverables)
- [Limitations](#limitations)

---

## Why this exists

Live call translation has arrived in the market, but **Arabic is largely missing, and Egyptian Arabic even more so.** Written Modern Standard Arabic is not what people speak on the phone. Real calls are full of expressions, sayings, and words borrowed from English and French in the middle of a sentence.

Cyrkil Live Voice Translation aims to close that gap for:

- Egyptians and Arabic speakers living in France and the United States
- Travellers
- People working with foreign clients
- Companies serving Arabic-speaking customers

## What the prototype will do

| | Capability | Details |
|---|---|---|
| 📱 | **Two-phone video call** | A real call between two phones on different networks (for example Wi-Fi and mobile data), in the phone's browser. |
| 🌍 | **Language choice per person** | At the start of the call, each person picks Egyptian Arabic, American English or French. |
| 🔁 | **Translation both ways** | Egyptian Arabic ↔ American English and Egyptian Arabic ↔ French. Replies into Arabic come out as natural Egyptian Arabic, not stiff MSA. |
| 🔊 | **Natural voice with ducking** | The listener hears the translation in a natural synthetic voice while the original speaker's voice is lowered underneath it. |
| 💬 | **Live subtitles** | The original text and the translated text appear on screen as the call goes. |
| ⚡ | **Low delay** | Target: under **2 seconds** on average from the end of a sentence to the start of the translated audio. |
| 🔇 | **No echo loop** | Translated audio from the speaker must never be picked up by the microphone and translated again. |
| 🗣️ | **Sensible turn-taking** | Defined behaviour when both people talk at once or one interrupts a translation. |
| 📶 | **Resilience** | The call survives noise and a weak network, and translation resumes when the connection returns. |

## How a sentence travels

The planned audio path, from the speaker's mouth to the listener's ear:

```mermaid
flowchart LR
    A["🎤 Speaker's mic"] --> B["Echo cancellation<br/>+ noise suppression"]
    B --> C["Voice activity detection<br/>(end of sentence)"]
    C --> D["Speech recognition<br/>(Egyptian Arabic / EN / FR)"]
    D --> E["Translation<br/>(dialect-aware)"]
    E --> F{"Internal reviewer<br/>numbers · names · confidence"}
    F -- "OK" --> G["Text-to-speech"]
    F -- "Low confidence" --> R["'Please repeat'<br/>in speaker's language"]
    F -- "Mismatch" --> W["Warning +<br/>confirmation"]
    G --> H["Mixer: duck original voice"]
    H --> I["🔈 Listener's speaker"]
    E --> S["💬 Subtitles<br/>original + translated"]
```

The original audio and video still travel peer to peer over WebRTC, so the call keeps working even if the translation pipeline is slow or briefly down.

## Egyptian Arabic, done properly

The core of this project is handling Egyptian Arabic the way people really speak it:

- **Meaning over words.** *"hamoot men el-dehk"* means "I'm dying of laughter". It has nothing to do with death.
- **Code-switching.** Sentences that mix Arabic with English or French, such as *"hab'atlak el-location 'ala el-WhatsApp"* ("I'll send you the location on WhatsApp").
- **Exact numbers, prices and times.** *"miteen w khamseen"* (250) must never become *"miteen w khamastashar"* (215).
- **Names and addresses untouched.** Proper nouns pass through as they are.
- **Politeness.** *"hadretak"* maps to *vous* in French, with a user option between *tu* and *vous*.
- **Gender.** Each user sets their gender in settings so Arabic addressed to them is grammatically correct.

## Internal translation reviewer

Before any translation is played, a lightweight reviewer checks it:

1. **Numbers and names.** It compares the numbers and names in the source sentence with those in the translation. If they differ, a warning appears and confirmation is requested.
2. **Confidence.** If speech was not understood with enough confidence, the service says *"please repeat"* in the speaker's language instead of guessing.
3. **Sensitive topics.** For medical, legal or financial wording, both people see a note that the translation is automatic.

## Consent, privacy and safety

These are design rules, not optional features:

- 🔔 At the start of the call, the other person hears **in their own language** that the call is translated by AI, and can refuse.
- 🗑️ **No audio or text is kept after the call** unless both people explicitly agree.
- 📋 Technical logs contain **no call content**.
- 🔑 **No keys in the code.** All secrets come from environment variables that are never committed.
- 🎙️ Any voice cloning requires the **explicit consent** of the voice's owner.
- 🚫 The service is **not for emergency calls**, and it does not replace a professional interpreter for medical, legal, financial or administrative matters.

## Planned architecture

```mermaid
flowchart TB
    subgraph PhoneA["📱 Phone A (browser)"]
        UA["React UI<br/>call · subtitles · settings"]
        MA["Media: mic, camera,<br/>AEC, ducking mixer"]
    end
    subgraph PhoneB["📱 Phone B (browser)"]
        UB["React UI"]
        MB["Media"]
    end
    subgraph Server["☁️ Node backend"]
        SIG["Signalling<br/>(WebSocket)"]
        PIPE["Translation pipeline<br/>ASR → MT → reviewer → TTS"]
    end
    TURN["TURN / STUN"]

    MA <-- "WebRTC audio + video" --> MB
    MA -.-|"relay when NAT blocks P2P"| TURN
    MB -.- TURN
    UA <--> SIG
    UB <--> SIG
    MA -- "speech stream" --> PIPE
    PIPE -- "translated audio + text" --> MB
    MB -- "speech stream" --> PIPE
    PIPE -- "translated audio + text" --> MA
```

## Planned tech stack

| Layer | Plan |
|---|---|
| Client | React + TypeScript, delivered as a mobile web app (no install needed, works on Android and iOS) |
| Calling | WebRTC for peer-to-peer audio and video, with STUN/TURN so calls connect across Wi-Fi and mobile data |
| Backend | Node.js (TypeScript) for signalling and the translation pipeline |
| Realtime transport | WebSockets for signalling, subtitles and streaming audio to the pipeline |
| Speech recognition, translation, voice | To be selected and benchmarked on Egyptian Arabic. The final choice and the reasons will be documented here. |

**Why a web app?** One link opens the prototype on any phone, there is nothing to install, and both Android and iOS are covered by a single codebase. That makes it the fastest route to a reliable two-phone demo.

## Getting started (planned)

> [!IMPORTANT]
> There is no runnable code yet. These steps show the intended setup and will be confirmed once the first version is pushed.

```bash
# 1. Clone
git clone https://github.com/youssefmoharm/cyrkil-live-voice-translation.git
cd cyrkil-live-voice-translation

# 2. Install dependencies
npm install

# 3. Configure secrets (never committed)
cp .env.example .env
#   then fill in the API keys for speech, translation and voice services

# 4. Run locally
npm run dev
```

To test on two phones, the app will be served over HTTPS (browsers only allow microphone and camera access on secure origins) and opened on each phone from a shared link.

## Measuring latency

Delay will be measured from **the end of the speaker's sentence to the start of the translated audio** on the listener's phone. Results will be reported here as:

| Direction | Samples | Median | Worst 10% (p90) |
|---|---|---|---|
| Egyptian Arabic → English | – | – | – |
| English → Egyptian Arabic | – | – | – |
| Egyptian Arabic → French | – | – | – |
| French → Egyptian Arabic | – | – | – |

*Not measured yet. Target: under 2 seconds on average.*

## Roadmap

**Core prototype**

- [ ] Two-phone WebRTC video call across different networks
- [ ] Language selection at call start
- [ ] Speech recognition for Egyptian Arabic, English and French
- [ ] Translation in all four directions, with Egyptian Arabic output
- [ ] Text-to-speech playback with ducking of the original voice
- [ ] Live subtitles (original + translated)
- [ ] Echo loop prevention
- [ ] Turn-taking and interruption handling
- [ ] Reconnection and resume on weak networks
- [ ] Internal reviewer: numbers, names, confidence, sensitive topics
- [ ] AI-translation consent prompt for the other person
- [ ] Settings: gender, *tu* / *vous*
- [ ] Latency measurement and reporting

**Possible additions**

- [ ] Personal glossary for names and recurring terms
- [ ] Call summary in each language, with both people's consent
- [ ] Voice cloning with explicit consent
- [ ] Face-to-face mode with one phone on the table
- [ ] More Arabic dialects (Gulf, Levantine, Maghrebi)

## Deliverables

Due **Tuesday 8 December 2026**.

- [ ] Vision document (PDF or Word)
- [ ] This repository, with commit history and run instructions
- [ ] A way to open the prototype on two phones (web link)
- [ ] An unedited video of at least three minutes showing a real two-phone call
- [ ] Latency table and test-sentence results table
- [ ] A short note on what is complete, what is not, and where the translation goes wrong

## Limitations

- This is a **test prototype**. It is not meant for real medical, legal or emergency calls.
- No call is recorded and no one is tested without their consent.
- No one's voice is cloned without their explicit consent.

---

<div align="center">
Built by <a href="https://github.com/youssefmoharm">Youssef Moharram</a> as a practical assignment for CYRKIL.
</div>
