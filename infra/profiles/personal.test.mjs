import test from 'node:test';
import assert from 'node:assert/strict';
import { operatingProfile, profileSchema } from '../../packages/contracts/dist/profiles.js';
import { plan } from './plan.mjs';
import { estimate } from './cost.mjs';
import usage from './usage.json' with { type: 'json' };
const p = operatingProfile('personal');
test('Personal job reduction preserves source capacity and keeps allowance risk visible', () => {
  const { forecast, gates } = plan('personal');
  assert.deepEqual(forecast.sensitivityAUD, { month31Days: 30.44, jobsAtTimeout: 41.53 });
  assert(gates.includes('31-day month exceeds target'));
  assert.equal(forecast.runs, 5840);
  assert.equal(forecast.monthly, 29.92);
  assert.equal(forecast.withoutAllowances, 38.52);
  assert.deepEqual(forecast.alerts, [15, 25]);
  assert(gates.includes('over target without free allowances'));
  assert.equal((p.sources * 1440) / p.poll, 720);
  assert(p.sources <= p.batch && p.requests >= 720);
  assert((p.deliveryBatch * 60) / p.delivery >= 180);
  assert.equal((p.rankBatches * 50 * 60) / p.rank, 200);
  assert(estimate(p, undefined, { ...usage, jobSeconds: p.timeout }).remaining < 0);
  for (const patch of [
    { delivery: 30 },
    { poll: 60 },
    { rank: 60 },
    { rankBatches: 1 },
    { deliveryBatch: 15 }
  ])
    assert.throws(() => profileSchema.parse({ ...p, ...patch }));
});
test('Personal changes cannot leak into inherited schedules', () => {
  for (const [name, expected] of [
    ['local', [30, 5, 0, 100]],
    ['beta', [10, 1, 5, 30]],
    ['production', [5, 1, 0, 100]]
  ]) {
    const q = operatingProfile(name);
    assert.deepEqual([q.poll, q.delivery, q.rank, q.deliveryBatch], expected);
  }
});
