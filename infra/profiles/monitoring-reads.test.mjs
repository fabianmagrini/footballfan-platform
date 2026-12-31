import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import rates from './rates.json' with { type: 'json' };
import { monitoringReadsUSD } from './monitoring-reads.mjs';
const read = (file) => readFileSync(new URL('../observability/' + file, import.meta.url), 'utf8');
test('dashboard assumptions match local inventory and distinguish open hours', () => {
  const dashboards = ['reader.json', 'operations.json'].map((file) => JSON.parse(read(file)));
  const counts = dashboards.map(
    (d) => d.panels.flatMap((p) => p.targets).filter((t) => t.expr).length
  );
  assert.deepEqual(counts, [6, 10]);
  assert(dashboards.every((d) => d.refresh === '30s'));
  assert.equal(read('rules.yml').match(/^\s*- alert:/gm).length, 8);
  assert.equal(read('alertmanager.yml').match(/^\s*receiver:/gm).length, 3);
  const seriesPerCall = Array(counts[0] + counts[1]).fill(5);
  for (const [hours, reads, cents] of [
    [30, 288000, [0, 22]],
    [730, 7008000, [461, 538]]
  ]) {
    assert.deepEqual(
      [1e6, 0].map((freeSeries) => {
        const cost = monitoringReadsUSD({ seriesPerCall, refreshes: hours * 120, freeSeries });
        assert.equal(cost.reads, reads);
        return Math.round((cost.total * 100) / rates.usdPerAud);
      }),
      cents
    );
  }
});
test('apply one unit per empty external call and shared credit once', () => {
  const input = { seriesPerCall: [0, 2, 0], refreshes: 2, freeSeries: 7 };
  assert.deepEqual(monitoringReadsUSD(input), { reads: 8, total: 0.0000005 });
  assert.equal(monitoringReadsUSD({ ...input, seriesPerCall: [] }).total, 0);
  for (const patch of [
    { freeSeries: 1000001 },
    { refreshes: -1 },
    { seriesPerCall: [1.5] },
    { seriesPerCall: [NaN] },
    { seriesPerCall: [Number.MAX_SAFE_INTEGER] }
  ])
    assert.throws(() => monitoringReadsUSD({ ...input, ...patch }), RangeError);
});
