import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { watch } from '../observability/personal/watch.mjs';
test('one missed minute does not page, clustered misses fire at 255 seconds and fresh evidence clears', () => {
  const observe = watch();
  for (let t = 0; t <= 255000; t += 15000) {
    assert.equal(observe(t, 1, 0), t <= 180000 ? 'healthy' : t < 255000 ? 'pending' : 'firing');
  }
  assert.equal(observe(270000, 1, 270000), 'healthy');
  assert.throws(() => observe(270000, 1, 270000));
});
test('detect silence, failed reads, missing timestamps and future samples without web requests', () => {
  for (const pair of [[], [0, 0], [1], [1, 90000]]) {
    const observe = watch();
    assert.equal(observe(0, ...pair), 'pending');
    assert.equal(observe(60000, ...pair), 'firing');
    assert.equal(observe(75000, 1, 75000), 'healthy');
    assert.equal(observe(90000, 0, 75000), 'pending');
    assert.equal(observe(105000, 1, 105000), 'healthy');
  }
});
test('operations alert covers both absent series, clock errors and sustained staleness', () => {
  const rules = parse(readFileSync(new URL('../observability/rules.yml', import.meta.url), 'utf8'));
  const rule = rules.groups[0].rules.find((r) => r.alert === 'OperationsUnavailable');
  assert.equal(rule.for, '1m');
  assert.ok(rule.expr.includes('(min(ff_operations_up) or vector(0)) != 1'));
  assert.ok(rule.expr.includes('or vector(time() - 181)) > 180'));
  assert.ok(rule.expr.includes('max(ff_operations_sample_seconds) > time()'));
  const tests = parse(
    readFileSync(new URL('../observability/rules.test.yml', import.meta.url), 'utf8')
  );
  assert.equal(tests.evaluation_interval, '15s');
});
