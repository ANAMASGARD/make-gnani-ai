import { GNANI_ENDPOINTS, GNANI_MODELS } from '../../src/constants.js';
import { languages } from '../fields.js';

const { prisma30, prisma25 } = GNANI_MODELS.stt;
const verbatim = { label: 'Verbatim', value: 'verbatim' };
const transcribe = { label: 'Format numbers and dates', value: 'transcribe' };
const format = { name: 'format', type: 'select', label: 'Transcript format', mappable: false };
const words = { type: 'array', spec: { type: 'text', required: true }, advanced: true };

export const models = [
  {
    label: 'Prisma v3.0',
    value: prisma30,
    nested: [
      {
        name: 'hints',
        type: 'select',
        label: 'Language hints',
        options: languages,
        multiple: true,
        mappable: false,
        validate: { maxItems: 4 },
        help: 'Leave empty to detect the language automatically or choose up to four hints.',
      },
      {
        ...format,
        options: [
          verbatim,
          transcribe,
          { label: 'Keep English in Latin script', value: 'codemix' },
          { label: 'Transliterate to Latin script', value: 'transliterate' },
        ],
      },
      { ...words, name: 'keyterms', label: 'Key terms', validate: { maxItems: 200 } },
      { name: 'topic', type: 'text', label: 'Topic', advanced: true, validate: { max: 1600 } },
      {
        name: 'previous_text',
        type: 'text',
        label: 'Previous transcript',
        advanced: true,
        help: 'Only the last 600 characters are used.',
      },
      { ...words, name: 'speaker_names', label: 'Speaker names', validate: { maxItems: 4 } },
    ],
  },
  {
    label: 'Prisma v2.5',
    value: prisma25,
    nested: [
      {
        name: 'language',
        type: 'select',
        label: 'Language',
        required: true,
        mappable: false,
        options: languages,
      },
      {
        ...format,
        default: 'verbatim',
        options: [
          verbatim,
          {
            ...transcribe,
            nested: [
              { name: 'native', type: 'boolean', label: 'Use native numerals', default: false },
            ],
          },
        ],
      },
      {
        ...words,
        name: 'bias_list',
        label: 'Boosted words',
        validate: { maxItems: 100 },
        help: 'Enter one word per item, using letters only.',
      },
      {
        name: 'bias_score',
        label: 'Boost strength',
        type: 'select',
        mappable: false,
        advanced: true,
        default: '1',
        options: ['0', '0.5', '1', '1.5', '2'].map((value) => ({ value, label: value })),
      },
    ],
  },
];

const v3 = `parameters.model == '${prisma30}'`;
const v2 = `parameters.model == '${prisma25}'`;
function jsonList(field: string, condition: string) {
  return `{{if(${condition} && length(parameters.${field}) > 0, createJSON(parameters.${field}), undefined)}}`;
}

export const transcribeAudio = {
  label: 'Transcribe audio',
  description: 'Transcribes an audio file of up to 30 seconds using Prisma.',
  type: 'action' as const,
  expect: [
    {
      name: 'name',
      label: 'File name',
      type: 'text',
      semantic: 'file:name',
      required: true,
      validate: {
        pattern:
          '\\.(?:[wW][aA][vV]|[mM][pP]3|[oO][gG][gG]|[fF][lL][aA][cC]|[aA][aA][cC]|[mM]4[aA])$',
      },
      help: 'Use the original WAV, MP3, OGG, FLAC, AAC or M4A extension.',
    },
    {
      name: 'data',
      label: 'Data',
      type: 'buffer',
      semantic: 'file:data',
      required: true,
      help: 'Map a clip up to 30 seconds long. Split longer recordings before transcribing.',
    },
    {
      name: 'model',
      label: 'Model',
      type: 'select',
      options: models,
      required: true,
      mappable: false,
      default: prisma30,
    },
    {
      name: 'substitutions',
      label: 'Find and replace',
      type: 'array',
      advanced: true,
      validate: { maxItems: 10 },
      spec: [
        {
          name: 'patterns',
          label: 'Find',
          type: 'array',
          required: true,
          validate: { minItems: 1 },
          spec: { type: 'text', required: true, validate: { min: 1, max: 200 } },
        },
        { name: 'replacement', label: 'Replace with', type: 'text', required: true },
      ],
    },
    {
      name: 'requestId',
      type: 'text',
      label: 'Request ID',
      advanced: true,
      validate: { pattern: '^[a-zA-Z0-9._-]+$' },
    },
  ],
  api: {
    url: GNANI_ENDPOINTS.transcribeAudio,
    method: 'POST',
    type: 'multipart/form-data',
    headers: { 'X-API-Request-ID': '{{ifempty(parameters.requestId, undefined)}}' },
    body: {
      audio_file: { value: '{{parameters.data}}', options: { filename: '{{parameters.name}}' } },
      model: '{{parameters.model}}',
      language_code: `{{if(${v3}, if(length(parameters.hints) > 0, join(parameters.hints, ','), 'indic-auto'), parameters.language)}}`,
      format: '{{ifempty(parameters.format, undefined)}}',
      keyterms: jsonList('keyterms', v3),
      speaker_names: jsonList('speaker_names', v3),
      topic: `{{if(${v3}, ifempty(parameters.topic, undefined), undefined)}}`,
      previous_text: `{{if(${v3}, ifempty(parameters.previous_text, undefined), undefined)}}`,
      bias_list: jsonList('bias_list', v2),
      bias_score: `{{if(${v2} && length(parameters.bias_list) > 0, parameters.bias_score, undefined)}}`,
      itn_native_numerals: `{{if(${v2} && parameters.format == 'transcribe' && parameters.native, 'true', undefined)}}`,
      enable_substitution: "{{if(length(parameters.substitutions) > 0, 'true', undefined)}}",
      substitution_map:
        '{{if(length(parameters.substitutions) > 0, createJSON(parameters.substitutions), undefined)}}',
    },
    response: {
      valid: {
        condition:
          '{{statusCode == 200 && body.success == true && body.transcript != undefined && body.transcript != null}}',
        message: 'Gnani AI did not return a transcript.',
      },
      output: '{{body}}',
    },
  },
  interface: [
    { name: 'transcript', type: 'text', label: 'Transcript' },
    { name: 'detected_language_code', type: 'text', label: 'Detected language' },
    { name: 'model', type: 'text', label: 'Model' },
    { name: 'request_id', type: 'text', label: 'Request ID' },
    { name: 'success', type: 'boolean', label: 'Success' },
    { name: 'truncated', type: 'boolean', label: 'Truncated' },
    { name: 'processing_time', type: 'number', label: 'Processing time (seconds)' },
    { name: 'end_to_end_latency', type: 'number', label: 'Total latency (seconds)' },
    {
      name: 'output',
      type: 'collection',
      label: 'Original output',
      spec: [{ name: 'literal', type: 'text', label: 'Literal transcript' }],
    },
  ],
};
