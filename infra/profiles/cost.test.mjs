import { estimate } from './cost.mjs';
import rates from './rates.json' with { type: 'json' };
import { operatingProfile as profile } from '../../packages/contracts/dist/profiles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('model includes every scheduled invocation and flags overruns', () => {
  assert.equal(estimate(profile()).monthly, 0);
  const p = profile('personal'),
    cost = estimate(p);
  assert.equal(cost.runs, 13140);
  assert(cost.remaining < 0);
  assert.equal(estimate(profile('beta')).breakdown.ranking, 0);
  assert(estimate(profile('production')).breakdown.ranking > 0);
  assert.throws(() => estimate(p, { ...rates, jobMinute: -1 }));
  assert.throws(() => estimate(p, { ...rates, dbHour: {} }));
});
