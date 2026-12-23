import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const book = process.argv.includes('--storybook');
const root = book ? 'storybook-static' : 'dist/client';
if (book) {
  const { entries } = JSON.parse(readFileSync(root + '/index.json', 'utf8'));
  for (const id of [
    'primitives-button--primary',
    'primitives-button--outline',
    'primitives-button--disabled',
    'editorial-evidence-badge--reported',
    'editorial-evidence-badge--all-states'
  ])
    assert.ok(entries[id], id);
}
const css = readdirSync(root + '/assets')
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(root + '/assets/' + f, 'utf8'))
  .join('');
for (const token of ['.bg-primary', '.text-destructive', '.text-foreground', 'outline-ring'])
  assert.ok(css.includes(token), 'Missing ' + token + ' in ' + root);

if (!book) {
  const size = (ext) =>
    readdirSync(root + '/assets')
      .filter((file) => file.endsWith(ext))
      .reduce((bytes, file) => bytes + gzipSync(readFileSync(root + '/assets/' + file)).length, 0);
  const js = size('.js'),
    styles = size('.css');
  console.log(JSON.stringify({ event: 'client.gzip', js, styles }));
  assert(js > 0 && js <= 200 * 1024, 'JavaScript exceeds 200 KiB gzip');
  assert(styles > 0 && styles <= 8 * 1024, 'CSS exceeds 8 KiB gzip');
}
