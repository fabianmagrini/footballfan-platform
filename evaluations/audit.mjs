import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { auditSchema } from '../packages/contracts/dist/index.js';
import { measure } from './metrics.mjs';

const fields = ['covered', 'supported', 'critical'];

export function assess(input, now = Date.now()) {
  const audit = auditSchema.parse(input);
  const { labels, reviews, adjudicator, reviewedAt, commit, digest } = audit;
  const result = measure(labels);
  const blockers = new Set(result.blockers);
  if (!audit.rightsCleared) blockers.add('rights');
  if (new Set([adjudicator, ...reviews.map((r) => r.reviewer)]).size !== 3)
    blockers.add('reviewer-independence');
  const ids = new Set([...labels.pairs, ...labels.claims, ...labels.safety].map((r) => r.id));
  if (
    ids.size !== labels.pairs.length + labels.claims.length + labels.safety.length ||
    ids.size !== audit.observations.length ||
    audit.developmentIds.some((id) => ids.has(id))
  )
    blockers.add('sample-overlap');
  const end = Date.parse(reviewedAt);
  if (
    end > now ||
    end < Date.parse(labels.holdoutFrom) ||
    audit.observations.some(
      ({ id, observedAt }) =>
        !ids.has(id) ||
        Date.parse(observedAt) < Date.parse(labels.holdoutFrom) ||
        Date.parse(observedAt) > end
    )
  )
    blockers.add('sample-window');
  if (!labels.pairs.some((p) => !p.sameEvent)) blockers.add('missing-negative-pairs');
  const [left, right] = reviews.map((r) => new Map(r.claims.map((c) => [c.id, c])));
  if (left.size !== labels.claims.length || right.size !== labels.claims.length)
    blockers.add('incomplete-review');
  let disagreements = 0;
  for (const claim of labels.claims) {
    const a = left.get(claim.id),
      b = right.get(claim.id);
    if (!a || !b) blockers.add('incomplete-review');
    else {
      if (fields.some((field) => a[field] !== b[field])) disagreements++;
      if (fields.some((field) => a[field] === b[field] && claim[field] !== a[field]))
        blockers.add('consensus-overridden');
    }
  }
  return {
    ...result,
    commit,
    digest,
    reviewedAt,
    disagreements,
    claims: labels.claims.length,
    blockers: [...blockers],
    thresholdsMet: blockers.size === 0
  };
}

export function readAudit(path, now = Date.now()) {
  const bytes = readFileSync(path);
  const auditSha256 = createHash('sha256').update(bytes).digest('hex');
  return { ...assess(JSON.parse(bytes.toString('utf8')), now), auditSha256 };
}

export function validAudit(record, path, now = Date.now()) {
  try {
    const item = record.checks.aiEvaluation;
    const report = readAudit(path, now);
    return (
      report.thresholdsMet &&
      report.commit === record.commit &&
      report.digest === record.digest &&
      report.auditSha256 === item.auditSha256 &&
      Date.parse(report.reviewedAt) <= Date.parse(item.at)
    );
  } catch {
    return false;
  }
}
