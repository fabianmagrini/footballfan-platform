import assert from 'node:assert/strict';
import { deploymentImages } from './images.mjs';

// Local rehearsal only. The adapter must fence every operation by change ID
// and expected digest. No deployment credentials or provider commands here.
export async function rehearsePersonal(input, adapter, now = Date.now) {
  const { baseline, candidate, changeId, profile } = structuredClone(input);
  assert.equal(profile, 'personal');
  assert.match(changeId, /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/);
  const before = deploymentImages(baseline, now());
  const after = deploymentImages(candidate, now());
  assert.notEqual(baseline.commit, candidate.commit);
  assert(before.web !== after.web || before.api !== after.api);
  const from = baseline.digest,
    to = candidate.digest;
  const signal = AbortSignal.timeout(120000);
  async function step(name, digest) {
    signal.throwIfAborted();
    const args = Object.freeze({ changeId, digest, signal });
    const evidence = await new Promise((resolve, reject) => {
      const expired = () => reject(Error('Rehearsal deadline exceeded'));
      signal.addEventListener('abort', expired, { once: true });
      Promise.resolve()
        .then(() => adapter[name](args))
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', expired));
    });
    signal.throwIfAborted();
    assert.equal(evidence?.changeId, changeId);
    assert.equal(evidence.digest, digest);
    return evidence;
  }
  async function guarded(digest) {
    const status = await step('observe', digest);
    for (const key of [
      'held',
      'monitorHealthy',
      'maintenanceAccess',
      'jobsPaused',
      'schemaCompatible',
      'backupVerified',
      'writesReconciled'
    ])
      assert.equal(status[key], true, key);
  }
  async function retire(digest) {
    await guarded(digest);
    const result = await step('drain', digest);
    assert.equal(result.inFlight, 0);
    assert.equal(result.sessions, 0);
    assert.equal(result.reconnectBlocked, true);
    assert.equal(result.cleanExit, true);
    await guarded(digest);
  }
  async function verify(digest) {
    await guarded(digest);
    const checks = await step('verify', digest);
    const keys = [
      'ready',
      'anonymousDenied',
      'signIn',
      'sessionContinuity',
      'reader',
      'writeVerified'
    ];
    for (const key of keys) assert.equal(typeof checks[key], 'boolean', key);
    return keys.every((key) => checks[key]);
  }
  async function start(record) {
    deploymentImages(record, now());
    assert.equal((await step('start', record.digest)).started, true);
  }
  assert.equal((await step('hold', from)).held, true);
  await retire(from);
  await start(candidate);
  // Only a known unhealthy candidate can take this automatic recovery path.
  // Incomplete transition, fencing or write evidence stops with admission held.
  const rollback = !(await verify(to));
  if (rollback) {
    await retire(to);
    await start(baseline);
    assert(await verify(from), 'Baseline verification failed');
  }
  const selected = rollback ? baseline : candidate;
  await guarded(selected.digest);
  deploymentImages(selected, now());
  assert.equal((await step('reopen', selected.digest)).opened, true);
  return {
    changeId,
    digest: selected.digest,
    outcome: rollback ? 'rolled-back' : 'replaced',
    rehearsal: true
  };
}
