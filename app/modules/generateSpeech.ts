import { GNANI_ENDPOINTS, GNANI_MODELS } from '../../src/constants.js';
import { languages, options } from '../fields.js';
import voices from '../voices.json' with { type: 'json' };

const { timbre30, timbre25 } = GNANI_MODELS.tts;

function voice(model: keyof typeof voices, preferred: string) {
  return {
    name: 'voice',
    label: 'Voice',
    type: 'select',
    required: true,
    mappable: false,
    default: preferred,
    options: options(voices[model]),
  };
}

const speed = { name: 'speed', label: 'Speed', advanced: true, default: 1 };
export const models = [
  {
    label: 'Timbre v3.0',
    value: timbre30,
    nested: [
      voice(timbre30, 'Shivani'),
      { ...speed, type: 'select', options: options([0.8, 1, 1.2]), mappable: false },
    ],
  },
  {
    label: 'Timbre v2.5',
    value: timbre25,
    nested: [
      voice(timbre25, 'Nalini'),
      { ...speed, type: 'number', validate: { min: 0.85, max: 1.15 } },
    ],
  },
];

const rate = {
  name: 'sample_rate',
  label: 'Sample rate (Hz)',
  type: 'select',
  default: 24000,
  mappable: false,
  options: options([8000, 16000, 22050, 24000, 44100, 48000]),
};
const bitrate = {
  name: 'bitrate',
  label: 'MP3 bitrate',
  type: 'select',
  default: '128k',
  mappable: false,
  options: options(['32k', '64k', '96k', '128k', '192k']),
};
export const containers = [
  { value: 'wav', label: 'WAV', nested: [rate] },
  { value: 'mp3', label: 'MP3', nested: [rate, bitrate] },
  { value: 'ogg', label: 'OGG Opus', nested: [rate] },
  { value: 'raw', label: 'Raw PCM (16-bit)', nested: [rate] },
  { value: 'mulaw', label: 'G.711 μ-law (8000 Hz)' },
  { value: 'alaw', label: 'G.711 A-law (8000 Hz)' },
];

const contentType = 'headers.`content-type`';
export const generateSpeech = {
  label: 'Generate speech',
  description: 'Converts text into an audio file using Timbre.',
  type: 'action' as const,
  expect: [
    {
      name: 'text',
      label: 'Text',
      type: 'text',
      required: true,
      multiline: true,
      validate: { min: 1, max: 2048, pattern: '\\S' },
      help: 'Up to 2,048 characters. Timbre v3.0 also supports audio tags such as `<laugh>`.',
    },
    {
      name: 'model',
      label: 'Model',
      type: 'select',
      required: true,
      mappable: false,
      default: timbre30,
      options: models,
    },
    {
      name: 'language',
      label: 'Language',
      type: 'select',
      required: true,
      default: 'auto',
      options: [
        { value: 'auto', label: 'Detect automatically' },
        ...languages,
        { value: 'hi-en', label: 'Hinglish' },
      ],
      help: 'Each voice supports all ten languages. See [recommended languages for v2.5 voices](https://docs.gnani.ai/api/TTS/available-voices).',
    },
    {
      name: 'audio_config',
      label: 'Audio settings',
      type: 'collection',
      required: true,
      spec: [
        {
          name: 'container',
          label: 'Format',
          type: 'select',
          required: true,
          options: containers,
          default: 'wav',
          mappable: false,
          help: 'Use WAV, MP3 or OGG to send the file to Transcribe audio.',
        },
      ],
    },
  ],
  api: {
    method: 'POST',
    url: GNANI_ENDPOINTS.generateSpeech,
    type: 'json',
    body: {
      text: '{{parameters.text}}',
      model: '{{parameters.model}}',
      voice: '{{parameters.voice}}',
      language: '{{parameters.language}}',
      speed: '{{parameters.speed}}',
      audio_config: '{{parameters.audio_config}}',
    },
    response: {
      type: { '200': 'binary', '*': 'automatic' },
      valid: {
        condition: `{{statusCode == 200 && length(body) > 0 && (indexOf(${contentType}, 'audio/') == 0 || ${contentType} == 'application/octet-stream')}}`,
        message: 'Gnani AI did not return an audio file.',
      },
      output: {
        name: 'speech.{{parameters.audio_config.container}}',
        data: '{{body}}',
        mimeType: `{{${contentType}}}`,
      },
    },
  },
  interface: [
    { name: 'name', type: 'filename', label: 'File name', semantic: 'file:name' },
    { name: 'data', type: 'buffer', label: 'Data', semantic: 'file:data' },
    { name: 'mimeType', type: 'text', label: 'MIME type' },
  ],
};
