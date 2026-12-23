import { Make } from '@makehq/sdk';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { base, connection } from '../app/connection.js';
import { metadata, modules } from '../app/index.js';

const { connection: keyDefinition, ...app } = metadata;
const name = app.name;
const types = { action: 4, universal: 12 }; // Make SDK Apps > Modules
const zone = 'eu1.make.com';

class DeploymentError extends Error {}

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new DeploymentError(message);
}

async function section(
  label: string,
  value: unknown,
  read: () => Promise<string>,
  write?: (source: string) => Promise<void>,
) {
  const source = JSON.stringify(value, null, 2) + '\n';
  if (write) await write(source);
  check((await read()) === source, `Readback differs for ${label}.`);
}

export async function deploy(make: Make, create: boolean, stateDir: string) {
  const { apps, connections, modules: actions } = make.sdk;
  const user = await make.users.me();
  const { scope } = await make.users.currentAuthorization();
  check(user.id && scope.includes('sdk-apps:read'), 'Missing user or SDK app read access.');
  const inventory = await apps.list({ cols: ['name', 'label', 'version'] });
  const matches = inventory.filter((item) => item.name === name || item.label === app.label);
  const intent = `${stateDir}/make-upload.json`;
  let target = matches[0];
  if (create) {
    check(scope.includes('sdk-apps:write'), 'Missing SDK app write access.');
    check(!matches.length, 'App already exists. Inspect it before making changes.');
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(intent, JSON.stringify({ zone, name, pending: true }), {
      flag: 'wx',
      mode: 0o600,
    });
    target = await apps.create({ ...app, audience: 'global', language: 'en', private: true });
    writeFileSync(intent, JSON.stringify({ zone, name: target.name, version: target.version }));
  } else {
    check(matches.length === 1, 'Expected exactly one matching app version.');
  }
  check(target?.name === name && target.version > 0, 'Unexpected app or version.');
  const { version } = target;
  const detail = await apps.get(name, version, { cols: ['name', 'label', 'version', 'public'] });
  check(
    detail.name === name &&
      detail.label === app.label &&
      detail.version === version &&
      detail.public === false,
    'Private app identity could not be verified.',
  );
  await section(
    'base',
    base,
    () => apps.getSection(name, version, 'base'),
    create ? (source) => apps.setSection(name, version, 'base', source) : undefined,
  );
  if (create) await apps.setIcon(name, version, readFileSync('assets/gnani.png'));

  const existing = await connections.list(name);
  check(existing.length === (create ? 0 : 1), 'Unexpected connection inventory.');
  const key = create ? await connections.create(name, keyDefinition) : existing[0];
  check(
    key && /^[a-zA-Z0-9_-]+$/.test(key.name) && key.label === keyDefinition.label,
    'Unexpected connection definition.',
  );
  for (const part of ['parameters', 'api'] as const) {
    await section(
      `connection/${part}`,
      connection[part],
      () => connections.getSection(key.name, part),
      create ? (source) => connections.setSection(key.name, part, source) : undefined,
    );
  }
  for (const [id, module] of Object.entries(modules)) {
    const { label, description, type } = module;
    const typeId = types[type];
    if (create) {
      const created = await actions.create(name, version, {
        name: id,
        label,
        description,
        typeId,
        moduleInitMode: 'blank',
      });
      check(created.name === id, 'Unexpected module identifier.');
      await actions.update(name, version, id, { connection: key.name });
    }
    const remote = await actions.get(name, version, id);
    check(
      remote.name === id &&
        remote.label === label &&
        remote.typeId === typeId &&
        remote.connection === key.name &&
        remote.public === false,
      `Check private module ${id} and its binding.`,
    );
    for (const part of ['api', 'expect', 'interface'] as const) {
      await section(
        `${id}/${part}`,
        module[part],
        () => actions.getSection(name, version, id, part),
        create ? (source) => actions.setSection(name, version, id, part, source) : undefined,
      );
    }
  }
  check(
    (await actions.list(name, version)).length === Object.keys(modules).length,
    'Unexpected module count.',
  );
  return version;
}

if (import.meta.main) {
  const mode = process.argv[2];
  check(['plan', 'create', 'verify'].includes(mode ?? ''), 'Use plan, create or verify.');
  console.log(zone, name, 'private', keyDefinition.type, Object.keys(modules));
  if (mode !== 'plan') {
    if (existsSync('.env.local')) process.loadEnvFile('.env.local');
    const { MAKE_API_KEY: token, MAKE_ZONE } = process.env;
    check(token && MAKE_ZONE === zone, 'Set MAKE_API_KEY and MAKE_ZONE=eu1.make.com.');
    const make = new Make(token, zone, { retry: { maxRetries: 0 } });
    try {
      const version = await deploy(make, mode === 'create', 'tmp');
      console.log('Verified private app sections for version', version);
    } catch (error) {
      // Avoid printing SDK errors, request headers or private response data.
      if (error instanceof DeploymentError) console.error(error.message);
      console.error(
        'Make verification failed. Inspect the private app and upload record before retrying.',
      );
      process.exitCode = 1;
    }
  }
}
