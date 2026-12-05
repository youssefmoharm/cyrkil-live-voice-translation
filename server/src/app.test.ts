import type { ServerMessage } from '@cyrkil/shared';
import { afterEach, expect, test } from 'vitest';
import WebSocket from 'ws';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { MockSynthesizer } from './providers/mock.ts';
import type { SpeechSynthesizer, Translator } from './providers/types.ts';

const config = { ...loadConfig({ MOCK_AI: '1' }) };
let close: (() => Promise<void>) | null = null;
afterEach(async () => {
  await close?.();
  close = null;
});

test('GET /health returns status ok', async () => {
  const app = await buildApp({}, { config });
  const response = await app.inject({ method: 'GET', url: '/health' });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });
  await app.close();
});

test('GET /api/config exposes no secrets', async () => {
  const app = await buildApp(
    {},
    { config: { ...config, azureSpeechKey: 'secret-key', geminiApiKey: 'secret-2' } },
  );
  const body = (await app.inject({ method: 'GET', url: '/api/config' })).body;
  expect(body).not.toContain('secret');
  await app.close();
});

class Client {
  readonly ws: WebSocket;
  readonly inbox: ServerMessage[] = [];
  private waiters: (() => void)[] = [];

  constructor(url: string) {
    this.ws = new WebSocket(url);
    this.ws.on('message', (d) => {
      this.inbox.push(JSON.parse(d.toString()) as ServerMessage);
      this.waiters.forEach((w) => w());
    });
  }

  open() {
    return new Promise<void>((r) => this.ws.once('open', () => r()));
  }

  send(msg: unknown) {
    this.ws.send(JSON.stringify(msg));
  }

  async next<T extends ServerMessage['type']>(
    type: T,
  ): Promise<Extract<ServerMessage, { type: T }>> {
    for (;;) {
      const i = this.inbox.findIndex((m) => m.type === type);
      if (i !== -1) return this.inbox.splice(i, 1)[0] as Extract<ServerMessage, { type: T }>;
      await new Promise<void>((r) => this.waiters.push(r));
    }
  }
}

async function startRoom(translator?: Translator, synthesizer?: SpeechSynthesizer) {
  const app = await buildApp(
    {},
    { config, translator, synthesizer: synthesizer ?? new MockSynthesizer() },
  );
  await app.listen({ port: 0, host: '127.0.0.1' });
  const addr = app.server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const a = new Client(`ws://127.0.0.1:${port}/ws`);
  const b = new Client(`ws://127.0.0.1:${port}/ws`);
  close = async () => {
    a.ws.close();
    b.ws.close();
    await app.close();
  };
  await Promise.all([a.open(), b.open()]);
  a.send({
    type: 'join',
    roomId: 'room1',
    clientId: 'client-a-123',
    participant: { language: 'ar-EG', gender: 'male', formality: 'vous' },
  });
  expect((await a.next('joined')).peer).toBeNull();
  b.send({
    type: 'join',
    roomId: 'room1',
    clientId: 'client-b-123',
    participant: { language: 'en-US', gender: 'female', formality: 'vous' },
  });
  expect((await b.next('joined')).peer?.language).toBe('ar-EG');
  expect((await a.next('peer-joined')).peer.language).toBe('en-US');
  await a.next('disclosure');
  await b.next('disclosure');
  a.send({ type: 'consent', accepted: true });
  b.send({ type: 'consent', accepted: true });
  await a.next('peer-consent');
  await b.next('peer-consent');
  return { app, a, b };
}

test('translates an utterance for the listener and records latency', async () => {
  const { app, a, b } = await startRoom();
  const now = Date.now();
  a.send({
    type: 'utterance',
    id: 'u1',
    text: 'السعر ميتين وخمسين يورو',
    confidence: 0.9,
    speechEndedAt: now - 600,
    recognizedAt: now - 100,
  });

  const got = await b.next('peer-translation');
  expect(got.payload).toMatchObject({ id: 'u1', sourceLanguage: 'ar-EG', targetLanguage: 'en-US' });
  expect(got.payload.translation).toContain('ميتين');
  expect((await a.next('own-translation')).payload.id).toBe('u1');

  b.send({ type: 'playback-started', id: 'u1', at: Date.now() });
  await new Promise((r) => setTimeout(r, 50));
  const metrics = (await app.inject({ method: 'GET', url: '/api/metrics' })).json();
  expect(metrics.directions[0].direction).toBe('ar-EG->en-US');
  expect(metrics.directions[0].endToEnd.samples).toBe(1);
  expect(JSON.stringify(metrics)).not.toContain('ميتين'); // no call content
});

test('low ASR confidence asks the speaker to repeat, in their language', async () => {
  const { a } = await startRoom();
  a.send({
    type: 'utterance',
    id: 'u2',
    text: 'مم',
    confidence: 0.1,
    speechEndedAt: Date.now(),
    recognizedAt: Date.now(),
  });
  const msg = await a.next('please-repeat');
  expect(msg.text).toContain('تعيد');
});

test('delivers translations in spoken order even when a later one is faster', async () => {
  const slowFirst: Translator = {
    async translate(req) {
      await new Promise((r) => setTimeout(r, req.text === 'first' ? 150 : 5));
      return { translation: req.text, names: [], sensitive: false };
    },
  };
  const { a, b } = await startRoom(slowFirst);
  const t = Date.now();
  a.send({
    type: 'utterance',
    id: 'first',
    text: 'first',
    confidence: 0.9,
    speechEndedAt: t,
    recognizedAt: t,
  });
  a.send({
    type: 'utterance',
    id: 'second',
    text: 'second',
    confidence: 0.9,
    speechEndedAt: t,
    recognizedAt: t,
  });
  expect((await b.next('peer-translation')).payload.id).toBe('first');
  expect((await b.next('peer-translation')).payload.id).toBe('second');
});

