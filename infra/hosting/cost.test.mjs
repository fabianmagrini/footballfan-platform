import { estimate } from './cost.mjs';
import example from './example-cost.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
test('monthly costs include idle workers and flag each budget threshold', () => {
  assert.equal(estimate(example).monthly, 452.05);
  assert.deepEqual(estimate(example).thresholds, [50, 90, 100]);
  assert.deepEqual(estimate({ ...example, budget: 900 }).thresholds, [50]);
  for (const patch of [
    { budget: 0 },
    { currency: 'other' },
    { rates: {} },
    { usage: { ...example.usage, workerHours: -1 } }
  ])
    assert.throws(() => estimate({ ...example, ...patch }));
});
