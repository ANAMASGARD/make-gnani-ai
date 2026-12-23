import { describe, expect, it } from 'vitest';
import { base, connection } from '../app/connection.js';

describe('Gnani AI connection', () => {
  it('checks access with a read-only request and stores only the submitted key', () => {
    expect(connection.parameters).toMatchObject([
      { name: 'apiKey', type: 'password', required: true },
    ]);
    expect(connection.api).toMatchObject({
      method: 'GET',
      url: 'https://api.vachana.ai/stt/v3/batch/jobs',
      qs: { limit: 1 },
      headers: { 'X-API-Key-ID': '{{parameters.apiKey}}' },
    });
    expect(connection.api.response).not.toHaveProperty('data');
    expect(connection.api.log.sanitize).toContain('response.body');
    expect(base.headers).toEqual({ 'X-API-Key-ID': '{{connection.apiKey}}' });
  });

  it.each([base, connection.api])('protects credentials on requests and errors', (request) => {
    expect(request.followRedirects).toBe(false);
    expect(request.followAllRedirects).toBe(false);
    expect(request.log.sanitize).toContain('request.headers.x-api-key-id');
    const { error } = request.response;
    expect(error[401].message).toMatch(/valid Gnani AI API key/);
    expect(error[429].type).toBe('RuntimeError');
    expect(JSON.stringify(error)).not.toMatch(/{{(body|parameters|headers|connection)/);
  });
});
