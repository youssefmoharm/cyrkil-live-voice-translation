export interface Config {
  port: number;
}

// All configuration comes from environment variables; nothing is hard-coded.
// `||` (not `??`) so an empty `PORT=` from .env.example falls back to the default.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${env.PORT}`);
  }
  return { port };
}
