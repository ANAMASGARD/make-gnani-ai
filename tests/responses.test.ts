import { describe, expect, it } from 'vitest';
import { checkCompletion, checkTranscript, checkWav } from '../scripts/verify.js';

describe('Live response checks', () => {
  it('distinguishes a valid empty transcript from missing, failed and truncated results', () => {
    expect(checkTranscript({ success: true, transcript: '' })).toBe('');
    for (const value of [
      null,
      {},
      { success: true, transcript: 12 },
      { success: false, transcript: '' },
      { success: true, transcript: 'part', truncated: true },
    ]) {
      expect(() => checkTranscript(value)).toThrow();
    }
  });

  it('rejects JSON errors and header-only audio', () => {
    expect(() => checkWav('application/json', Buffer.alloc(100))).toThrow();
    expect(() => checkWav('audio/wav', Buffer.alloc(44))).toThrow();
    expect(() => checkWav('audio/wav', Buffer.alloc(100))).toThrow();
  });

  it('checks assistant output, completeness and token counts', () => {
    const result = {
      object: 'chat.completion',
      model: 'evon-v3.5',
      choices: [
        { finish_reason: 'stop', message: { role: 'assistant', content: '{"word":"hello"}' } },
      ],
      usage: { prompt_tokens: 12, completion_tokens: 5, total_tokens: 17 },
    };
    const { text, tokens } = checkCompletion(result);
    expect(JSON.parse(text)).toEqual({ word: 'hello' });
    expect(tokens).toBe(17);
    expect(() => checkCompletion({ ...result, choices: [] })).toThrow();
    expect(() =>
      checkCompletion({
        ...result,
        choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: null } }],
      }),
    ).toThrow();
    expect(() =>
      checkCompletion({ ...result, usage: { ...result.usage, total_tokens: 0 } }),
    ).toThrow();
  });
});
