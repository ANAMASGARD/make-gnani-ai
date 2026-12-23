import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { base, connection } from '../app/connection.js';
import { metadata, modules } from '../app/index.js';

const root = 'dist/app';
rmSync(root, { recursive: true, force: true });

function write(section: string, value: unknown) {
  const file = join(root, section + '.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

write('base', base);
write('metadata', metadata);
copyFileSync('assets/gnani.png', join(root, 'icon.png'));
write('connections/gnani/api', connection.api);
write('connections/gnani/parameters', connection.parameters);

for (const [name, { label, description, type, ...sections }] of Object.entries(modules)) {
  write(`modules/${name}/metadata`, { label, description, type });
  for (const [section, value] of Object.entries(sections)) {
    write(`modules/${name}/${section}`, value);
  }
}
