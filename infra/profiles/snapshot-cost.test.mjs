import { snapshotFailureCost, warmSnapshotCost, snapshotLifecycleCost } from './snapshot-cost.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import { estimate } from './cost.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

test('one minute snapshots exceed the Google allocation even with all compute allowances', () => {
  // Reuse one schedule slot for a sensitivity only. No feed or ranking work is included in job costs.
  const single = { ...operatingProfile('personal'), poll: 0, delivery: 0, rank: 1 };
  for (const [hours, runs, gross] of [
    [730, 43800, 9206],
    [744, 44640, 9383]
  ]) {
    const cost = estimate(single, rates, { ...usage, hours, jobSeconds: 1 }, 'scheduled');
    assert.equal(cost.runs, runs);
    assert.equal(cost.jobBillableSeconds, runs * 60);
    const usd = cost.jobBillableSeconds * (rates.jobCpu + 0.5 * rates.jobMemory);
    const schedule = (rates.scheduler31Days * hours) / 744;
    assert.equal(cost.breakdown.jobs, Math.round((usd * 100) / rates.usdPerAud) / 100);
    assert.equal(cost.breakdown.scheduler, Math.round((schedule * 100) / rates.usdPerAud) / 100);
    assert.equal(Math.round(((usd + schedule) * 100) / rates.usdPerAud), gross);
    assert.ok(
      (usd - rates.free.cpuUSD - rates.free.memoryUSD) / rates.usdPerAud >
        operatingProfile('personal').target
    );
  }
});

test('a missing, failed or stale monitor triggers the existing independent alert rule', () => {
  const rules = parse(
    readFileSync(new URL('../observability/rules.yml', import.meta.url), 'utf8')
  ).groups.flatMap((g) => g.rules);
  const rule = rules.find((r) => r.alert === 'OperationsUnavailable');
  assert.equal(
    rule.expr,
    '(min(ff_operations_up) or vector(0)) != 1 or time() - (max(ff_operations_sample_seconds) or vector(time() - 181)) > 180 or max(ff_operations_sample_seconds) > time()'
  );
  assert.equal(rule.for, '1m');
});

test('warm Personal snapshot costs include one schedule plus rounded calls', () => {
  for (const [ms, billed, cents] of [
    [1, 100, 41],
    [100, 100, 41],
    [101, 200, 65],
    [250, 300, 89],
    [500, 500, 136],
    [1000, 1000, 255],
    [1200, 1200, 303],
    [1201, 1300, 327],
    [2000, 2000, 493]
  ]) {
    const result = warmSnapshotCost(ms);
    assert.equal(result.calls, 43800);
    assert.equal(result.billedMs, billed);
    assert.equal(Math.round(result.totalAUD * 100), cents);
  }
});
test('warm calls cross the remaining gross margin between 1200 and 1300 billed ms', () => {
  for (const hours of [730, 744]) {
    assert.ok(warmSnapshotCost(1200, hours).totalAUD < 3.25);
    assert.ok(warmSnapshotCost(1201, hours).totalAUD > 3.25);
  }
  const long = warmSnapshotCost(500, 744);
  assert.equal(long.calls, 44640);
  assert.equal(long.seconds, 22320);
  assert.equal(Math.round(long.totalAUD * 100), 139);
});
test('reject invalid inputs and overlapping snapshots', () => {
  for (const ms of [0, -1, 0.5, 60001, NaN, Infinity, '500'])
    assert.throws(() => warmSnapshotCost(ms), RangeError);
  for (const hours of [0, -1, 744.5, 745, NaN, Infinity, '730'])
    assert.throws(() => warmSnapshotCost(500, hours), RangeError);
});

const lifecycle = { durationMs: 500, starts: 438, startupMs: 2000, shutdownMs: 1000, boost: true };
test('cold calls replace warm time once and retain one scheduler definition', () => {
  for (const durationMs of [500, 1000]) {
    const cold = snapshotLifecycleCost({ ...lifecycle, durationMs, starts: 1 });
    assert.equal(cold.cpuSeconds, 25 - durationMs / 1000);
    assert.equal(cold.gibSeconds, (13 - durationMs / 1000) / 2);
    assert.equal(
      snapshotLifecycleCost({ ...lifecycle, durationMs, starts: 0 }).totalAUD,
      warmSnapshotCost(durationMs).totalAUD
    );
  }
  assert.equal(snapshotLifecycleCost({ ...lifecycle, boost: false, starts: 1 }).cpuSeconds, 3);
});
test('monthly startup sensitivity at one, five and ten percent cold calls', () => {
  for (const [starts, normal, boosted] of [
    [438, 144, 193],
    [2190, 172, 420],
    [4380, 208, 704]
  ]) {
    for (const boost of [false, true]) {
      const cost = snapshotLifecycleCost({ ...lifecycle, starts, boost });
      assert.equal(Math.round(cost.totalAUD * 100), boost ? boosted : normal);
    }
  }
});
test('round lifecycle intervals and reject invalid or overlapping assumptions', () => {
  assert.equal(
    snapshotLifecycleCost({
      ...lifecycle,
      boost: false,
      starts: 1,
      startupMs: 2001,
      shutdownMs: 1001
    }).cpuSeconds,
    3.2
  );
  for (const patch of [
    { starts: 43801 },
    { starts: -1 },
    { starts: 0.5 },
    { boost: 1 },
    { shutdownMs: 10001 },
    { startupMs: NaN },
    { startupMs: 50000 }
  ]) {
    assert.throws(() => snapshotLifecycleCost({ ...lifecycle, ...patch }), RangeError);
  }
});

