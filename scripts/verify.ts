import assert from 'node:assert/strict';

export function checkWav(contentType: string | null, bytes: Buffer) {
  assert(contentType?.startsWith('audio/wav'), 'Expected a WAV response');
  assert(
    bytes.length > 44 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WAVE',
    'Invalid WAV header or missing audio',
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function checkTranscript(result: unknown) {
  assert(
    isRecord(result) && result.success === true && typeof result.transcript === 'string',
    'Malformed Prisma response',
  );
  assert(!result.truncated, 'Prisma truncated the test clip');
  return result.transcript;
}

export function checkCompletion(result: unknown) {
  assert(
    isRecord(result) && result.object === 'chat.completion' && result.model === 'evon-v3.5',
    'Unexpected completion',
  );
  const choice: unknown = Array.isArray(result.choices) && result.choices[0];
  assert(isRecord(choice) && choice.finish_reason === 'stop', 'Incomplete Evon response');
  assert(
    isRecord(choice.message) &&
      choice.message.role === 'assistant' &&
      typeof choice.message.content === 'string' &&
      choice.message.content.trim(),
    'No assistant text',
  );
  const usage = result.usage;
  assert(
    isRecord(usage) &&
      typeof usage.total_tokens === 'number' &&
      usage.total_tokens > 0 &&
      typeof usage.prompt_tokens === 'number' &&
      typeof usage.completion_tokens === 'number' &&
      usage.prompt_tokens + usage.completion_tokens === usage.total_tokens,
    'Invalid token usage',
  );
  return { text: choice.message.content, tokens: usage.total_tokens };
}
