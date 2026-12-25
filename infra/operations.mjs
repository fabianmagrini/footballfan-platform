import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  operationsSchema,
  operationChecks,
  incidents,
  governanceSchema,
  registrySnapshot
} from '../packages/contracts/dist/index.js';

export function verifyRights(snapshot, policy, now = Date.now()) {
  const { sources, capturedAt } = registrySnapshot.parse(snapshot);
  const { grants, retention } = governanceSchema.parse(policy);
  const time = Date.parse(capturedAt);
  if (time > now || now - time > 7 * 86400000 || sources.length !== grants.length) return false;
  const lookup = new Map(grants.map((grant) => [grant.id, grant]));
  return sources.every((source) => {
    const grant = lookup.get(source.id);
    return (
      grant &&
      grant.version === source.version &&
      grant.terms === source.terms &&
      grant.domain === source.domain &&
      Date.parse(source.reviewedAt) <= time &&
      Date.parse(grant.expiresAt) > now &&
      retention.schedule.source.days <= grant.retentionDays &&
      source.enabledUses.includes('links') &&
      source.enabledUses.every((use) => grant.approvedUses.includes(use))
    );
  });
}

const week = 7 * 86400000;
export const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function assessOperations(input, snapshot, now = Date.now()) {
  const data = operationsSchema.parse(input);
  const registry = registrySnapshot.parse(snapshot);
  const failures = new Set();
  if (!verifyRights(registry, data.governance, now)) failures.add('sourceRights');
  let completed = Date.parse(registry.capturedAt);
  for (const scenario of incidents) {
    const drill = data.exercises[scenario];
    const times = [drill.detected, drill.acknowledged, drill.contained, drill.verified].map((t) =>
      Date.parse(t)
    );
    if (
      times[0] < now - week ||
      times[3] > now ||
      times.some((time, i) => i > 0 && time < times[i - 1])
    )
      failures.add(scenario);
    completed = Math.max(completed, times[3]);
    if (scenario === 'recovery') {
      const loss = times[0] - Date.parse(data.recoveryPoint);
      if (loss < 0 || loss > 86400000 || times[3] - times[0] > 4 * 3600000)
        failures.add('recovery');
    }
  }
  for (const [team, duty] of Object.entries(data.coverage)) {
    if (
      duty.primary === duty.backup ||
      Date.parse(duty.from) > now ||
      Date.parse(duty.through) <= now
    )
      failures.add(team);
  }
  for (const check of operationChecks) {
    const approved = Date.parse(data.approvals[check].at);
    if (approved < completed || approved > now) failures.add(check);
  }
  return [...failures];
}

export function inspectOperations(dir, now = Date.now()) {
  const bytes = readFileSync(join(dir, 'operations.json'));
  const registry = readFileSync(join(dir, 'source-registry.json'));
  const data = operationsSchema.parse(JSON.parse(bytes.toString('utf8')));
  if (hash(registry) !== data.registrySha256) throw Error('Registry changed');
  const failures = assessOperations(data, JSON.parse(registry.toString('utf8')), now);
  return { data, failures, operationsSha256: hash(bytes) };
}
export function operationalBlockers(record, dir, now = Date.now()) {
  try {
    const { data, failures, operationsSha256 } = inspectOperations(dir, now);
    if (failures.length || data.commit !== record.commit || data.digest !== record.digest)
      return [...operationChecks];
    return operationChecks.filter((name) => {
      const item = record.checks[name],
        approval = data.approvals[name];
      return (
        !item ||
        item.operationsSha256 !== operationsSha256 ||
        item.owner !== approval.owner ||
        item.at !== approval.at ||
        item.evidence !== approval.evidence
      );
    });
  } catch {
    return [...operationChecks];
  }
}
