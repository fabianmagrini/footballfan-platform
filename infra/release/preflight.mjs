import {
  prerequisiteIds,
  preflightEvidence,
  stateTarget
} from '../../packages/contracts/dist/bootstrap.js';
import { plan } from '../profiles/plan.mjs';
import { target } from '../hosting/backend.mjs';
import { blockers } from '../release.mjs';
import { approvals } from '../../apps/worker/dist/rights.js';

// Offline evidence inventory only. Live signature and promotion checks stay in RC-12.
export function qualify(profile, suffix, commit, record, reviews, now = Date.now()) {
  const args = stateTarget.parse([profile, suffix, 'hosting']);
  const project = 'ff-staging-' + profile + '-' + suffix;
  const capacity = plan(profile);
  const parsed = preflightEvidence.safeParse(reviews);
  const file = parsed.success ? parsed.data : null;
  const match =
    file &&
    file.profile === profile &&
    file.project === project &&
    file.commit === commit &&
    file.digest === record?.digest &&
    record.commit === commit;
  const outstanding = prerequisiteIds.filter((id) => {
    const item = match && file.reviews[id];
    if (!item || !item.approved) return true;
    const age = now - Date.parse(item.at);
    return !(age >= 0 && age <= 7 * 86400000);
  });
  const missing = blockers(record, commit, now);
  const holds = [];
  if (!approvals.length) holds.push('no approved external feeds');
  if (capacity.forecast.monthly > capacity.forecast.target) holds.push('forecast exceeds target');
  if (capacity.gates.includes('exceeds reviewed OP forecast ceiling'))
    holds.push('estimate exceeds reviewed ceiling');
  return {
    profile,
    project,
    commit,
    backend: target(args).bucket,
    decision:
      outstanding.length || missing.length || holds.length ? 'hold' : 'ready-for-release-review',
    provision: false,
    activation: false,
    targetAUD: capacity.forecast.target,
    estimatedAUD: capacity.forecast.monthly,
    risks: capacity.gates,
    holds,
    outstanding,
    missingReleaseEvidence: missing
  };
}
