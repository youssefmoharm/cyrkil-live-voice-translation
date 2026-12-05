import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { FeedbackLog } from './feedback.ts';

const fb = (roomId: string) => ({
  roomId,
  rating: 4,
  issues: [],
  comment: '',
  language: 'ar-EG' as const,
  peerLanguage: null,
  durationSec: 1,
  translations: 0,
});

test('removeRoom deletes one call from memory and rewrites the file', async () => {
  const file = join(await mkdtemp(join(tmpdir(), 'fb-')), 'feedback.jsonl');
  const log = new FeedbackLog(file);
  await log.add(fb('room1'));
  await log.add(fb('room2'));
  await log.add(fb('room1'));
  expect(await log.removeRoom('room1')).toBe(2);
  expect(log.all().map((f) => f.roomId)).toEqual(['room2']);
  const lines = (await readFile(file, 'utf8')).trim().split('\n');
  expect(lines.map((l) => JSON.parse(l).roomId)).toEqual(['room2']);
  expect(await log.removeRoom('nope')).toBe(0);
});
