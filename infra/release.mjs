import { validScans } from './scan.mjs';
import { candidate } from './candidate.mjs';
export const checks = [
  'ci',
  'dependencyScan',
  'sourceScan',
  'imageScan',
  'stagingLoad',
  'stagingRecovery',
  'accessibility',
  'webVitals',
  'alerts',
  'rollback',
  'p0Acceptance',
  'aiEvaluation',
  'retention',
  'sourceRights',
  'moderationCoverage',
  'editorialCoverage',
  'operations'
];
export function blockers(record, commit, now = Date.now()) {
  const missing = [];
  if (!/^[a-f0-9]{40}$/.test(commit ?? '') || record?.commit !== commit) missing.push('commit');
  try {
    if (candidate(record.commit, record.platform, record.images).digest !== record.digest)
      missing.push('digest');
  } catch {
    missing.push('digest');
  }
  for (const name of checks) {
    const item = record?.checks?.[name];
    const age = now - Date.parse(item?.at);
    if (
      item?.passed !== true ||
      typeof item.at !== 'string' ||
      !item.at.endsWith('Z') ||
      typeof item.evidence !== 'string' ||
      typeof item.owner !== 'string' ||
      !item.owner.trim() ||
      !/^https:\/\/[^\s/]+\/.+/.test(item.evidence ?? '') ||
      !(age >= 0 && age <= 7 * 86400000) ||
      item.commit !== commit ||
      item.digest !== record?.digest ||
      (name === 'imageScan' && !validScans(record, now))
    )
      missing.push(name);
  }
  return missing;
}
