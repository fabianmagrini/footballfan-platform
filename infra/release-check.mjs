import { dirname } from 'node:path';
import { verifyEvidence } from './security/inventory.mjs';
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
if (missing.length === 0) {
  try {
    verifyEvidence(dirname(process.argv[2]), record);
  } catch {
    missing.push('supplyChain');
  }
}
console.log(JSON.stringify({ event: 'release.check', missing }));
if (missing.length) process.exitCode = 1;
