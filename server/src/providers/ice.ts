import { z } from 'zod';

export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

// Public STUN servers, used alone when no TURN provider is configured.
// Enough on most Wi-Fi; mobile data often needs TURN (see README).
export const FALLBACK_ICE_SERVERS: IceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

const MeteredResponse = z.array(
  z.object({
    urls: z.union([z.string(), z.array(z.string())]),
    username: z.string().optional(),
    credential: z.string().optional(),
  }),
);

/** Fetches short-lived TURN credentials from Metered, keeping the API key on the server. */
export async function fetchMeteredIceServers(domain: string, apiKey: string): Promise<IceServer[]> {
  // Accept "x.metered.live" or a pasted "https://x.metered.live/".
  const host = domain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const url = `https://${host}/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Metered request failed with HTTP ${res.status}`);
  return MeteredResponse.parse(await res.json());
}