test('one second warm sensitivity retains shutdown CPU and full boost costs', () => {
  for (const [starts, normal, boosted] of [
    [438, 262, 311],
    [2190, 291, 533],
    [4380, 327, 811]
  ]) {
    for (const boost of [false, true]) {
      const cost = snapshotLifecycleCost({ ...lifecycle, durationMs: 1000, starts, boost });
      assert.equal(Math.round(cost.totalAUD * 100), boost ? boosted : normal);
    }
  }
});

test('5% cold calls across startup durations with one second shutdown', () => {
  // AUD cents in warm-duration order, normal then boosted for each.
  for (const [startupMs, expected] of [
    [100, [150, 376, 268, 489]],
    [500, [154, 386, 273, 498]],
    [1000, [160, 397, 279, 510]],
    [2000, [172, 420, 291, 533]],
    [5000, [208, 490, 327, 603]],
    [10000, [267, 606, 386, 719]]
  ]) {
    const actual = [500, 1000].flatMap((durationMs) =>
      [false, true].map((boost) => {
        const cost = snapshotLifecycleCost({
          ...lifecycle,
          starts: 2190,
          startupMs,
          durationMs,
          boost
        });
        assert.equal(cost.calls * 0.05, 2190);
        return Math.round(cost.totalAUD * 100);
      })
    );
    assert.deepEqual(actual, expected);
  }
});

test('compare the unrounded monitoring cost to the remaining Google allocation', () => {
  for (const [durationMs, lastFitMs] of [
    [500, 14800],
    [1000, 4800]
  ]) {
    const price = (startupMs, boost = false) =>
      snapshotLifecycleCost({ ...lifecycle, starts: 2190, durationMs, startupMs, boost }).totalAUD;
    assert.ok(price(lastFitMs) < 3.25);
    const excess = price(lastFitMs + 1);
    assert.ok(excess > 3.25);
    assert.equal(excess.toFixed(2), '3.25');
    assert.ok(price(1, true) > 3.25);
  }
});

test('shutdown sensitivity for 5% cold calls with baseline and stressed startup', () => {
  // Baseline, boosted baseline, slower startup, slower request, both slower.
  const scenarios = [
    [500, 2000, false],
    [500, 2000, true],
    [500, 5000, false],
    [1000, 2000, false],
    [1000, 5000, false]
  ];
  for (const [shutdownMs, cents] of [
    [0, [160, 409, 196, 279, 315]],
    [1000, [172, 420, 208, 291, 327]],
    [3000, [196, 444, 231, 315, 350]],
    [5000, [220, 468, 255, 338, 374]],
    [8000, [255, 504, 291, 374, 410]],
    [10000, [279, 527, 315, 398, 433]]
  ]) {
    const actual = scenarios.map(([durationMs, startupMs, boost]) => {
      const cost = snapshotLifecycleCost({
        durationMs,
        startupMs,
        boost,
        shutdownMs,
        starts: 2190
      });
      return Math.round(cost.totalAUD * 100);
    });
    assert.deepEqual(actual, cents);
  }
});

test('even the shortest boosted start exceeds headroom and slower warm work limits shutdown', () => {
  const cost = (patch) => snapshotLifecycleCost({ ...lifecycle, starts: 2190, ...patch }).totalAUD;
  assert.ok(cost({ boost: true, startupMs: 1, shutdownMs: 0 }) > 3.25);
  assert.ok(cost({ boost: false, startupMs: 5000, shutdownMs: 10000 }) < 3.25);
  for (const [startupMs, lastFit] of [
    [2000, 3800],
    [5000, 800]
  ]) {
    const options = { boost: false, durationMs: 1000, startupMs };
    assert.ok(cost({ ...options, shutdownMs: lastFit }) < 3.25);
    assert.ok(cost({ ...options, shutdownMs: lastFit + 1 }) > 3.25);
  }
});

test('monitor-only shutdown headroom includes the 10% cold-start stress case', () => {
  // Remaining Google cents at 1, 3 and 10 seconds. Negative values require review.
  for (const [durationMs, startupMs, starts, expected] of [
    [500, 2000, 2190, [1153, 1129, 1046]],
    [500, 2000, 4380, [1117, 1070, 903]],
    [1000, 5000, 2190, [998, 975, 892]],
    [1000, 5000, 4380, [927, 880, 713]]
  ]) {
    const remaining = [1000, 3000, 10000].map((shutdownMs) => {
      const { totalAUD } = snapshotLifecycleCost({
        durationMs,
        startupMs,
        starts,
        shutdownMs,
        boost: false
      });
      return Math.round((operatingProfile('personal').target - 36.75 - totalAUD) * 100);
    });
    assert.deepEqual(remaining, expected);
  }
});

