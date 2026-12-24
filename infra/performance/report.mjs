import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { evaluate, journeys, baselineBytes } from './gates.mjs';

const read = (name) => JSON.parse(readFileSync('performance-results/' + name + '.json', 'utf8'));
const assets = 'apps/web/dist/client/assets/';
const bytes = {};
for (const ext of Object.keys(baselineBytes)) {
  bytes[ext] = readdirSync(assets, { recursive: true })
    .filter((file) => file.endsWith('.' + ext))
    .reduce((sum, file) => sum + gzipSync(readFileSync(assets + file)).length, 0);
}
const result = evaluate(
  Object.fromEntries(journeys.map((name) => [name, read(name)])),
  read('load'),
  bytes
);
const report = JSON.stringify({ ...result, commit: process.env.GITHUB_SHA ?? 'local' }, null, 2);
writeFileSync('performance-results/summary.json', report);
console.log(report);
if (result.failures.length) process.exitCode = 1;
