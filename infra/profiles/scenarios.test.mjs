import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import { estimate } from './cost.mjs';
import { personalScenarios } from './personal.mjs';
import { plan } from './plan.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

test('Personal scenarios reconcile provider totals, annual costs and 31-day exposure', () => {
  const report = personalScenarios();
  assert.deepEqual(report.targets, { google: 50, cloudflare: 10, combined: 60 });
  assert.deepEqual(
    report.cases.map((c) => [
      c.tier,
      c.mode,
      c.runs,
      c.withAllowances.google,
      c.withAllowances.monthly,
      c.withAllowances.annual,
      c.withoutAllowances.monthly,
      c.month31Days.withoutAllowances.monthly
    ]),
    [
      ['db-f1-micro', 'web-only', 0, 25.08, 32.75, 393, 36.47, 36.77],
      ['db-f1-micro', 'scheduled', 5840, 32.84, 40.51, 486.12, 49.17, 49.72],
      ['db-g1-small', 'web-only', 0, 62.14, 69.81, 837.72, 73.53, 74.55],
      ['db-g1-small', 'scheduled', 5840, 69.91, 77.58, 930.96, 86.24, 87.5]
    ]
  );
  assert(report.unpriced.includes('tax'));
  const [initial, scheduled, small] = report.cases;
  assert.equal(initial.withAllowances.remaining, 27.25);
  assert.deepEqual(scheduled.withAllowances.googleAlerts, [15, 30]);
  assert.deepEqual(scheduled.withAllowances.combinedCheckpoints, [25, 40]);
  assert(small.withAllowances.overGoogle && small.withAllowances.overCombined);
  assert.deepEqual(small.withAllowances.combinedCheckpoints, [25, 40, 50, 60]);
  assert.equal(plan('personal').hosting.ranking, 'omitted');
  assert.deepEqual(plan('personal').personalScenarios, report);
  assert(!plan('beta').personalScenarios);
});

test('gateway shares request and compute allowances and omitted jobs incur no charges', () => {
  const p = operatingProfile('personal');
  const input = { ...usage, personal: { ...usage.personal, activeHours: 100, requests: 1500000 } };
  const web = estimate(p, rates, input, 'web-only');
  assert.deepEqual(
    [
      web.runs,
      web.jobBillableSeconds,
      web.breakdown.scheduler,
      web.breakdown.jobs,
      web.breakdown.ranking
    ],
    [0, 0, 0, 0, 0]
  );
  assert.equal(web.breakdown.requests, 1.84);
  assert.equal(web.allowances.requests, 1.23);
  assert.equal(web.allowances.cpu, 6.63);
  assert.equal(web.allowances.memory, 1.38);
  assert.equal(web.breakdown.gateway, 19.52);
  const free = Object.fromEntries(Object.keys(rates.free).map((k) => [k, 0]));
  for (const c of personalScenarios({ ...rates, free }).cases)
    assert.deepEqual(c.withAllowances, c.withoutAllowances);
  assert.throws(() => estimate(operatingProfile('beta'), rates, usage, 'web-only'));
});

test('Cloudflare pricing is independent of the allocation and Google alerts', () => {
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
  for (const [mode, cost] of [
    ['scenarios', 5],
    ['scenarios-free', 0]
  ]) {
    const output = JSON.parse(
      execFileSync(process.execPath, [cli, 'estimate', 'personal', mode], { encoding: 'utf8' })
    );
    assert.deepEqual(output, personalScenarios(rates, usage, cost));
    assert.equal(output.cases[0].withAllowances.monthly, cost ? 32.75 : 25.08);
  }
  const high = personalScenarios(rates, usage, 20).cases[0].withAllowances;
  assert(high.overCloudflare && !high.overCombined && !high.overGoogle);
  assert.deepEqual(high.googleAlerts, [15]);
  for (const invalid of [-1, Infinity, NaN, '5'])
    assert.throws(() => personalScenarios(rates, usage, invalid));
});

test('Micro network alternatives replace gateway and count charges once across both month lengths', () => {
  const report = personalScenarios();
  const [direct, nat, stress, tunnel] = report.launchNetwork;
  assert.deepEqual(
    report.launchNetwork.map(({ mode, month, month31Days }) => [
      mode,
      ...[month, month31Days].flatMap((x) => [x.withAllowances.google, x.withoutAllowances.google])
    ]),
    [
      ['web-only', 25.08, 28.8, 25.38, 29.1],
      ['nat', 34.16, 37.88, 34.63, 38.35],
      ['nat-stress', 37.64, 41.36, 38.17, 41.89],
      ['tunnel', 29.02, 31.75, 29.34, 32.07]
    ]
  );
  assert.deepEqual(direct.month.withoutAllowances, report.cases[0].withoutAllowances);
  assert(!nat.month.withoutAllowances.overGoogle);
  assert(!stress.month.withoutAllowances.overGoogle);
  assert(!report.cases[1].withoutAllowances.overGoogle);
  assert.equal(tunnel.month.withoutAllowances.cloudflare, 0);
  assert.equal(tunnel.month.breakdown.gateway, undefined);
  assert.equal(tunnel.month.breakdown.nat, undefined);
  assert.equal(tunnel.month.breakdown.connector, tunnel.month31Days.breakdown.connector);
  assert(tunnel.month.breakdown.disk < tunnel.month31Days.breakdown.disk);
  assert.equal(nat.month.breakdown.connector, undefined);
  for (const { month } of report.launchNetwork) {
    assert.equal(month.breakdown.flowLogsAllowance, 1);
    assert.equal(month.breakdown.networkAllowance, 3);
    assert.equal(month.breakdown.jobs, 0);
    assert.equal(month.breakdown.scheduler, 0);
  }
});
