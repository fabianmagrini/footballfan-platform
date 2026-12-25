import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { cleanCommit, roles } from '../candidate.mjs';
import { attest } from '../security/inventory.mjs';
import { api, verifyApproval } from './approval.mjs';
import { planTransition } from './transition.mjs';
import { checksum, read, validateRelease } from './evidence.mjs';

function trustedMain(get, commit, forward) {
  const main = get('branches/main');
  assert.equal(main.protected, true);
  assert.equal(main.commit.sha, commit);
  if (forward) {
    const ci = get(
      'actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=' + commit + '&per_page=1'
    ).workflow_runs[0];
    assert.equal(ci.head_sha, commit);
    assert.equal(ci.conclusion, 'success');
    assert.equal(ci.status, 'completed');
  }
}

// Dependency seams for offline exercises. CLI callers cannot supply a verifier.
export async function prepare(
  dir,
  {
    git = cleanCommit,
    get = api,
    verify = attest,
    validate = validateRelease,
    clock = Date.now
  } = {}
) {
  const commit = git();
  const change = read(dir, 'transition.json');
  const forward = change.action === 'promote';
  const file = join(dir, 'rehearsal.json');
  const bytes = readFileSync(file);
  const rehearsal = JSON.parse(bytes);
  const raw = {
    rehearsal: bytes,
    evidence: forward ? readFileSync(join(dir, 'evidence.json')) : null
  };
  const evidence = forward ? JSON.parse(raw.evidence) : null;
  const build = () => planTransition(rehearsal, change, commit, evidence, clock(), raw);
  build();
  trustedMain(get, commit, forward);
  verify(file, commit);
  assert(readFileSync(file).equals(bytes));
  for (const role of roles)
    verify('oci://' + rehearsal.baseline.images[role], rehearsal.baseline.commit);
  if (forward) assert.deepEqual(await validate(evidence, dir, commit, clock()), []);
  assert.equal(git(), commit);
  return build();
}

export async function authorize(dir, run, ledger, deps = {}) {
  const plan = await prepare(dir, deps);
  const get = deps.get ?? api;
  const reviewer = verifyApproval(plan, run, get, (deps.clock ?? Date.now)());
  trustedMain(get, plan.commit, plan.change.action === 'promote');
  assert.deepEqual(read(dir, 'transition.json'), plan.change);
  for (const key of ['rehearsal', 'evidence']) {
    const expected = plan[key + 'Sha256'];
    if (expected) assert.equal(checksum(readFileSync(join(dir, key + '.json'))), expected);
  }
  const at = (deps.clock ?? Date.now)();
  const expires = Date.parse(plan.change.observedAt) + 1800000;
  assert(at < expires);
  const receipt = {
    plan,
    run,
    reviewer,
    at: new Date(at).toISOString(),
    expires: new Date(expires).toISOString()
  };
  // Atomic reservation in a shared, access-controlled ledger. Never overwrite or reuse.
  writeFileSync(
    join(ledger, plan.change.changeId + '.json'),
    JSON.stringify(receipt, null, 2) + '\n',
    { flag: 'wx', mode: 0o600 }
  );
  return {
    event: 'release.authorized',
    action: plan.change.action,
    fingerprint: plan.fingerprint,
    changeId: plan.change.changeId,
    expires: receipt.expires
  };
}
