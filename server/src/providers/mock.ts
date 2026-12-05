import type {
  SpeechSynthesizer,
  Transcriber,
  TranslationRequest,
  TranslationResult,
  Translator,
} from './types.ts';

/**
 * Stand-ins used when API keys are missing (or MOCK_AI=1), so the call,
 * captions, reviewer and latency logging can be developed and tested offline.
 */
export class MockTranslator implements Translator {
  async translate(req: TranslationRequest): Promise<TranslationResult> {
    return {
      translation: `[${req.target}] ${req.text}`,
      names: [],
      sensitive: /doctor|dokt|دكتور|avocat|lawyer|محامي/i.test(req.text),
    };
  }

  async summarize(lines: { language: string; original: string }[], language: string) {
    return [`[${language} summary]`, ...lines.map((l) => `- ${l.language}: ${l.original}`)].join(
      '\n',
    );
  }
}

export class MockSynthesizer implements SpeechSynthesizer {
  async synthesize(): Promise<null> {
    return null;
  }
}

export class MockTranscriber implements Transcriber {
  async transcribe(audio: Buffer): Promise<string> {
    return `[mock transcript of ${audio.length} bytes]`;
  }
}
