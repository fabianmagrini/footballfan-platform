import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alertCostUSD } from './alert-cost.mjs';
import rates from './rates.json' with { type: 'json' };
const read = (name) => readFileSync(new URL('../observability/' + name, import.meta.url), 'utf8');
test('count every metric mention including repeated names in current single-line rules', () => {
  const rules = read('rules.yml');
  const counts = [...rules.matchAll(/- alert: (\w+)\s+expr: ([^\n]+)/g)].map(([, name, expr]) => [
    name,
    expr.match(/\bff_\w+/g)?.length
  ]);
  assert.deepEqual(Object.fromEntries(counts), {
    SafetyReport: 1,
    DeadLetter: 2,
    DeliveryLate: 1,
    OperationsUnavailable: 3,
    ModelFailure: 1,
    UnexpectedSpend: 1,
    ReaderLatency: 1,
    ServerErrors: 2
  });
  assert.equal(counts.length, 8);
  assert.equal(
    counts.reduce((sum, [, n]) => sum + n, 0),
    12
  );
  assert.match(read('prometheus.yml'), /evaluation_interval: 15s/);
});
test('future scenario separates reference charges from all subquery points', () => {
  for (const [seconds, cents] of [
    [120, 671],
    [30, 752],
    [60, 698]
  ]) {
    const usage = { references: 12, points: ((730 * 3600) / seconds) * 16 };
    assert.equal(alertCostUSD({ ...usage, pricing: 'current' }), 0);
    assert.equal(
      Math.round((100 * alertCostUSD({ ...usage, pricing: 'announced' })) / rates.usdPerAud),
      cents
    );
  }
  assert.equal(alertCostUSD({ pricing: 'announced', references: 1, points: 0 }), 0.35);
  assert.equal(alertCostUSD({ pricing: 'announced', references: 0, points: 0 }), 0);
});
test('reject ambiguous pricing and invalid quantities', () => {
  for (const patch of [
    { pricing: undefined },
    { points: -1 },
    { references: 1.1 },
    { points: NaN }
  ])
    assert.throws(
      () => alertCostUSD({ pricing: 'announced', references: 12, points: 0, ...patch }),
      RangeError
    );
});
