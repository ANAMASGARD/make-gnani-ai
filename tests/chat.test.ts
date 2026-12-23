import { describe, expect, it } from 'vitest';
import { createChatCompletion, generation } from '../app/modules/createChatCompletion.js';

const { api, interface: outputs } = createChatCompletion;

describe('Create a chat completion', () => {
  it('orders optional instructions and history before the current user message', () => {
    expect(api.url).toBe('/v1/chat/completions');
    expect(api.body.stream).toBe(false);
    expect(api.temp.system).toEqual([{ role: 'system', content: '{{parameters.system}}' }]);
    expect(api.temp.user).toEqual([{ role: 'user', content: '{{parameters.message}}' }]);
    expect(api.body.messages).toMatch(
      /temp\.system, emptyarray.*parameters\.history, emptyarray.*temp\.user/,
    );
  });

  it('omits blank optional settings without treating numeric zero as false', () => {
    const body: Record<string, unknown> = api.body;
    for (const { name } of generation) {
      if (name !== 'stop') expect(body[name]).toBe(`{{ifempty(parameters.${name}, undefined)}}`);
    }
    expect(body.stop).toContain('length(parameters.stop) > 0');
    expect(body).not.toHaveProperty('stream_options');
  });

  it('sends a schema only on request and skips parsing truncated or plain text replies', () => {
    expect(api.body.response_format.json_schema).toContain("parameters.format == 'json_schema'");
    expect(api.response.output.json).toContain("parameters.format != 'text'");
    expect(api.response.output.json).toContain("finish_reason == 'stop'");
    expect(api.response.output.json).toContain('parseJSON(body.choices[1].message.content)');
  });

  it('maps the first assistant reply and usage to declared outputs', () => {
    expect(api.response.valid.condition).toContain("message.role == 'assistant'");
    expect(api.response.output.text).toBe('{{body.choices[1].message.content}}');
    expect(Object.keys(api.response.output)).toEqual(outputs.map((field) => field.name));
    expect(
      outputs.find((field) => field.name === 'usage')?.spec?.map((field) => field.name),
    ).toEqual(expect.arrayContaining(['prompt_tokens', 'completion_tokens', 'total_tokens']));
  });
});
