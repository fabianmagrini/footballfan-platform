import assert from 'node:assert/strict';
import test from 'node:test';

// Offline policy fixture for a single coordination slot, not a database adapter.
// Inject a monotonic clock and control the order of timeout and reserve completion.
function checkout(remaining = 500) {
  const deadline = Math.min(100, remaining);
  const pending = Promise.withResolvers();
  const outcome = Promise.withResolvers();
  const actions = [];
  let elapsed = 0;
  let expired = false;
  let settled = false;
  function expire() {
    if (settled || expired) return;
    expired = true;
    outcome.resolve('unconfirmed');
  }
  const cleanup = pending.promise.then(
    ({ clean, current }) => {
      if (elapsed >= deadline) expire();
      settled = true;
      if (!clean || !current) {
        actions.push('quarantine');
        outcome.resolve('unconfirmed');
      } else if (expired) {
        actions.push('release');
      } else {
        actions.push('handoff');
        outcome.resolve('ready');
      }
    },
    () => {
      settled = true;
      actions.push('record failure');
      outcome.resolve('unconfirmed');
    }
  );
  return {
    pending,
    actions,
    cleanup,
    result: outcome.promise,
    expire,
    advance(ms) {
      elapsed += ms;
    },
    canReserveAgain() {
      return settled && actions[0] === 'release';
    }
  };
}

const healthy = { clean: true, current: true };
test('timeout ends caller wait, then clean late checkout releases exactly once', async () => {
  const c = checkout();
  c.advance(100);
  c.expire();
  assert.equal(await c.result, 'unconfirmed');
  assert.equal(c.canReserveAgain(), false);
  c.pending.resolve(healthy);
  await c.cleanup;
  c.expire();
  assert.deepEqual(c.actions, ['release']);
  assert.equal(c.canReserveAgain(), true);
});

test('elapsed deadline wins even when the timeout callback is delayed', async () => {
  for (const remaining of [50, 500]) {
    const c = checkout(remaining);
    c.advance(Math.min(100, remaining));
    c.pending.resolve(healthy);
    await c.cleanup;
    assert.deepEqual(c.actions, ['release']);
    assert.equal(await c.result, 'unconfirmed');
  }
});
test('before expiry the caller alone owns the reservation', async () => {
  const c = checkout();
  c.advance(99);
  c.pending.resolve(healthy);
  await c.cleanup;
  c.expire();
  assert.equal(await c.result, 'ready');
  assert.deepEqual(c.actions, ['handoff']);
});
test('unknown state and obsolete pool generation cannot return to circulation', async () => {
  for (const session of [
    { clean: false, current: true },
    { clean: true, current: false }
  ]) {
    const c = checkout();
    c.expire();
    c.pending.resolve(session);
    await c.cleanup;
    assert.deepEqual(c.actions, ['quarantine']);
    assert.equal(c.canReserveAgain(), false);
  }
});
test('late rejection is observed without starting work or releasing a nonexistent session', async () => {
  const c = checkout();
  c.expire();
  c.pending.reject(new Error('synthetic checkout rejection'));
  await c.cleanup;
  assert.equal(await c.result, 'unconfirmed');
  assert.deepEqual(c.actions, ['record failure']);
});

// Decision fixture for a timed-out coordination operation after BEGIN.
// A cancel request by itself establishes neither settlement nor rollback.
function afterTimeout({
  commitSent = false,
  querySettled = false,
  rollbackConfirmed = false,
  sessionIdle = false,
  current = false,
  cancellationResolved = false,
  cleanupRemaining = true
} = {}) {
  if (commitSent) return 'quarantine and reconcile';
  if (!cleanupRemaining || !current) return 'quarantine';
  if (!querySettled) return 'cancel once and await settlement';
  if (!rollbackConfirmed) return 'require rollback';
  return sessionIdle && cancellationResolved ? 'release' : 'quarantine';
}
const rolledBack = {
  querySettled: true,
  rollbackConfirmed: true,
  sessionIdle: true,
  current: true,
  cancellationResolved: true
};

test('requesting cancellation alone cannot release an active session', () => {
  assert.equal(
    afterTimeout({ current: true, cancellationResolved: true }),
    'cancel once and await settlement'
  );
  assert.equal(afterTimeout({ current: true, querySettled: true }), 'require rollback');
  assert.equal(afterTimeout(rolledBack), 'release');
});
test('uncertain cleanup or an expired reserve prevents reuse', () => {
  for (const change of [
    { sessionIdle: false },
    { current: false },
    { cancellationResolved: false },
    { cleanupRemaining: false },
    { cleanupRemaining: false, rollbackConfirmed: false }
  ]) {
    assert.equal(afterTimeout({ ...rolledBack, ...change }), 'quarantine');
  }
});
test('an unacknowledged commit cannot be resolved by a later rollback', () => {
  assert.equal(afterTimeout({ ...rolledBack, commitSent: true }), 'quarantine and reconcile');
  assert.equal(afterTimeout({ commitSent: true }), 'quarantine and reconcile');
});

