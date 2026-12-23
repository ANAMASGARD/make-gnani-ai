import { describe, expect, it } from 'vitest';
import { makeApiCall, pathPattern } from '../app/modules/makeApiCall.js';

const path = new RegExp(pathPattern);
const { api } = makeApiCall;

describe('Make an API call', () => {
  it.each(['/stt/v3/batch/jobs', '/v1/chat/completions', '/api/v1/tts/inference', '/v2.5/a_b-1/'])(
    'allows a versioned service path %s',
    (value) => {
      expect(path.test(value)).toBe(true);
    },
  );

  it.each([
    'https://example.org',
    '//example.org',
    '/\\example.org',
    '/https://example.org',
    '/%2f%2fexample.org',
    '/%252f',
    '/../admin',
    '/a/./b',
    '/a//b',
    'jobs',
    '/a?x=1',
    '/a#b',
    '/a\r\nHost: x',
    '/@example.org',
  ])('rejects invalid path %j', (value) => {
    expect(path.test(value)).toBe(false);
  });

  it('pins the origin and refuses redirects even if form checks are bypassed', () => {
    expect(makeApiCall.expect.find((f) => f.name === 'url')?.validate?.pattern).toBe(pathPattern);
    expect(api.url).toBe('https://api.vachana.ai/{{substring(parameters.url, 1)}}');
    expect(api.followAllRedirects).toBe(false);
    expect(api.followRedirects).toBe(false);
  });

  it('allows only fixed non-credential header names and keeps query pairs separate', () => {
    expect(Object.keys(api.headers)).toEqual(['Accept', 'Content-Type', 'X-API-Request-ID']);
    expect(api.qs['{{...}}']).toContain('toCollection');
    expect(Object.keys(api.response.output)).toEqual(makeApiCall.interface.map((f) => f.name));
  });
});
