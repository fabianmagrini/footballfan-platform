import assert from 'node:assert/strict';
import test from 'node:test';

// Owner-approved planning limits for one minute-spaced HTTP attempt. No live timers or cloud calls.
const handler = 15000;
const run = 25000;
const scheduler = 30000;
const cadence = 60000;

function assess({ work, startup, transport = 0, lateDispatch = 0 }) {
  for (const ms of [work, startup, transport, lateDispatch]) {
    if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError('Invalid elapsed milliseconds');
  }
  if (work >= handler) return 'cancel work';
  if (startup + work >= run) return 'run timeout';
  const elapsed = startup + work + transport;
  if (elapsed >= scheduler) return 'scheduler timeout';
  return lateDispatch + elapsed >= cadence ? 'next tick at risk' : 'fits';
}

test('allow time for one connection, one statement, export and cleanup with cold startup', () => {
  const work = 3000 + 5000 + 3000 + 2000;
  for (const startup of [2000, 5000]) {
    assert.equal(assess({ work, startup, transport: 5000 }), 'fits');
    assert.ok(startup + handler < run);
  }
  assert.ok(run < scheduler);
  assert.equal(cadence - scheduler, 30000);
});
test('require positive slack at each boundary even with zero retries', () => {
  assert.equal(assess({ work: 15000, startup: 0 }), 'cancel work');
  assert.equal(assess({ work: 14000, startup: 11000 }), 'run timeout');
  const slow = { work: 14000, startup: 10000 };
  assert.equal(assess({ ...slow, transport: 6000 }), 'scheduler timeout');
  assert.equal(assess({ ...slow, transport: 5999, lateDispatch: 30000 }), 'fits');
  assert.equal(assess({ ...slow, transport: 5999, lateDispatch: 30001 }), 'next tick at risk');
  for (const work of [-1, NaN, Infinity])
    assert.throws(() => assess({ work, startup: 0 }), RangeError);
});

// Planning checks use strict margins. They do not simulate PostgreSQL timer ordering.
const lockWait = 100; // Owner-approved, per acquisition.
const statementLimit = 250; // Owner-approved for coordination SQL only.
const operationLimit = 500; // Owner-approved application deadline.
function coordination({ waits, execution = 0, prior = 0, immediate = false }) {
  for (const ms of [...waits, execution, prior]) {
    if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError('Invalid timing');
  }
  if (immediate && waits[0] > 0) return 'guard busy';
  if (waits.some((ms) => ms >= lockWait)) return 'lock limit';
  const statement = waits.reduce((sum, ms) => sum + ms, execution);
  if (statement >= statementLimit) return 'statement limit';
  if (prior + statement >= operationLimit) return 'operation limit';
  return 'within budget';
}

test('a short wait tolerates transient guard contention without waiting for sampling', () => {
  assert.equal(coordination({ waits: [0], immediate: true }), 'within budget');
  assert.equal(coordination({ waits: [1], immediate: true }), 'guard busy');
  assert.equal(coordination({ waits: [99] }), 'within budget');
  assert.equal(coordination({ waits: [100] }), 'lock limit');
  assert.equal(coordination({ waits: [0, 101], immediate: true }), 'lock limit');
  assert.throws(() => coordination({ waits: [-1] }), RangeError);
});

test('per-lock limits alone cannot bound a statement or a multi-statement operation', () => {
  assert.equal(coordination({ waits: [90, 90, 90] }), 'statement limit');
  assert.equal(coordination({ waits: [90], execution: 160 }), 'statement limit');
  assert.equal(coordination({ waits: [90], execution: 159, prior: 250 }), 'within budget');
  assert.equal(coordination({ waits: [90], execution: 159, prior: 251 }), 'operation limit');
});

test('reserve separate claim and finish budgets within the approved handler deadline', () => {
  const work = 3000 + 5000 + 3000 + 2000 + 2 * operationLimit;
  assert.equal(handler - work, 1000);
  assert.equal(assess({ work, startup: 5000, transport: 5000 }), 'fits');
  assert.equal(assess({ work: work + 3000, startup: 5000 }), 'cancel work');
});

// All elapsed times include lock waits. The final statement includes commit acknowledgement.
function operation(acquire, statements, remaining = handler, reserve = 0) {
  // null in the final position represents a lost COMMIT response.
  if (statements.at(-1) === null) return 'unconfirmed';
  for (const ms of [acquire, ...statements, remaining, reserve]) {
    if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError('Invalid elapsed time');
  }
  const deadline = Math.min(operationLimit, remaining - reserve);
  if (deadline <= 0 || statements.length === 0) return 'unconfirmed';
  let elapsed = acquire;
  if (elapsed >= deadline) return 'unconfirmed';
  for (const duration of statements) {
    if (duration >= statementLimit) return 'unconfirmed';
    elapsed += duration;
    if (elapsed >= deadline) return 'unconfirmed';
  }
  return 'within budget';
}

