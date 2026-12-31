import assert from 'node:assert/strict';
import test from 'node:test';

// Decision fixture only. Inputs are already authenticated and normalised by a future adapter.
// A shared Map models an atomic claim, not database isolation or crash recovery.
const job = 'projects/fixture/locations/australia-southeast1/jobs/monitor';
const tick = Date.UTC(2026, 0, 1);
const delivery = { verified: true, jobName: job, scheduledMs: tick };

function receive(records, { verified, jobName, scheduledMs }) {
  if (
    verified !== true ||
    jobName !== job ||
    !Number.isSafeInteger(scheduledMs) ||
    scheduledMs < 0 ||
    scheduledMs % 60000 !== 0
  )
    return 'reject';
  const key = JSON.stringify([jobName, scheduledMs]);
  if (records.has(key)) {
    return records.get(key) === 'complete' ? 'acknowledge' : 'unconfirmed';
  }
  // One configured job. Model the outcome of a serialised, committed claim.
  if ([...records.values()].includes('running')) {
    records.set(key, 'skipped-overlap');
    return 'skip';
  }
  records.set(key, 'running');
  return 'sample';
}

test('same scheduled minute cannot start another snapshot or turn failure into success', () => {
  const records = new Map();
  assert.equal(receive(records, delivery), 'sample');
  const key = JSON.stringify([job, tick]);
  for (const state of ['running', 'failed', 'unknown', 'complete']) {
    records.set(key, state);
    assert.equal(
      receive(records, { ...delivery }),
      state === 'complete' ? 'acknowledge' : 'unconfirmed'
    );
    assert.equal(records.get(key), state);
  }
  assert.equal(records.size, 1);
  assert.equal(receive(records, { ...delivery, scheduledMs: tick + 60000 }), 'sample');
});

test('invalid delivery metadata cannot reserve a scheduled minute', () => {
  const records = new Map();
  for (const patch of [
    { verified: false },
    { jobName: 'other' },
    { jobName: undefined },
    { scheduledMs: null },
    { scheduledMs: NaN },
    { scheduledMs: tick + 1 },
    { scheduledMs: -60000 }
  ]) {
    assert.equal(receive(records, { ...delivery, ...patch }), 'reject');
  }
  assert.equal(records.size, 0);
  assert.equal(receive(records, delivery), 'sample');
});

test('a busy minute stays skipped after the earlier run finishes', () => {
  const records = new Map();
  const next = { ...delivery, scheduledMs: tick + 60000 };
  assert.equal(receive(records, delivery), 'sample');
  assert.equal(receive(records, next), 'skip');
  assert.equal(receive(records, next), 'unconfirmed');
  assert.deepEqual([...records.values()], ['running', 'skipped-overlap']);
  records.set(JSON.stringify([job, tick]), 'complete');
  assert.equal(receive(records, next), 'unconfirmed');
  assert.equal(receive(records, { ...delivery, scheduledMs: tick + 120000 }), 'sample');
  assert.deepEqual([...records.values()], ['complete', 'skipped-overlap', 'running']);
});

test('completed duplicates stay acknowledged during a new run and invalid calls cannot skip a slot', () => {
  const records = new Map([[JSON.stringify([job, tick]), 'complete']]);
  assert.equal(receive(records, { ...delivery, scheduledMs: tick + 60000 }), 'sample');
  assert.equal(receive(records, delivery), 'acknowledge');
  assert.equal(
    receive(records, { ...delivery, verified: false, scheduledMs: tick + 120000 }),
    'reject'
  );
  assert.deepEqual([...records.values()], ['complete', 'running']);
});

// Model serial claim transactions, including a lost commit response. The calling
// worker may only sample after it receives confirmation of its own new claim.
function claim(records, request, outcome = 'confirmed') {
  if (outcome === 'lock-timeout' || outcome === 'missing-guard') return 'unconfirmed';
  const pending = new Map(records);
  const decision = receive(pending, request);
  if (outcome === 'rollback') return 'unconfirmed';
  for (const [key, state] of pending) records.set(key, state);
  return outcome === 'lost-response' ? 'unconfirmed' : decision;
}

test('both serial orders of competing minutes admit one owner and preserve one gap', () => {
  const next = { ...delivery, scheduledMs: tick + 60000 };
  for (const [first, second] of [
    [delivery, next],
    [next, delivery]
  ]) {
    const records = new Map();
    assert.equal(claim(records, first), 'sample');
    assert.equal(claim(records, first), 'unconfirmed');
    assert.equal(claim(records, second), 'skip');
    assert.equal(records.get(JSON.stringify([job, first.scheduledMs])), 'running');
    assert.equal(records.get(JSON.stringify([job, second.scheduledMs])), 'skipped-overlap');
  }
});

test('failed coordination never authorises work or creates a spurious skip', () => {
  for (const outcome of ['missing-guard', 'lock-timeout', 'rollback']) {
    const records = new Map();
    assert.equal(claim(records, delivery, outcome), 'unconfirmed');
    assert.equal(records.size, 0);
    assert.equal(claim(records, delivery), 'sample');
  }
});

test('lost commit acknowledgement leaves ownership unresolved without starting another reader', () => {
  const records = new Map();
  assert.equal(claim(records, delivery, 'lost-response'), 'unconfirmed');
  assert.equal(claim(records, delivery), 'unconfirmed');
  assert.equal(claim(records, { ...delivery, scheduledMs: tick + 60000 }), 'skip');
  assert.deepEqual([...records.values()], ['running', 'skipped-overlap']);
});
