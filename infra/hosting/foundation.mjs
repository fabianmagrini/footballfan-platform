import budget from './bootstrap/personal-budget.json' with { type: 'json' };
import { forecast } from '../profiles/readiness.mjs';
import { foundation, requireMatch } from './execution.mjs';

export function readiness() {
  const resources = foundation();
  requireMatch(resources.length === 34 && new Set(resources).size === 34);
  const base = forecast(),
    stress = forecast({ hours: 744, fx: 0.6 });
  return {
    scope: 'personal-gcp-05-06',
    decision: 'hold',
    provision: false,
    hosting: false,
    resources,
    budget,
    hostingForecastAUD: {
      base: base.combinedAUD,
      stressGoogle: stress.googleAUD,
      stressGoogleRemaining: stress.remaining.google / 100
    },
    beforeRequest: [
      'Clean commit and independently reviewed first seed',
      'Confirm effective privileges, parent, billing authority and recovery access',
      'Verify organisation logging storageLocation is australia-southeast1 before both projects',
      'Confirm regional defaults and a single budget owner'
    ],
    ownerDecision: 'pending',
    stopAfterSeed: [
      'Verify both new projects, budget delivery and inherited access',
      'Review empty backends and encrypted copies before migration',
      'Verify writer isolation, locks and recovery before hosting'
    ],
    excluded: [
      'Existing project changes',
      'Organization policy changes',
      'Federation',
      'Workloads',
      'DNS and edge',
      'Production'
    ]
  };
}

import { foundationReview, foundationDecision } from '../../packages/contracts/dist/bootstrap.js';
import { checkSeed, digest } from './execution.mjs';

export function requestReview(suffix, commit, input, files, env, now = Date.now()) {
  requireMatch(typeof commit === 'string' && /^[0-9a-f]{40}$/.test(commit));
  const review = foundationReview.parse(input);
  checkSeed(['personal', suffix, 'bootstrap'], review.seed, files, env, now);
  const { parent, observedAt } = review.loggingDefault;
  requireMatch(
    parent === review.seed.execution.parent &&
      Date.parse(review.seed.execution.reviewed) <= Date.parse(observedAt) &&
      Date.parse(observedAt) <= now
  );
  const report = readiness();
  const scope = 'personal-gcp-05-06-first-seed-only';
  const request = digest(JSON.stringify({ scope, commit, suffix, review, report }));
  return {
    ...report,
    scope,
    commit,
    request,
    expires: review.seed.execution.expires,
    reviewed: review.seed.execution.reviewed,
    loggingObservedAt: observedAt,
    ownerBinding: digest(review.owner)
  };
}

// A receipt comparison cannot establish the identity of the person who submitted it.
export function compareDecision(report, input, now = Date.now()) {
  const receipt = foundationDecision.parse(input);
  const time = Date.parse(receipt.decided);
  requireMatch(
    receipt.scope === report.scope &&
      receipt.request === report.request &&
      digest(receipt.owner) === report.ownerBinding &&
      Date.parse(report.reviewed) <= time &&
      Date.parse(report.loggingObservedAt) <= time &&
      time <= now &&
      now < Date.parse(report.expires)
  );
  return {
    ...report,
    ownerDecision: receipt.decision === 'approve' ? 'approval-record-matches' : 'declined'
  };
}
