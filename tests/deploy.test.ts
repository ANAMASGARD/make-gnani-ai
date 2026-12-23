import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Make } from '@makehq/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deploy } from '../scripts/deploy.js';

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'make-test-'));
  const make = new Make('offline', 'eu1.make.com');
  const app = { name: 'gnani-ai', label: 'Gnani AI', version: 1, public: false };
  const connection = { name: 'test-connection', label: app.label, type: 'apikey' };
  const modules = new Map<string, object>();
  const sections = new Map<string, string>();
  const writes: string[] = [];
  let exists = false;
  let connected = false;

  // Intercept the installed SDK's transport. No network or real access tokens.
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.replace('/api/v2', '');
    const method = init.method ?? 'GET';
    if (method !== 'GET') writes.push(path);
    const json = Response.json;
    if (path === '/users/me') return json({ authUser: { id: 1 } });
    if (path === '/users/me/current-authorization')
      return json({ authorization: { scope: ['sdk-apps:read', 'sdk-apps:write'] } });
    if (path === '/sdk/apps') {
      if (method === 'GET') return json({ apps: exists ? [app] : [] });
      expect(JSON.parse(String(init.body)).private).toBe(true);
      exists = true;
      return json({ app });
    }
    if (path === '/sdk/apps/gnani-ai/1') return json({ app });
    if (path.endsWith('/icon')) return json({ changed: true });
    if (path.endsWith('/connections')) {
      if (method === 'GET') return json({ appConnections: connected ? [connection] : [] });
      connected = true;
      return json({ appConnection: connection });
    }
    if (path.endsWith('/modules')) {
      if (method === 'GET') return json({ appModules: [...modules.values()] });
      const body = JSON.parse(String(init.body));
      modules.set(path + '/' + body.name, { ...body, public: false });
      return json({ appModule: body });
    }
    if (modules.has(path)) {
      if (method === 'PATCH') Object.assign(modules.get(path)!, JSON.parse(String(init.body)));
      return json({ appModule: modules.get(path) });
    }
    if (method === 'PUT') sections.set(path, String(init.body));
    if (!sections.has(path)) throw new Error('Unexpected SDK request');
    return new Response(sections.get(path), { headers: { 'content-type': 'application/jsonc' } });
  });
  return { make, dir, app, sections, writes, modules };
}

afterEach(() => vi.unstubAllGlobals());

describe('Private Make deployment', () => {
  it('uploads once, verifies without writes, detects drift and refuses duplicate apps', async ({
    onTestFinished,
  }) => {
    const { make, dir, sections, writes, modules } = fixture();
    onTestFinished(() => rmSync(dir, { recursive: true }));
    await expect(deploy(make, true, dir)).resolves.toBe(1);
    expect(sections.size).toBe(15);
    expect(modules.size).toBe(4);
    expect(writes).toContain('/sdk/apps/gnani-ai/1/icon');
    writes.length = 0;
    await expect(deploy(make, false, dir)).resolves.toBe(1);
    await expect(deploy(make, true, dir)).rejects.toThrow('already exists');
    sections.set('/sdk/apps/gnani-ai/1/base', '{}');
    await expect(deploy(make, false, dir)).rejects.toThrow('Readback differs');
    expect(writes).toEqual([]);
  });

  it('stops before writing sections when privacy cannot be confirmed', async ({
    onTestFinished,
  }) => {
    const { make, dir, app, writes } = fixture();
    onTestFinished(() => rmSync(dir, { recursive: true }));
    app.public = true;
    await expect(deploy(make, true, dir)).rejects.toThrow('Private app identity');
    expect(writes).toEqual(['/sdk/apps']);
  });
});
