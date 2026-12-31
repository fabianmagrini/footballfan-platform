import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { candidate, roles } from '../candidate.mjs';
import { rehearsePersonal } from './personal-change.mjs';

function scanned(letter) {
  const at = new Date().toISOString();
  const lock = candidate(
    letter.repeat(40),
    'linux/amd64',
    Object.fromEntries(
      roles.map((role) => [
        role,
        'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@sha256:' + letter.repeat(64)
      ])
    )
  );
  const scans = Object.fromEntries(
    roles.map((role) => [
      role,
      {
        role,
        ref: lock.images[role],
        at,
        database: at,
        digest: lock.digest,
        config: 'sha256:' + '3'.repeat(64),
        scanner: '0.76.2',
        findings: 0
      }
    ])
  );
  return { ...lock, scans };
}
function fixture(patch = () => ({})) {
  const input = {
    profile: 'personal',
    changeId: randomUUID(),
    baseline: scanned('a'),
    candidate: scanned('b')
  };
  let held = false,
    active = input.baseline.digest,
    owner;
  const calls = [];
  const actions = {
    hold({ changeId, digest }) {
      assert(!owner && active === digest);
      owner = changeId;
      held = true;
      return { held };
    },
    observe() {
      return {
        held,
        monitorHealthy: true,
        maintenanceAccess: true,
        jobsPaused: true,
        schemaCompatible: true,
        backupVerified: true,
        writesReconciled: true
      };
    },
    drain({ digest }) {
      assert.equal(active, digest);
      active = null;
      return { inFlight: 0, sessions: 0, reconnectBlocked: true, cleanExit: true };
    },
    start({ digest }) {
      assert.equal(active, null);
      active = digest;
      return { started: true };
    },
    verify({ digest }) {
      assert.equal(active, digest);
      return {
        ready: true,
        anonymousDenied: true,
        signIn: true,
        sessionContinuity: true,
        reader: true,
        writeVerified: true
      };
    },
    reopen({ digest }) {
      assert.equal(active, digest);
      held = false;
      return { opened: true };
    }
  };
  const adapter = Object.fromEntries(
    Object.entries(actions).map(([name, fn]) => [
      name,
      (arg) => {
        if (name !== 'hold') assert(held && owner === arg.changeId);
        const target = arg.digest === input.baseline.digest ? 'old' : 'new';
        calls.push(name + ':' + target);
        return { ...arg, ...fn(arg), ...patch(name, target) };
      }
    ])
  );
  return { input, adapter, calls, held: () => held };
}
test('replacement retires the baseline before starting and opens only the verified revision', async () => {
  const f = fixture();
  const result = await rehearsePersonal(f.input, f.adapter);
  assert.equal(result.digest, f.input.candidate.digest);
  assert.equal(result.outcome, 'replaced');
  assert.deepEqual(
    f.calls.filter((c) => !c.startsWith('observe')),
    ['hold:old', 'drain:old', 'start:new', 'verify:new', 'reopen:new']
  );
  await assert.rejects(rehearsePersonal(f.input, f.adapter));
});
test('candidate failures drain the failed revision and verify the baseline before reopening', async () => {
  for (const key of [
    'ready',
    'anonymousDenied',
    'signIn',
    'sessionContinuity',
    'reader',
    'writeVerified'
  ]) {
    const f = fixture((step, target) =>
      step === 'verify' && target === 'new' ? { [key]: false } : {}
    );
    const result = await rehearsePersonal(f.input, f.adapter);
    assert.equal(result.outcome, 'rolled-back');
    assert.equal(result.digest, f.input.baseline.digest);
    assert.deepEqual(f.calls.filter((c) => !c.startsWith('observe')).slice(-4), [
      'drain:new',
      'start:old',
      'verify:old',
      'reopen:old'
    ]);
  }
});
test('unsafe or uncertain evidence stops in maintenance', async () => {
  for (const [phase, change] of [
    ...[
      'held',
      'monitorHealthy',
      'maintenanceAccess',
      'jobsPaused',
      'schemaCompatible',
      'backupVerified',
      'writesReconciled'
    ].map((k) => ['observe', { [k]: false }]),
    ['drain', { inFlight: 1 }],
    ['drain', { sessions: 1 }],
    ['drain', { reconnectBlocked: false }],
    ['drain', { cleanExit: false }],
    ['start', { started: false }],
    ['verify', { reader: undefined }],
    ['verify', { digest: 'stale' }],
    ['verify', { changeId: randomUUID() }],
    ['verify', { ready: false }]
  ]) {
    const f = fixture((step) => (step === phase ? change : {}));
    await assert.rejects(rehearsePersonal(f.input, f.adapter));
    assert(f.held());
    assert(!f.calls.some((c) => c.startsWith('reopen')));
  }
});
test('reject stale scans, wrong profile and unchanged candidate before changing admission', async () => {
  for (const patch of [
    { profile: 'beta' },
    { changeId: 'bad' },
    { match: true },
    { stale: true }
  ]) {
    const f = fixture();
    if (patch.match) f.input.candidate = f.input.baseline;
    await assert.rejects(
      rehearsePersonal(
        { ...f.input, ...patch },
        f.adapter,
        () => Date.now() + (patch.stale ? 86400001 : 0)
      )
    );
    assert.deepEqual(f.calls, []);
  }
});

test('write ambiguity after a failed probe prevents rollback as well as reopening', async () => {
  let uncertain = false;
  const f = fixture((step) => {
    if (step === 'verify') {
      uncertain = true;
      return { reader: false };
    }
    if (step === 'observe' && uncertain) return { writesReconciled: false };
    return {};
  });
  await assert.rejects(rehearsePersonal(f.input, f.adapter), /writesReconciled/);
  assert(f.held());
  assert(!f.calls.includes('start:old'));
});
test('an ambiguous start cannot trigger a second deployment', async () => {
  const f = fixture();
  f.adapter.start = () => {
    throw Error('unconfirmed');
  };
  await assert.rejects(rehearsePersonal(f.input, f.adapter), /unconfirmed/);
  assert(f.held());
  assert(!f.calls.includes('reopen:new'));
});
