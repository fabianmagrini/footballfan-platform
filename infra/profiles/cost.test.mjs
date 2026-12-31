import { estimate } from './cost.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };
import { operatingProfile as profile } from '../../packages/contracts/dist/profiles.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const original = { ...profile('personal'), poll: 30, delivery: 5, rank: 15 };
test('Sydney snapshot reconciles original workload, HA and every job minimum', () => {
  const p = estimate(original);
  assert.equal(p.runs, 13140);
  assert.equal(p.jobBillableSeconds, 788400);
  assert.equal(p.breakdown.jobs, 27.57);
  assert.equal(p.breakdown.database, 15.9);
  assert.deepEqual(p.alerts, [15, 30, 40]);
  for (const [q, net, gross] of [
    [profile(), 0, 0],
    [original, 46.6, 55.84],
    [profile('beta'), 196.8, 209.22],
    [profile('production'), 789.25, 814.13]
  ]) {
    const e = estimate(q);
    assert.equal(e.monthly, net);
    assert.equal(e.withoutAllowances, gross);
  }
  assert.equal(estimate(profile('production')).breakdown.database, 408.47);
});
test('credits are capped once by spend and the shared allowance', () => {
  const e = estimate(original);
  assert.equal(e.allowances.cpu, 6.63);
  assert.equal(e.allowances.memory, 1.38);
  assert.equal(e.allowances.scheduler, e.breakdown.scheduler);
  const free = Object.fromEntries(Object.keys(rates.free).map((k) => [k, 0]));
  assert.equal(estimate(original, { ...rates, free }).monthly, e.withoutAllowances);
  assert.equal(estimate(original, rates, { ...usage, jobSeconds: 1 }).monthly, e.monthly);
  assert.equal(estimate(original, rates, { ...usage, jobSeconds: 120 }).breakdown.jobs, 55.15);
  const large = estimate(original, rates, {
    ...usage,
    personal: { ...usage.personal, requests: 3e6, logGiB: 51 }
  });
  assert.equal(large.allowances.requests, 1.23);
  assert(large.breakdown.logs > large.allowances.logs);
});
test('reject incompatible regions, missing rates and invalid workloads', () => {
  for (const patch of [
    { region: 'us-central1' },
    { currency: 'AUD' },
    { jobCpu: -1 },
    { usdPerAud: 0 },
    { dbHour: {} },
    { free: {} }
  ])
    assert.throws(() => estimate(original, { ...rates, ...patch }));
  assert.throws(() => estimate(original, rates, { ...usage, jobSeconds: NaN }));
});