// Model one process. A replacement is eligible only on a later scheduled minute.
function poolPlan() {
  const reader = {};
  let current = { minute: 0 };
  let closing;
  let closed = false;
  return {
    reader,
    current: () => current,
    retire(pool, close) {
      if (!current || pool !== current) return false;
      current = null;
      closing = Promise.resolve()
        .then(close)
        .then(
          () => {
            closed = true;
          },
          () => {
            closed = false;
          }
        );
      return true;
    },
    settled: () => closing,
    acquire(minute, failedMinute, verified) {
      if (!current && closed && verified && minute > failedMinute) {
        current = { minute };
        closed = false;
      }
      return current;
    }
  };
}

test('retirement has one owner and stale callbacks cannot retire the replacement', async () => {
  const pools = poolPlan();
  const reader = pools.reader;
  const first = pools.current();
  const gate = Promise.withResolvers();
  let closes = 0;
  const close = () => {
    closes++;
    return gate.promise;
  };
  assert.equal(pools.retire(first, close), true);
  assert.equal(pools.retire(first, close), false);
  assert.equal(pools.acquire(2, 1, true), null);
  gate.resolve();
  await pools.settled();
  assert.equal(closes, 1);
  assert.equal(pools.acquire(1, 1, true), null);
  assert.equal(pools.acquire(2, 1, false), null);
  const next = pools.acquire(2, 1, true);
  assert.ok(next);
  assert.notEqual(first, next);
  assert.equal(pools.acquire(2, 1, true), next);
  assert.equal(pools.retire(first, close), false);
  assert.equal(pools.current(), next);
  assert.equal(pools.reader, reader);
});

test('failed retirement leaves coordination unavailable', async () => {
  const pools = poolPlan();
  pools.retire(pools.current(), () => Promise.reject(new Error('synthetic close failure')));
  await pools.settled();
  assert.equal(pools.acquire(2, 1, true), null);
});

// Owner-approved single cleanup reserve shared across the handler, in milliseconds.
function cleanupRemaining(handlerLeft, responseReserve, spent) {
  for (const n of [handlerLeft, responseReserve, spent]) {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Invalid cleanup timing');
  }
  return Math.max(0, Math.min(500 - spent, handlerLeft - responseReserve));
}

test('cleanup preserves response time and never restarts its budget', () => {
  assert.equal(cleanupRemaining(1000, 200, 0), 500);
  assert.equal(cleanupRemaining(400, 200, 0), 200);
  assert.equal(cleanupRemaining(700, 200, 300), 200);
  assert.equal(cleanupRemaining(1000, 200, 499), 1);
  assert.equal(cleanupRemaining(1000, 200, 500), 0);
  assert.equal(cleanupRemaining(100, 200, 0), 0);
  assert.throws(() => cleanupRemaining(500, 100, -1), RangeError);
});

test('stuck closure blocks replacement until late confirmation and a later verified checkout', async () => {
  const pools = poolPlan();
  const gate = Promise.withResolvers();
  pools.retire(pools.current(), () => gate.promise);
  const expired = Promise.withResolvers();
  const caller = Promise.race([pools.settled().then(() => 'settled'), expired.promise]);
  expired.resolve('unavailable');
  assert.equal(await caller, 'unavailable');
  assert.equal(pools.acquire(2, 1, true), null);
  gate.resolve();
  await pools.settled();
  assert.equal(pools.acquire(1, 1, true), null);
  assert.equal(pools.acquire(3, 1, false), null);
  assert.ok(pools.acquire(4, 1, true));
  assert.equal(await caller, 'unavailable');
});

test('replacement requires the expected session identity, settings, idle state and checkout budget', async () => {
  const pools = poolPlan();
  pools.retire(pools.current(), () => Promise.resolve());
  await pools.settled();
  const healthy = { role: 'coordination', idle: true, transactionMs: 1000, checkoutMs: 99 };
  const verified = (s) =>
    s.role === 'coordination' &&
    s.idle === true &&
    s.transactionMs === 1000 &&
    Number.isSafeInteger(s.checkoutMs) &&
    s.checkoutMs >= 0 &&
    s.checkoutMs < 100;
  for (const change of [
    { role: 'reader' },
    { idle: false },
    { transactionMs: 0 },
    { checkoutMs: 100 },
    { checkoutMs: 3000 }
  ]) {
    assert.equal(pools.acquire(2, 1, verified({ ...healthy, ...change })), null);
  }
  assert.ok(pools.acquire(3, 1, verified(healthy)));
});