test('coordination statement budget includes lock time', () => {
  assert.equal(coordination({ waits: [99], execution: 150 }), 'within budget');
  assert.equal(coordination({ waits: [99], execution: 151 }), 'statement limit');
  assert.equal(coordination({ waits: [100], execution: 1 }), 'lock limit');
  assert.equal(operation(0, [250, 1]), 'unconfirmed');
});

test('claim acquisition and commit share one operation deadline', () => {
  assert.equal(operation(50, [200, 200, 49]), 'within budget');
  assert.equal(operation(50, [200, 200, 50]), 'unconfirmed');
  assert.equal(operation(500, [1]), 'unconfirmed');
  assert.throws(() => operation(10, [NaN]), RangeError);
});
test('finish cannot reset the remaining handler deadline', () => {
  assert.equal(operation(50, [125, 100, 24], 300), 'within budget');
  assert.equal(operation(50, [125, 100, 25], 300), 'unconfirmed');
  assert.equal(operation(0, [1], 0), 'unconfirmed');
});

test('finish protects the remaining response and cleanup reserve', () => {
  // Illustrative unspent portion of the existing overhead allowance.
  const reserve = 200;
  assert.equal(operation(50, [125, 100, 24], 500, reserve), 'within budget');
  assert.equal(operation(50, [125, 100, 25], 500, reserve), 'unconfirmed');
  assert.equal(operation(0, [1], 200, reserve), 'unconfirmed');
  assert.equal(operation(0, [1], 100, reserve), 'unconfirmed');
  assert.throws(() => operation(0, [1], 500, -1), RangeError);
});

test('operation success requires a timely commit acknowledgement', () => {
  assert.equal(operation(0, []), 'unconfirmed');
  assert.equal(operation(40, [200, 200, null]), 'unconfirmed');
  assert.equal(operation(40, [200, 200, 59], handler, 200), 'within budget');
  assert.equal(operation(40, [200, 200, 60], handler, 200), 'unconfirmed');
});

test('compare per-operation limits against the same 13 second handler workload', () => {
  const otherWork = 3000 + 5000 + 3000 + 2000;
  for (const [limit, margin] of [
    [350, 1300],
    [500, 1000],
    [750, 500],
    [1000, 0]
  ]) {
    assert.equal(handler - otherWork - 2 * limit, margin);
    assert.equal(
      assess({ work: otherWork + 2 * limit, startup: 5000 }),
      margin ? 'fits' : 'cancel work'
    );
  }
});

// Owner-approved coordination-only transaction backstop. Only model elapsed clocks, never a live connection.
function sessionPlan({ checkout, transaction, scope, remaining = handler }) {
  const coordination = scope === 'coordination';
  return {
    applicationExpired:
      coordination && checkout + transaction >= Math.min(operationLimit, remaining),
    backstopReached: coordination && transaction >= 1000
  };
}

test('checkout and reduced handler time can exhaust the application deadline before the server timer', () => {
  for (const input of [
    { checkout: 400, transaction: 100 },
    { checkout: 50, transaction: 250, remaining: 300 },
    { checkout: 0, transaction: 999 }
  ]) {
    assert.deepEqual(sessionPlan({ ...input, scope: 'coordination' }), {
      applicationExpired: true,
      backstopReached: false
    });
  }
});

test('a long coordination transaction requires disposal without applying its timer to the reader', () => {
  assert.deepEqual(sessionPlan({ scope: 'coordination', checkout: 0, transaction: 1001 }), {
    applicationExpired: true,
    backstopReached: true
  });
  assert.equal(
    sessionPlan({ scope: 'reader', checkout: 0, transaction: 4900 }).backstopReached,
    false
  );
});

test('coordination backstop starts at transaction entry and never covers reader work', () => {
  for (const transaction of [999, 1000, 1001]) {
    assert.equal(
      sessionPlan({ scope: 'coordination', checkout: 400, transaction }).backstopReached,
      transaction >= 1000
    );
    assert.equal(
      sessionPlan({ scope: 'reader', checkout: 400, transaction }).backstopReached,
      false
    );
  }
});

test('proposed 100 ms checkout cap is inside each operation and cannot extend a shorter deadline', () => {
  function checkoutFits(elapsed, available) {
    return (
      elapsed < Math.min(100, available) &&
      operation(elapsed, [150, 150, 50], available) === 'within budget'
    );
  }
  assert.equal(checkoutFits(99, 500), true);
  assert.equal(checkoutFits(100, 500), false);
  assert.equal(checkoutFits(99, 449), false);
  assert.equal(checkoutFits(50, 50), false);
  assert.equal(checkoutFits(3000, 500), false);
});
