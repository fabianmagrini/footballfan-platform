import { checkLaunch } from './personal-plan.mjs';
import {
  prerequisiteIds,
  preflightEvidence,
  stateTarget
} from '../../packages/contracts/dist/bootstrap.js';
import { forecast } from '../profiles/readiness.mjs';
import { cloudflareTarget, combinedTarget } from '../profiles/personal.mjs';
import { plan } from '../profiles/plan.mjs';
import { target } from '../hosting/backend.mjs';
import { blockers } from '../release.mjs';
import { approvals } from '../../apps/worker/dist/rights.js';

// Offline evidence inventory only. Live signature and promotion checks stay in RC-12.
export function qualify(profile, suffix, commit, record, reviews, now = Date.now(), launchFiles) {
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
  const personal = profile === 'personal';
  const base = personal ? forecast() : null;
  const stress = personal ? forecast({ hours: 744, fx: 0.6 }) : null;
  if (personal) {
    try {
      if (!match || !file.personalPlan || outstanding.includes('PRE-08')) throw Error();
      checkLaunch(args, record, file.personalPlan, launchFiles, now);
    } catch {
      holds.push('missing or invalid reviewed Personal hosting plan');
    }
    if (base.decision === 'over budget')
      holds.push('Personal forecast exceeds a provider or combined cap');
    if (stress.decision === 'over budget')
      holds.push('Personal stress forecast exceeds a provider or combined cap');
    if (!/^[0-9a-f]{8}$/.test(suffix)) holds.push('use the reviewed Personal project suffix');
  }
  if (!approvals.length) holds.push('no approved external feeds');
  if (!personal && capacity.forecast.monthly > capacity.forecast.target)
    holds.push('forecast exceeds target');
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
    targetAUD: personal ? combinedTarget : capacity.forecast.target,
    estimatedAUD: personal ? base.combinedAUD : capacity.forecast.monthly,
    ...(personal
      ? {
          forecastScope: 'Personal continuous service including GST, Workers Free and no NAT',
          providerCapsAUD: { google: capacity.forecast.target, cloudflare: cloudflareTarget },
          baseAUD: { google: base.googleAUD, cloudflare: base.cloudflareAUD },
          stressAUD: {
            google: stress.googleAUD,
            cloudflare: stress.cloudflareAUD,
            combined: stress.combinedAUD
          },
          remainingCents: base.remaining,
          stressRemainingCents: stress.remaining
        }
      : {}),
    risks: capacity.gates,
    holds,
    outstanding,
    missingReleaseEvidence: missing
  };
}