test('a third person cannot join a full room', async () => {
  const { app } = await startRoom();
  const addr = app.server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const c = new Client(`ws://127.0.0.1:${port}/ws`);
  await c.open();
  c.send({
    type: 'join',
    roomId: 'room1',
    clientId: 'client-c-123',
    participant: { language: 'fr-FR', gender: 'male', formality: 'tu' },
  });
  await c.next('room-full');
  c.ws.close();
});

test('gives the translator the recent conversation as context', async () => {
  const seen: (string | undefined)[][] = [];
  const recording: Translator = {
    async translate(req) {
      seen.push((req.context ?? []).map((t) => `${t.bySpeaker ? 'me' : 'them'}:${t.original}`));
      return { translation: `T(${req.text})`, names: [], sensitive: false };
    },
  };
  const { a, b } = await startRoom(recording);
  const t = Date.now();
  a.send({
    type: 'utterance',
    id: 'c1',
    text: 'hello',
    confidence: 0.9,
    speechEndedAt: t,
    recognizedAt: t,
  });
  await b.next('peer-translation');
  b.send({
    type: 'utterance',
    id: 'c2',
    text: 'hi',
    confidence: 0.9,
    speechEndedAt: t,
    recognizedAt: t,
  });
  await a.next('peer-translation');
  expect(seen).toEqual([[], ['them:hello']]);
});

test('POST /api/feedback stores a rating and GET /api/feedback summarises it', async () => {
  const app = await buildApp({}, { config });
  const good = {
    roomId: 'abcd12',
    rating: 4,
    issues: ['delay'],
    comment: 'Worked well',
    language: 'ar-EG',
    peerLanguage: 'fr-FR',
    durationSec: 95,
    translations: 7,
  };
  const ok = await app.inject({ method: 'POST', url: '/api/feedback', payload: good });
  expect(ok.statusCode).toBe(201);

  const bad = await app.inject({
    method: 'POST',
    url: '/api/feedback',
    payload: { ...good, rating: 9 },
  });
  expect(bad.statusCode).toBe(400);

  const report = (await app.inject({ method: 'GET', url: '/api/feedback' })).json() as {
    summary: { responses: number; averageRating: number; issues: Record<string, number> };
  };
  expect(report.summary.responses).toBe(1);
  expect(report.summary.averageRating).toBe(4);
  expect(report.summary.issues.delay).toBe(1);
  await app.close();
});

test('streams approved translation audio to the listener chunk by chunk', async () => {
  const streaming: SpeechSynthesizer = {
    async synthesize() {
      return Buffer.from('whole');
    },
    async synthesizeStream() {
      return (async function* () {
        yield Buffer.from('part1');
        yield Buffer.from('part2');
      })();
    },
  };
  const { a, b } = await startRoom(undefined, streaming);
  const now = Date.now();
  a.send({
    type: 'utterance',
    id: 's1',
    text: 'أهلا',
    confidence: 0.9,
    speechEndedAt: now - 600,
    recognizedAt: now - 100,
  });
  const got = await b.next('peer-translation');
  expect(got).toMatchObject({ audio: null, streamed: true });
  const chunks = [
    await b.next('audio-chunk'),
    await b.next('audio-chunk'),
    await b.next('audio-chunk'),
  ];
  expect(chunks.map((c) => [c.id, Buffer.from(c.data, 'base64').toString(), c.last])).toEqual([
    ['s1', 'part1', false],
    ['s1', 'part2', false],
    ['s1', '', true],
  ]);
});

test('passes glossary entries found in the sentence to the translator', async () => {
  const seen: unknown[] = [];
  const recording: Translator = {
    async translate(req) {
      seen.push(req.glossary);
      return { translation: 'I work at Nile Co.', names: [], sensitive: false };
    },
  };
  const app = await buildApp(
    {},
    { config, translator: recording, synthesizer: new MockSynthesizer() },
  );
  await app.listen({ port: 0, host: '127.0.0.1' });
  const addr = app.server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const a = new Client(`ws://127.0.0.1:${port}/ws`);
  const b = new Client(`ws://127.0.0.1:${port}/ws`);
  close = async () => {
    a.ws.close();
    b.ws.close();
    await app.close();
  };
  await Promise.all([a.open(), b.open()]);
  const glossary = [
    { term: 'شركة النيل', translation: 'Nile Co.' },
    { term: 'Unused', translation: '' },
  ];
  a.send({
    type: 'join',
    roomId: 'gloss1',
    clientId: 'client-a-123',
    participant: { language: 'ar-EG', gender: 'male', formality: 'vous', glossary },
  });
  await a.next('joined');
  b.send({
    type: 'join',
    roomId: 'gloss1',
    clientId: 'client-b-123',
    participant: { language: 'en-US', gender: 'female', formality: 'vous' },
  });
  await b.next('joined');
  a.send({ type: 'consent', accepted: true });
  b.send({ type: 'consent', accepted: true });
  await a.next('peer-consent');
  await b.next('peer-consent');
  const t = Date.now();
  a.send({
    type: 'utterance',
    id: 'g1',
    text: 'أنا شغال في شركة النيل',
    confidence: 0.9,
    speechEndedAt: t,
    recognizedAt: t,
  });
  const got = await b.next('peer-translation');
  expect(got.payload.warnings).toEqual([]);
  expect(seen).toEqual([[{ term: 'شركة النيل', translation: 'Nile Co.' }]]);
});
