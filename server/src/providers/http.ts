import { Agent, fetch as undiciFetch } from 'undici';

// One shared connection pool for every AI provider call (Groq, Gemini, Azure).
// Node's built-in fetch closes an idle connection after 4 seconds, so in a
// call (where sentences are often more than 4 s apart) almost every
// translation and every TTS request paid for a fresh TCP + TLS handshake.
// Keeping connections open for a minute, and warming them while a call is
// live, removes that cost from the critical path.
const agent = new Agent({
  keepAliveTimeout: 60_000,
  keepAliveMaxTimeout: 10 * 60_000,
  connections: 8,
});

/** fetch() over the shared keep-alive pool. Same API as the global fetch. */
export const httpFetch = ((
  input: Parameters<typeof undiciFetch>[0],
  init?: Parameters<typeof undiciFetch>[1],
) => undiciFetch(input, { ...init, dispatcher: agent })) as unknown as typeof fetch;

/**
 * Opens (or keeps open) a connection to each origin with a tiny HEAD request.
 * The answer itself does not matter (often 401/404/405): only the open,
 * already-encrypted connection does. Never throws.
 */
export async function warmConnections(origins: string[]): Promise<void> {
  await Promise.all(
    origins.map(async (origin) => {
      try {
        const res = await undiciFetch(origin, {
          method: 'HEAD',
          dispatcher: agent,
          signal: AbortSignal.timeout(5000),
        });
        await res.body?.cancel();
      } catch {
        /* best effort */
      }
    }),
  );
}
