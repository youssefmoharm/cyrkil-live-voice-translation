import { fileURLToPath } from 'node:url';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';

const loaded = loadConfig();
// Serve the built client (if `npm run build` was run) unless CLIENT_DIST says otherwise.
// Set here rather than in the npm script so it also works on Windows.
const config = {
  ...loaded,
  clientDist: loaded.clientDist ?? fileURLToPath(new URL('../../client/dist', import.meta.url)),
};
const app = await buildApp({ logger: true }, { config });

await app.listen({ port: config.port, host: config.host });
