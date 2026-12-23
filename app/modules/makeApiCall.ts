import { GNANI_API_BASE_URL } from '../../src/constants.js';
import { options } from '../fields.js';

// Keep the authority fixed even if a mapped value bypasses the form validator.
export const pathPattern = '^/[a-zA-Z0-9_-][a-zA-Z0-9._~-]*(/[a-zA-Z0-9_-][a-zA-Z0-9._~-]*)*/?$';
const headerValue = { type: 'text', validate: { pattern: '^[^\\r\\n]+$' } };

export const makeApiCall = {
  label: 'Make an API call',
  description: 'Performs an arbitrary authorized API call.',
  type: 'universal' as const,
  expect: [
    {
      name: 'url',
      type: 'text',
      label: 'URL',
      required: true,
      validate: { pattern: pathPattern },
      help: `Enter a path relative to \`${GNANI_API_BASE_URL}\`, for example \`/stt/v3/batch/jobs\`. Enter query parameters separately.`,
    },
    {
      name: 'method',
      type: 'select',
      label: 'Method',
      required: true,
      mappable: false,
      default: 'GET',
      options: options(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
    },
    {
      name: 'headers',
      label: 'Headers',
      type: 'collection',
      help: 'Your connection supplies the API key automatically.',
      spec: [
        { ...headerValue, name: 'accept', label: 'Accept' },
        { ...headerValue, name: 'contentType', label: 'Content-Type', default: 'application/json' },
        { ...headerValue, name: 'requestId', label: 'X-API-Request-ID' },
      ],
    },
    {
      name: 'qs',
      type: 'array',
      label: 'Query string',
      spec: [
        { name: 'key', type: 'text', label: 'Key', required: true },
        { name: 'value', type: 'text', label: 'Value', required: true },
      ],
    },
    {
      name: 'body',
      type: 'text',
      label: 'Body',
      multiline: true,
      help: 'Enter the request body as text, for example a JSON object. For multipart uploads, use Transcribe audio.',
    },
  ],
  api: {
    url: GNANI_API_BASE_URL + '/{{substring(parameters.url, 1)}}',
    method: '{{parameters.method}}',
    followRedirects: false,
    followAllRedirects: false,
    headers: {
      Accept: '{{ifempty(parameters.headers.accept, undefined)}}',
      'Content-Type': "{{ifempty(parameters.headers.contentType, 'application/json')}}",
      'X-API-Request-ID': '{{ifempty(parameters.headers.requestId, undefined)}}',
    },
    qs: { '{{...}}': "{{toCollection(ifempty(parameters.qs, emptyarray), 'key', 'value')}}" },
    type: 'text',
    body: "{{if(parameters.method == 'GET', undefined, parameters.body)}}",
    response: {
      valid: {
        condition: '{{statusCode >= 200 && statusCode < 300}}',
        message: 'Gnani AI returned an unexpected status ({{statusCode}}). Redirects are disabled.',
      },
      output: { body: '{{body}}', headers: '{{headers}}', statusCode: '{{statusCode}}' },
    },
  },
  interface: [
    { name: 'body', type: 'any', label: 'Body' },
    { name: 'headers', type: 'collection', label: 'Headers' },
    { name: 'statusCode', type: 'number', label: 'Status code' },
  ],
};
