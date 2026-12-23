import { describe, expect, it } from 'vitest';

import {
  GNANI_API_BASE_URL,
  GNANI_AUTH_HEADER,
  GNANI_ENDPOINTS,
  GNANI_MODELS,
} from '../src/constants.js';

describe('Gnani AI configuration', () => {
  it('uses the correct API base URL', () => {
    expect(GNANI_API_BASE_URL).toBe('https://api.vachana.ai');
  });

  it('uses the correct authentication header', () => {
    expect(GNANI_AUTH_HEADER).toBe('X-API-Key-ID');
  });

  it('configures speech recognition', () => {
    expect(GNANI_MODELS.stt.prisma30).toBe('prisma-v3.0');
    expect(GNANI_ENDPOINTS.transcribeAudio).toBe('/stt/v3');
  });

  it('configures speech synthesis', () => {
    expect(GNANI_MODELS.tts.timbre30).toBe('timbre-v3.0');
    expect(GNANI_ENDPOINTS.generateSpeech).toBe('/api/v1/tts/inference');
  });

  it('configures chat completions', () => {
    expect(GNANI_MODELS.llm.evon35).toBe('evon-v3.5');
    expect(GNANI_ENDPOINTS.createChatCompletion).toBe('/v1/chat/completions');
  });
});
