import { join, dirname } from 'node:path';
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
if (!missing.includes('aiEvaluation')) {
  try {
    const { validAudit } = await import('../evaluations/audit.mjs');
    if (!validAudit(record, join(dirname(process.argv[2]), 'ai-audit.json')))
      missing.push('aiEvaluation');
  } catch {
    missing.push('aiEvaluation');
  }
}
if (process.argv[2]) {
  try {
    const { operationalBlockers } = await import('./operations.mjs');
    for (const name of operationalBlockers(record, dirname(process.argv[2])))
      if (!missing.includes(name)) missing.push(name);
  } catch {
    if (!missing.includes('operations')) missing.push('operations');
  }
}
if (missing.length === 0) {
  try {
    verifyEvidence(dirname(process.argv[2]), record);
  } catch {
    missing.push('supplyChain');
  }
}
console.log(JSON.stringify({ event: 'release.check', missing }));
if (missing.length) process.exitCode = 1;
