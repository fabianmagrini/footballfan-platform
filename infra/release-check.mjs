import { readFileSync } from 'node:fs';
import { cleanCommit } from './candidate.mjs';
import { blockers } from './release.mjs';
let record = {},
  commit = '';
try {
  if (process.argv[2]) record = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  commit = cleanCommit();
} catch {
  console.error('Clean checkout, release evidence or commit unavailable');
}
const missing = blockers(record, commit);
console.log(JSON.stringify({ event: 'release.check', missing }));
if (missing.length) process.exitCode = 1;
