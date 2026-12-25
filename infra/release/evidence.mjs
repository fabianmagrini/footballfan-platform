import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { blockers, checks } from '../release.mjs';
import { verifyEvidence } from '../security/inventory.mjs';
export const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
export const checksum = (bytes) => createHash('sha256').update(bytes).digest('hex');

export async function validateRelease(record, dir, commit, now = Date.now()) {
  const missing = new Set(blockers(record, commit, now));
  if (!missing.has('aiEvaluation')) {
    try {
      const { validAudit } = await import('../../evaluations/audit.mjs');
      if (!validAudit(record, join(dir, 'ai-audit.json'), now)) missing.add('aiEvaluation');
    } catch {
      missing.add('aiEvaluation');
    }
  }
  try {
    const { operationalBlockers } = await import('../operations.mjs');
    for (const item of operationalBlockers(record, dir, now)) missing.add(item);
  } catch {
    missing.add('operations');
  }
  if (!missing.size) {
    try {
      verifyEvidence(dir, record);
    } catch {
      missing.add('supplyChain');
    }
  }
  return [...missing];
}
export function assemble(dir) {
  const signed = read(dir, 'scanned.json');
  const approvals = read(dir, 'checks.json');
  if (
    'checks' in signed ||
    Object.keys(approvals).length !== checks.length ||
    checks.some((key) => !Object.hasOwn(approvals, key))
  )
    throw Error('Invalid checklist');
  return { ...signed, checks: approvals };
}
export function save(dir, record) {
  const bytes = JSON.stringify(record, null, 2) + '\n';
  writeFileSync(join(dir, 'evidence.json'), bytes, { flag: 'wx', mode: 0o600 });
  return checksum(bytes);
}
