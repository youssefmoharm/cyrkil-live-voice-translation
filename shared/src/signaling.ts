import { z } from 'zod';
import { LanguageSchema } from './languages.ts';

// Planned WebRTC signaling messages sent over /ws. Not used yet: the server
// currently echoes every message. Each message is discriminated by `type`.

export const JoinMessageSchema = z.object({
  type: z.literal('join'),
  roomId: z.string().min(1).max(64),
  language: LanguageSchema,
});

export const PeerJoinedMessageSchema = z.object({
  type: z.literal('peer-joined'),
  language: LanguageSchema,
});

export const OfferMessageSchema = z.object({
  type: z.literal('offer'),
  sdp: z.string(),
});

export const AnswerMessageSchema = z.object({
  type: z.literal('answer'),
  sdp: z.string(),
});

export const IceCandidateMessageSchema = z.object({
  type: z.literal('ice-candidate'),
  candidate: z.object({
    candidate: z.string(),
    sdpMid: z.string().nullable(),
    sdpMLineIndex: z.number().int().nullable(),
  }),
});

export const LeaveMessageSchema = z.object({
  type: z.literal('leave'),
});

export const SignalingMessageSchema = z.discriminatedUnion('type', [
  JoinMessageSchema,
  PeerJoinedMessageSchema,
  OfferMessageSchema,
  AnswerMessageSchema,
  IceCandidateMessageSchema,
  LeaveMessageSchema,
]);

export type SignalingMessage = z.infer<typeof SignalingMessageSchema>;