test('mixed shutdown durations charge the request workload and schedule only once', () => {
  const normal = snapshotLifecycleCost({ ...lifecycle, boost: false, starts: 1971 });
  const slow = snapshotLifecycleCost({
    ...lifecycle,
    boost: false,
    starts: 219,
    shutdownMs: 10000
  });
  const combined = normal.totalAUD + slow.extraAUD;
  const weighted = snapshotLifecycleCost({
    ...lifecycle,
    boost: false,
    starts: 2190,
    shutdownMs: 1900
  });
  assert.ok(Math.abs(combined - weighted.totalAUD) < 1e-10);
  assert.equal(combined.toFixed(2), '1.83');
  assert.equal((3.25 - combined).toFixed(2), '1.42');
  // Indicative Sydney e2-micro sensitivity only, excluding disk and other services.
  const poolerComputeAUD = (0.0119 * usage.hours) / rates.usdPerAud;
  assert.equal(poolerComputeAUD.toFixed(2), '13.33');
  assert.ok(poolerComputeAUD > 3.25 - combined);
});

test('failures replace original work and only retries add request fees', () => {
  const baseline = snapshotFailureCost({ failures: 0, failedMs: 5000 });
  assert.equal(
    baseline.totalAUD,
    snapshotLifecycleCost({ ...lifecycle, starts: 2190, boost: false }).totalAUD
  );
  assert.equal(snapshotFailureCost({ failures: 43800, failedMs: 500 }).totalAUD, baseline.totalAUD);
  const result = snapshotFailureCost({ failures: 2, failedMs: 501, retries: 1, retryMs: 401 });
  assert.equal(result.attempts, 43801);
  assert.equal(result.deltaSeconds, 0.7);
  assert.ok(Math.abs(result.extraAUD - (0.7 * 0.00003535 + 0.4 / 1e6) / 0.6519) < 1e-12);
});
test('five-second failures with no retry, a one-second retry or another five seconds', () => {
  for (const [failures, expected] of [
    [438, [183, 185, 195]],
    [2190, [226, 238, 285]],
    [4380, [279, 303, 398]]
  ]) {
    const actual = [0, 1000, 5000].map(
      (ms) =>
        snapshotFailureCost({
          failures,
          failedMs: 5000,
          retries: ms ? failures : 0,
          retryMs: ms || 500
        }).totalAUD
    );
    assert.deepEqual(
      actual.map((aud) => Math.round(aud * 100)),
      expected
    );
  }
});
test('reject impossible failure counts and retry pairs with no backoff window', () => {
  for (const patch of [
    { failures: -1 },
    { failures: 43801 },
    { failures: 1.5 },
    { retries: 2 },
    { retries: -1 },
    { retries: 1, failedMs: 59500 },
    { failedMs: NaN }
  ]) {
    assert.throws(() => snapshotFailureCost({ failures: 1, failedMs: 5000, ...patch }), RangeError);
  }
});

test('one warm retry per failed snapshot adds work even when no snapshot recovers', () => {
  for (const [failures, expectedCents] of [
    [438, [195, 190, 185]],
    [2190, [285, 261, 238]],
    [4380, [398, 351, 303]]
  ]) {
    const first = { failures, failedMs: 5000 };
    const scheduled = snapshotFailureCost(first);
    assert.equal(scheduled.attempts, 43800);
    const totals = [0, failures / 2, failures].map((recovered) => {
      // Synthetic outcomes: recovered retries take 1 s and persistent failures take 5 s.
      const slow = snapshotFailureCost({ ...first, retries: failures - recovered, retryMs: 5000 });
      const fast = snapshotFailureCost({ ...first, retries: recovered, retryMs: 1000 });
      const total = slow.totalAUD + (fast.totalAUD - scheduled.totalAUD);
      const seconds = (failures - recovered) * 5 + recovered;
      const increment =
        (seconds * (rates.activeCpu + 0.5 * rates.serviceMemory) +
          (failures * rates.requestMillion) / 1e6) /
        rates.usdPerAud;
      assert.ok(Math.abs(total - scheduled.totalAUD - increment) < 1e-12);
      return Math.round(total * 100);
    });
    assert.deepEqual(totals, expectedCents);
  }
});

test('Sydney tier comparison replaces only Micro compute in the mixed monitoring case', () => {
  const micro = rates.dbHour['db-f1-micro'];
  const compute = (hourly) => (hourly * usage.hours) / rates.usdPerAud;
  const baseline = 36.75 + 1.83;
  for (const [hourly, db, total] of [
    [micro, '15.90', '38.58'],
    [rates.dbHour['db-g1-small'], '52.97', '75.65'],
    [0.0914, '102.35', '125.03']
  ]) {
    assert.equal(compute(hourly).toFixed(2), db);
    const google = baseline + compute(hourly - micro);
    assert.equal(google.toFixed(2), total);
    assert.equal(google <= operatingProfile('personal').target, hourly === micro);
  }
});
