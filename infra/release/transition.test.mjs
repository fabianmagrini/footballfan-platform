import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepare, authorize } from './control.mjs';
import { repo } from './approval.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { candidate, roles } from '../candidate.mjs';
import { planTransition } from './transition.mjs';
const now = Date.now(),
  at = new Date(now).toISOString();
function lock(letter) {
  return candidate(
    letter.repeat(40),
    'linux/amd64',
    Object.fromEntries(
      roles.map((role) => [
        role,
        'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@sha256:' + letter.repeat(64)
      ])
    )
  );
}
function scanned(item) {
  return {
    ...item,
    scans: Object.fromEntries(
      roles.map((role) => [
        role,
        {
          role,
          ref: item.images[role],
          at,
          database: at,
          digest: item.digest,
          config: 'sha256:' + '3'.repeat(64),
          scanner: '0.76.2',
          findings: 0
        }
      ])
    )
  };
}
const current = lock('a'),
  baseline = scanned(lock('b'));
const rehearsal = {
  current,
  baseline,
  passed: ['baseline', 'promotion', 'rollback'],
  at,
  baselineRun: '12'
};
const common = {
  environment: 'production',
  changeId: crypto.randomUUID(),
  observedAt: at,
  schemaCompatible: true,
  backupVerified: true,
  destinationHealthy: true,
  workersPaused: true,
  changeRecord: 'change-1'
};
const promote = {
  ...common,
  action: 'promote',
  activeDigest: baseline.digest,
  rollbackReady: true,
  canaryPercent: 5
};
const rollback = {
  ...common,
  action: 'rollback',
  activeDigest: current.digest,
  incident: 'incident-1',
  writesReconciled: true
};
const evidence = { ...scanned(current), checks: { rollback: { at } } };
const plan = (change = promote, drill = rehearsal, record = evidence) =>
  planTransition(drill, change, current.commit, record, now);
test('promotion fixes a canary and rollback reverses only the rehearsed pair', () => {
  const a = plan(),
    b = plan(rollback, rehearsal, null);
  assert.equal(a.to, b.from);
  assert.equal(b.to, a.from);
  assert.deepEqual(b.images, baseline.images);
  assert.notEqual(a.fingerprint, b.fingerprint);
  assert.notEqual(a.fingerprint, plan({ ...promote, canaryPercent: 6 }).fingerprint);
  assert.notEqual(a.fingerprint, plan(promote, rehearsal, { ...evidence, extra: 1 }).fingerprint);
});
test('reject drift, unsafe switches, incomplete rehearsal, stale scans and unverified recovery', () => {
  for (const patch of [
    { activeDigest: current.digest },
    { schemaCompatible: false },
    { backupVerified: false },
    { destinationHealthy: false },
    { workersPaused: false },
    { rollbackReady: false },
    { canaryPercent: 11 },
    { observedAt: new Date(now - 1800001).toISOString() }
  ])
    assert.throws(() => plan({ ...promote, ...patch }));
  for (const patch of [
    { passed: ['promotion'] },
    { baselineRun: '0' },
    { baseline: scanned(current) },
    { baseline: { ...baseline, scans: {} } },
    { at: new Date(now - 86400001).toISOString() }
  ])
    assert.throws(() => plan(promote, { ...rehearsal, ...patch }));
  assert.throws(() => plan({ ...rollback, writesReconciled: false }));
  assert.throws(() => plan(promote, rehearsal, null));
  assert.throws(() => plan(promote, rehearsal, baseline));
});

function setup(t, change) {
  const dir = mkdtempSync(join(tmpdir(), 'ff-plan-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (name, value) => writeFileSync(join(dir, name + '.json'), JSON.stringify(value));
  put('transition', change);
  put('rehearsal', rehearsal);
  if (change.action === 'promote') put('evidence', evidence);
  const env = { name: 'release-approval', id: 2 };
  const fingerprint = plan(change).fingerprint;
  const calls = [];
  const deps = {
    git: () => current.commit,
    clock: () => now,
    verify: (ref, sha) => calls.push([ref, sha]),
    validate: async () => [],
    get: (path) => {
      if (path === 'branches/main') return { protected: true, commit: { sha: current.commit } };
      if (path.startsWith('actions/workflows/ci.yml/'))
        return {
          workflow_runs: [{ head_sha: current.commit, conclusion: 'success', status: 'completed' }]
        };
      if (path === 'actions/runs/1')
        return {
          id: 1,
          repository: { full_name: repo },
          path: '.github/workflows/release-approval.yml',
          event: 'workflow_dispatch',
          head_branch: 'main',
          head_sha: current.commit,
          status: 'completed',
          conclusion: 'success',
          run_attempt: 1,
          display_title: 'Release ' + change.action + ' ' + fingerprint,
          created_at: at,
          actor: { id: 3 }
        };
      if (path === 'environments/release-approval')
        return {
          ...env,
          protection_rules: [
            {
              type: 'required_reviewers',
              prevent_self_review: true,
              reviewers: [{ type: 'User', reviewer: { id: 4 } }]
            }
          ]
        };
      if (path === 'actions/runs/1/approvals')
        return [{ state: 'approved', environments: [env], user: { type: 'User', id: 4 } }];
      throw Error('Unexpected endpoint');
    }
  };
  return { dir, deps, put, calls };
}
for (const change of [promote, rollback])
  test(change.action + ' requires a fresh, single-use authorization', async (t) => {
    const { dir, deps, calls } = setup(t, change);
    const result = await authorize(dir, '1', dir, deps);
    assert.equal(result.action, change.action);
    assert.equal(calls.length, 4);
    assert.deepEqual(
      calls.slice(1),
      roles.map((role) => ['oci://' + baseline.images[role], baseline.commit])
    );
    const receipt = JSON.parse(readFileSync(join(dir, change.changeId + '.json'), 'utf8'));
    assert.equal(receipt.plan.fingerprint, plan(change).fingerprint);
    await assert.rejects(authorize(dir, '1', dir, deps), { code: 'EEXIST' });
  });
test('reject failed evidence, attestations, CI, branch drift and post-review changes', async (t) => {
  const { dir, deps, put } = setup(t, promote);
  for (const patch of [
    { validate: async () => ['operations'] },
    {
      verify: () => {
        throw Error('bad provenance');
      }
    },
    { get: () => ({ protected: false }) },
    { get: () => ({ protected: true, commit: { sha: baseline.commit } }) },
    {
      get: (path) =>
        path.startsWith('actions/workflows/')
          ? {
              workflow_runs: [
                { head_sha: current.commit, conclusion: 'failure', status: 'completed' }
              ]
            }
          : deps.get(path)
    }
  ])
    await assert.rejects(prepare(dir, { ...deps, ...patch }));
  put('transition', { ...promote, canaryPercent: 9 });
  await assert.rejects(authorize(dir, '1', dir, deps));
});

test('review binds the exact signed rehearsal and evidence bytes', async (t) => {
  const { dir, deps, put } = setup(t, promote);
  for (const [name, value] of Object.entries({ evidence, rehearsal })) {
    writeFileSync(join(dir, name + '.json'), JSON.stringify(value) + '\n');
    await assert.rejects(authorize(dir, '1', dir, deps));
    put(name, value);
  }
  await authorize(dir, '1', dir, deps);
});
