import { GNANI_ENDPOINTS, GNANI_MODELS } from '../../src/constants.js';
import { options } from '../fields.js';

const content = {
  name: 'content',
  label: 'Content',
  type: 'text',
  multiline: true,
  required: true,
};
const toolCalls = {
  name: 'tool_calls',
  label: 'Previous tool calls',
  type: 'array',
  spec: [
    { name: 'id', label: 'ID', type: 'text', required: true },
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: options(['function']),
      default: 'function',
      required: true,
    },
    {
      name: 'function',
      label: 'Function',
      type: 'collection',
      required: true,
      spec: [
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'arguments', label: 'Arguments (JSON string)', type: 'text', required: true },
      ],
    },
  ],
};
const history = {
  name: 'history',
  type: 'array',
  label: 'Conversation history',
  advanced: true,
  help: 'Enter previous messages oldest first. The user message above is appended last.',
  spec: [
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      required: true,
      mappable: false,
      options: [
        ...options(['system', 'developer', 'user']).map((option) => ({
          ...option,
          nested: [content],
        })),
        {
          label: 'Assistant',
          value: 'assistant',
          nested: [
            { ...content, required: false, help: 'Required unless you provide tool calls.' },
            toolCalls,
          ],
        },
        {
          label: 'Tool',
          value: 'tool',
          nested: [
            { name: 'tool_call_id', label: 'Tool call ID', type: 'text', required: true },
            content,
          ],
        },
      ],
    },
  ],
};

const responseFormat = {
  name: 'format',
  label: 'Response format',
  type: 'select',
  mappable: false,
  default: 'text',
  required: true,
  advanced: true,
  help: 'For JSON output, describe the expected object in your message.',
  options: [
    { value: 'text', label: 'Text' },
    { value: 'json_object', label: 'JSON object' },
    {
      value: 'json_schema',
      label: 'JSON schema',
      nested: [
        { name: 'schemaName', label: 'Schema name', type: 'text', required: true },
        { name: 'schema', label: 'JSON schema', type: 'text', multiline: true, required: true },
        { name: 'strict', label: 'Strict schema', type: 'boolean', default: false },
      ],
    },
  ],
};

export const generation = [
  { name: 'temperature', label: 'Temperature', type: 'number', validate: { min: 0, max: 2 } },
  {
    name: 'max_tokens',
    label: 'Maximum tokens',
    type: 'integer',
    validate: { min: 1 },
    help: 'Includes thinking tokens. The maximum depends on your plan.',
  },
  {
    name: 'reasoning_effort',
    label: 'Reasoning effort',
    type: 'select',
    default: 'none',
    options: options(['none', 'minimal', 'low', 'medium', 'high']),
  },
  {
    name: 'reasoning_budget',
    label: 'Thinking token budget',
    type: 'integer',
    validate: { min: 0, max: 65536 },
    help: 'Used when thinking is enabled. Zero means unlimited.',
  },
  {
    name: 'top_p',
    label: 'Top P',
    type: 'number',
    validate: { min: 0, max: 1 },
    help: 'Enter a value above 0 and up to 1.',
  },
  { name: 'top_k', label: 'Top K', type: 'integer', validate: { min: -1 } },
  { name: 'min_p', label: 'Minimum probability', type: 'number', validate: { min: 0, max: 1 } },
  {
    name: 'typical_p',
    label: 'Typical probability',
    type: 'number',
    validate: { min: 0, max: 1 },
    help: 'Enter a value above 0 and up to 1.',
  },
  {
    name: 'repetition_penalty',
    label: 'Repetition penalty',
    type: 'number',
    validate: { min: 0, max: 2 },
    help: 'Enter a value above 0 and up to 2.',
  },
  {
    name: 'no_repeat_ngram_size',
    label: 'Prevent repeated token sequences',
    type: 'integer',
    validate: { min: 0, max: 20 },
    help: 'Number of consecutive tokens that must not repeat. Zero disables this setting.',
  },
  {
    name: 'frequency_penalty',
    label: 'Frequency penalty',
    type: 'number',
    validate: { min: -2, max: 2 },
  },
  {
    name: 'presence_penalty',
    label: 'Presence penalty',
    type: 'number',
    validate: { min: -2, max: 2 },
  },
  { name: 'seed', label: 'Seed', type: 'integer' },
  {
    name: 'stop',
    label: 'Stop sequences',
    type: 'array',
    validate: { maxItems: 4 },
    spec: { type: 'text', required: true, validate: { min: 1 } },
  },
].map((field) => ({ ...field, advanced: true }));

