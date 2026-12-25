import { dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { cleanCommit } from './candidate.mjs';
import { validateRelease } from './release/evidence.mjs';
let missing;
try {
  const path = process.argv[2];
  const record = JSON.parse(readFileSync(path, 'utf8'));
  let commit = '';
  try {
    commit = cleanCommit();
  } catch {
    console.error('Clean checkout required');
  }
  missing = await validateRelease(record, dirname(path), commit);
} catch {
  missing = ['evidence'];
}
console.log(JSON.stringify({ event: 'release.check', missing }));
if (missing.length) process.exitCode = 1;
