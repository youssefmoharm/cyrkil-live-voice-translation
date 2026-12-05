import { expect, test } from 'vitest';
import { extensionFor } from './groq-stt.ts';

test('picks a file extension Whisper accepts for each upload type', () => {
  expect(extensionFor('audio/webm;codecs=opus')).toBe('webm');
  expect(extensionFor('audio/ogg')).toBe('ogg');
  expect(extensionFor('audio/opus')).toBe('ogg');
  expect(extensionFor('audio/mp4')).toBe('m4a');
  expect(extensionFor('audio/x-m4a')).toBe('m4a');
  expect(extensionFor('audio/mpeg')).toBe('mp3');
  expect(extensionFor('audio/wav')).toBe('wav');
  expect(extensionFor('application/octet-stream')).toBe('ogg');
});