const choice = 'body.choices[1]';
const text = `${choice}.message.content`;
export const createChatCompletion = {
  label: 'Create a chat completion',
  description: 'Generates a text or JSON reply with Evon.',
  type: 'action' as const,
  expect: [
    {
      name: 'model',
      label: 'Model',
      type: 'select',
      required: true,
      mappable: false,
      default: GNANI_MODELS.llm.evon35,
      options: [{ label: 'Evon v3.5', value: GNANI_MODELS.llm.evon35 }],
    },
    {
      name: 'message',
      label: 'User message',
      type: 'text',
      multiline: true,
      required: true,
      validate: { pattern: '\\S' },
    },
    { name: 'system', label: 'System instructions', type: 'text', multiline: true },
    history,
    responseFormat,
    ...generation,
  ],
  api: {
    method: 'POST',
    url: GNANI_ENDPOINTS.createChatCompletion,
    type: 'json',
    temp: {
      system: [{ role: 'system', content: '{{parameters.system}}' }],
      user: [{ role: 'user', content: '{{parameters.message}}' }],
      schema: {
        name: '{{parameters.schemaName}}',
        schema: "{{parseJSON(ifempty(parameters.schema, '{}'))}}",
        strict: '{{parameters.strict}}',
      },
    },
    body: {
      model: '{{parameters.model}}',
      stream: false,
      messages:
        '{{merge(if(parameters.system, temp.system, emptyarray), ifempty(parameters.history, emptyarray), temp.user)}}',
      response_format: {
        type: '{{parameters.format}}',
        json_schema: "{{if(parameters.format == 'json_schema', temp.schema, undefined)}}",
      },
      ...Object.fromEntries(
        generation.map(({ name }) => [
          name,
          name === 'stop'
            ? '{{if(length(parameters.stop) > 0, parameters.stop, undefined)}}'
            : `{{ifempty(parameters.${name}, undefined)}}`,
        ]),
      ),
    },
    response: {
      valid: {
        condition: `{{statusCode == 200 && body.id && body.object == 'chat.completion' && ${choice}.message.role == 'assistant' && length(trim(ifempty(${text}, ''))) > 0}}`,
        message:
          'Evon returned no assistant text. Check the prompt, token limit and reasoning settings.',
      },
      output: {
        text: `{{${text}}}`,
        json: `{{if(parameters.format != 'text' && ${choice}.finish_reason == 'stop', parseJSON(${text}), undefined)}}`,
        id: '{{body.id}}',
        model: '{{body.model}}',
        object: '{{body.object}}',
        created: "{{if(body.created, parseDate(body.created, 'X'), undefined)}}",
        finishReason: `{{${choice}.finish_reason}}`,
        usage: '{{body.usage}}',
      },
    },
  },
  interface: [
    { name: 'text', type: 'text', label: 'Assistant text' },
    { name: 'json', type: 'any', label: 'Parsed JSON' },
    { name: 'id', type: 'text', label: 'Response ID' },
    { name: 'model', type: 'text', label: 'Model' },
    { name: 'object', type: 'text', label: 'Object type' },
    { name: 'created', type: 'date', label: 'Created at' },
    { name: 'finishReason', type: 'text', label: 'Finish reason' },
    {
      name: 'usage',
      type: 'collection',
      label: 'Token usage',
      spec: [
        { name: 'prompt_tokens', label: 'Input tokens', type: 'integer' },
        { name: 'completion_tokens', label: 'Output tokens', type: 'integer' },
        { name: 'total_tokens', label: 'Total tokens', type: 'integer' },
        {
          name: 'prompt_tokens_details',
          label: 'Input token details',
          type: 'collection',
          spec: [
            { name: 'cached_tokens', label: 'Cached tokens', type: 'integer' },
            { name: 'cache_write_tokens', label: 'Tokens written to cache', type: 'integer' },
          ],
        },
      ],
    },
  ],
};
