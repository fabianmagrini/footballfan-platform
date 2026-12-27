import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';

const bootstrap = 'infra/hosting/bootstrap/';
const workflow = parse(readFileSync('.github/workflows/gcp-federation.yml', 'utf8'));

test('the actual workflow guard rejects swapped profiles, invalid names and injected values', () => {
  const guard = workflow.jobs.probe.steps[0].run;
  const check = (profile, id, number = '123456789012') =>
    spawnSync('bash', ['-e', '-c', guard], {
      env: { PATH: '/usr/bin:/bin', PROFILE: profile, PROJECT_ID: id, PROJECT_NUMBER: number }
    }).status;
  for (const profile of ['personal', 'beta', 'production']) {
    const id = 'ff-staging-' + profile + '-demo42';
    assert.equal(check(profile, id), 0);
    assert.equal(check(profile, id, 'invalid'), 1);
    assert.equal(check(profile, id, '123456/other'), 1);
    assert.equal(check(profile, 'ff-state-' + profile + '-demo42'), 1);
  }
  for (const profile of ['local', '.*', 'beta', 'personal\n'])
    assert.equal(check(profile, 'ff-staging-personal-demo42'), 1);
});

test('synthetic substitutions fail each static claim constraint', () => {
  const policy = JSON.parse(readFileSync(bootstrap + 'github-claims.json', 'utf8'));
  const approved = {
    repository_id: '1508136789',
    repository_owner_id: '1428227',
    repository: 'fabianmagrini/footballfan-platform',
    repository_owner: 'fabianmagrini',
    actor_id: '1428227',
    ref: 'refs/heads/main',
    ref_type: 'branch',
    event_name: 'workflow_dispatch',
    runner_environment: 'github-hosted',
    run_attempt: '1',
    workflow_ref:
      'fabianmagrini/footballfan-platform/.github/workflows/gcp-federation.yml@refs/heads/main'
  };
  const matches = (claims) =>
    Object.entries(policy).every(([name, value]) => claims[name] === value);
  assert.ok(matches(approved));
  for (const name of Object.keys(approved)) {
    const missing = { ...approved };
    delete missing[name];
    assert.equal(matches(missing), false, name);
    assert.equal(matches({ ...approved, [name]: 'other' }), false, name);
  }
  for (const patch of [
    { ref: 'refs/tags/main' },
    { event_name: 'pull_request' },
    { runner_environment: 'self-hosted' },
    { run_attempt: '2' },
    { workflow_ref: approved.workflow_ref.replace('gcp-federation', 'candidates') }
  ]) {
    assert.equal(matches({ ...approved, ...patch }), false);
  }
});

test('bootstrap grants no deployment roles, state access or service account keys to the probe', () => {
  const files = readdirSync(bootstrap).filter((f) => f.endsWith('.tf'));
  const source = files.map((f) => readFileSync(bootstrap + f, 'utf8')).join('\n');
  assert.doesNotMatch(
    source,
    /resource\s+"google_(?:service_account_key|project_iam_(?:member|binding|policy))"/
  );
  assert.equal(source.match(/resource\s+"google_iam_workload_identity_pool_provider"/g)?.length, 1);
  assert.equal(source.match(/resource\s+"google_service_account_iam_member"/g)?.length, 1);
  for (const file of files.filter((f) => f !== 'federation.tf'))
    assert.doesNotMatch(
      readFileSync(bootstrap + file, 'utf8'),
      /google_service_account\.probe|ff-github-probe/
    );
  const suite = readFileSync(bootstrap + 'federation.tftest.hcl', 'utf8');
  assert.match(suite, /^mock_provider "google" \{\}/);
  assert.equal(suite.match(/^run "/gm).length, suite.match(/command\s*=\s*plan/g).length);
});
