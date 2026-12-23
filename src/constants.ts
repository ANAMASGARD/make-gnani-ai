export const GNANI_API_BASE_URL = 'https://api.vachana.ai';

export const GNANI_AUTH_HEADER = 'X-API-Key-ID';

export const GNANI_MODELS = {
  stt: {
    prisma30: 'prisma-v3.0',
    prisma25: 'prisma-v2.5',
  },
  tts: {
    timbre30: 'timbre-v3.0',
    timbre25: 'timbre-v2.5',
  },
  llm: {
    evon35: 'evon-v3.5',
  },
} as const;

export const GNANI_ENDPOINTS = {
  transcribeAudio: '/stt/v3',
  generateSpeech: '/api/v1/tts/inference',
  createChatCompletion: '/v1/chat/completions',
} as const;
