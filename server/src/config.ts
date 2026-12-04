export interface Config {
  port: number;
  host: string;
  /** Use fake translation/TTS so the app runs without any API keys. */
  mockAi: boolean;
  azureSpeechKey: string | null;
  azureSpeechRegion: string | null;
  geminiApiKey: string | null;
  geminiModel: string;
  meteredDomain: string | null;
  meteredApiKey: string | null;
  /** ASR confidence below this triggers "please repeat" instead of translating. */
  minAsrConfidence: number;
  /** Folder with the built client, served at / in production. */
  clientDist: string | null;
}

const blank = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

// All configuration comes from environment variables; nothing is hard-coded.
// `||` (not `??`) so an empty `PORT=` from .env.example falls back to the default.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${env.PORT}`);
  }
  const minAsrConfidence = Number(env.MIN_ASR_CONFIDENCE || 0.45);
  if (!(minAsrConfidence >= 0 && minAsrConfidence <= 1)) {
    throw new Error(`Invalid MIN_ASR_CONFIDENCE: ${env.MIN_ASR_CONFIDENCE}`);
  }

  const azureSpeechKey = blank(env.AZURE_SPEECH_KEY);
  const geminiApiKey = blank(env.GEMINI_API_KEY);
  // Mock mode is on when asked for, or automatically when keys are missing.
  const mockAi = env.MOCK_AI === '1' || !azureSpeechKey || !geminiApiKey;

  return {
    port,
    host: env.HOST || '0.0.0.0',
    mockAi,
    azureSpeechKey,
    azureSpeechRegion: blank(env.AZURE_SPEECH_REGION),
    geminiApiKey,
    geminiModel: blank(env.GEMINI_MODEL) ?? 'gemini-3.5-flash-lite',
    meteredDomain: blank(env.METERED_DOMAIN),
    meteredApiKey: blank(env.METERED_API_KEY),
    minAsrConfidence,
    clientDist: blank(env.CLIENT_DIST),
  };
}
