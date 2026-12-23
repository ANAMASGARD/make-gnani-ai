import { GNANI_API_BASE_URL, GNANI_AUTH_HEADER } from '../src/constants.js';

const transport = {
  followRedirects: false,
  followAllRedirects: false,
};

// Never echo provider messages. Validation errors can include the original input.
const error = {
  type: 'RuntimeError',
  message:
    '[{{statusCode}}] Gnani AI could not complete the request. Check the service status before retrying.',
  400: { message: 'Check the model, language, voice, audio format and request settings.' },
  401: { type: 'InvalidAccessTokenError', message: 'Enter a valid Gnani AI API key.' },
  402: { message: 'Check your Gnani AI credit balance.' },
  403: { message: 'Check API permissions and available credits in the Gnani AI dashboard.' },
  413: { message: 'Reduce the input size. Transcribe audio accepts up to 30 seconds.' },
  415: { message: 'Check the file extension and audio format.' },
  422: { message: 'Check required fields and the settings for the selected model.' },
  429: {
    type: 'RuntimeError',
    message: 'Gnani AI rate or quota limit reached. Check your plan before retrying.',
  },
  504: {
    type: 'RuntimeError',
    message: 'Gnani AI timed out. Check usage before repeating this request.',
  },
};

const sanitize = ['request.headers.x-api-key-id'];

export const base = {
  baseUrl: GNANI_API_BASE_URL,
  headers: { [GNANI_AUTH_HEADER]: '{{connection.apiKey}}' },
  ...transport,
  timeout: 120000,
  log: { sanitize },
  response: { error },
};

export const connection = {
  parameters: [
    {
      name: 'apiKey',
      label: 'API key',
      type: 'password',
      editable: true,
      required: true,
      help: 'Create a key in the [Gnani AI dashboard](https://app.gnani.ai/voice). Verification requires Batch read access.',
    },
  ],
  api: {
    url: GNANI_API_BASE_URL + '/stt/v3/batch/jobs',
    method: 'GET',
    qs: { limit: 1 },
    headers: { [GNANI_AUTH_HEADER]: '{{parameters.apiKey}}' },
    ...transport,
    log: { sanitize: [...sanitize, 'response.body'] },
    response: {
      valid: {
        condition:
          '{{statusCode == 200 && body.data != undefined && body.pagination != undefined}}',
        message: 'Gnani AI did not return a Batch jobs page.',
      },
      error: { ...error, 403: { message: 'Use a Gnani AI key with Batch read access.' } },
    },
  },
};
