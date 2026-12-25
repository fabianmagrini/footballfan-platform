import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
export const repo = 'fabianmagrini/footballfan-platform';
const environment = 'release-approval';
export function api(path) {
  return JSON.parse(
    execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repo + '/' + path], {
      encoding: 'utf8',
      timeout: 30000,
      stdio: ['ignore', 'pipe', 'pipe']
    })
  );
}
export function verifyApproval(plan, id, get = api, now = Date.now()) {
  assert(typeof id === 'string' && /^[1-9]\d*$/.test(id));
  const run = get('actions/runs/' + id);
  assert.equal(String(run.id), id);
  assert.equal(run.repository.full_name, repo);
  assert.equal(run.path, '.github/workflows/release-approval.yml');
  assert.equal(run.event, 'workflow_dispatch');
  assert.equal(run.head_branch, 'main');
  assert.equal(run.head_sha, plan.commit);
  assert.equal(run.status, 'completed');
  assert.equal(run.conclusion, 'success');
  assert.equal(run.run_attempt, 1);
  assert.equal(run.display_title, 'Release ' + plan.change.action + ' ' + plan.fingerprint);
  const created = Date.parse(run.created_at),
    observed = Date.parse(plan.change.observedAt);
  assert(created >= observed && created <= now && now - observed <= 1800000);
  const env = get('environments/' + environment);
  assert.equal(env.name, environment);
  assert(Number.isSafeInteger(env.id));
  const rule = env.protection_rules.find((r) => r.type === 'required_reviewers');
  const solo = rule?.prevent_self_review === false;
  if (solo) {
    assert.equal(env.can_admins_bypass, false);
    assert.equal(rule.reviewers.length, 1);
    assert.equal(rule.reviewers[0].reviewer.id, 1428227);
  } else assert.equal(rule?.prevent_self_review, true);
  const history = get('actions/runs/' + id + '/approvals');
  assert.equal(history.length, 1);
  const [review] = history;
  assert.equal(review.state, 'approved');
  assert(review.environments.some((e) => e.id === env.id && e.name === environment));
  const reviewer = review.user.id;
  assert(
    Number.isSafeInteger(reviewer) &&
      Number.isSafeInteger(run.actor.id) &&
      (solo ? reviewer === 1428227 && run.actor.id === reviewer : reviewer !== run.actor.id)
  );
  assert.equal(review.user.type, 'User');
  assert(rule.reviewers.some((r) => r.type === 'User' && r.reviewer.id === reviewer));
  return reviewer;
}
