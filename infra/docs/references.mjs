import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { api, database, environment } from './inventory.mjs';
import { costs } from './cost.mjs';
const read = (file) => readFileSync(file, 'utf8');
export const normalize = (s) =>
  s
    .trim()
    .split('\n')
    .map((line) =>
      line
        .split('|')
        .map((cell) => cell.trim().replace(/^-{3,}$/, '---'))
        .join('|')
    )
    .join('\n');
export function references(write = false) {
  for (const [file, generate] of [
    ['docs/architecture/API.md', api],
    ['docs/architecture/DATABASE.md', database],
    ['docs/runbooks/COSTS.md', costs]
  ]) {
    const doc = read(file),
      section = /<!-- inventory -->([\s\S]*?)<!-- end -->/;
    const body = doc.match(section)?.[1];
    assert(body !== undefined, 'Missing inventory markers in ' + file);
    const next = generate();
    if (normalize(body) !== normalize(next)) {
      assert(write, 'Stale inventory in ' + file + '. Run pnpm docs:generate');
      writeFileSync(
        file,
        doc.replace(section, '<!-- inventory -->\n\n' + next + '\n\n<!-- end -->')
      );
    }
  }
  const settings = read('docs/development/CONFIGURATION.md')
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .slice(2)
    .flatMap((line) => line.split('|')[1].trim().split(', '))
    .sort();
  assert.deepEqual(settings, environment(), 'Update configuration reference');
  console.log('Routes, migrations, profiles, costs and environment match');
}
