import { readdir, readFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = new URL('../dist/', import.meta.url);
const entries = await readdir(dir);
for (const name of entries.filter(name => name.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', fileURLToPath(new URL(name, dir))], { stdio: 'inherit' });
}
const html = await readFile(new URL('index.html', dir), 'utf8');
for (const [, path] of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
  if (/^(?:https?:|data:|mailto:)/.test(path)) continue;
  await access(new URL(path, dir));
}
for (const name of ['couple-portrait.webp', 'portrait.css', 'portrait.js']) {
  await access(new URL(name, dir));
}
console.log('JavaScript syntax and invitation assets verified.');
