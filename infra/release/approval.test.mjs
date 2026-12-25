import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyApproval, repo } from './approval.mjs';
const now = Date.now();
const plan = {
  fingerprint: 'a'.repeat(64),
  change: { action: 'promote', observedAt: new Date(now - 60000).toISOString() },
  commit: 'b'.repeat(40)
};
const env = { id: 11, name: 'release-approval' };
const run = {
  id: 10,
  repository: { full_name: repo },
  event: 'workflow_dispatch',
  head_branch: 'main',
  head_sha: plan.commit,
  path: '.github/workflows/release-approval.yml',
  run_attempt: 1,
  status: 'completed',
  conclusion: 'success',
  display_title: 'Release promote ' + plan.fingerprint,
  created_at: new Date(now).toISOString(),
  actor: { id: 42 }
};
const rule = {
  type: 'required_reviewers',
  prevent_self_review: true,
  reviewers: [{ type: 'User', reviewer: { id: 23 } }]
};
const review = { state: 'approved', user: { id: 23, type: 'User' }, environments: [env] };
function check(r = run, rules = [rule], history = [review], at = now) {
  const data = {
    'actions/runs/10': r,
    'environments/release-approval': { ...env, can_admins_bypass: false, protection_rules: rules },
    'actions/runs/10/approvals': history
  };
  return verifyApproval(plan, '10', (path) => data[path], at);
}
test('only a fresh matching protected review by another named user qualifies', () => {
  assert.equal(check(), 23);
  for (const patch of [
    { actor: { id: 23 } },
    { head_branch: 'other' },
    { head_sha: 'old' },
    { path: 'other' },
    { run_attempt: 2 },
    { conclusion: 'skipped' },
    { event: 'push' },
    { display_title: 'Release rollback ' + plan.fingerprint },
    { display_title: 'Release promote other' },
    { created_at: '2020-01-01T00:00:00Z' }
  ])
    assert.throws(() => check({ ...run, ...patch }));
  assert.throws(() => check(run, [rule], [review], now + 1800000));
});
test('missing protections, bypass, teams, rejection or environment changes fail closed', () => {
  for (const rules of [
    [],
    [{ ...rule, prevent_self_review: false }],
    [{ ...rule, reviewers: [] }],
    [{ ...rule, reviewers: [{ type: 'Team', reviewer: { id: 23 } }] }]
  ])
    assert.throws(() => check(run, rules));
  for (const history of [
    [],
    [review, review],
    [{ ...review, state: 'rejected' }],
    [{ ...review, environments: [{ ...env, id: 22 }] }]
  ])
    assert.throws(() => check(run, [rule], history));
});

test('owner-only approval still requires a matching recorded decision', () => {
  const actor = { id: 1428227, type: 'User' };
  const rules = [
    { ...rule, prevent_self_review: false, reviewers: [{ type: 'User', reviewer: actor }] }
  ];
  const r = { ...run, actor },
    history = [{ ...review, user: actor }];
  assert.equal(check(r, rules, history), actor.id);
  assert.throws(() => check(run, rules, history));
  assert.throws(() => check(r, rules, []));
  assert.throws(() => check(r, rules, [review]));
});
