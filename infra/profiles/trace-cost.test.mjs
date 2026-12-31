import test from 'node:test';
import assert from 'node:assert/strict';
import rates from './rates.json' with { type: 'json' };
import { traceCostUSD } from './trace-cost.mjs';
const base = { requests: 20000, spansPerRequest: 4, ratio: 1, freeSpans: 0 };
test('count custom spans once across the reader path and round only after FX', () => {
  for (const [requests, spansPerRequest, ratio, expectedSpans, cents] of [
    [20000, 4, 1, 80000, 2],
    [40000, 10, 1, 400000, 12],
    [40000, 10, 0.1, 40000, 1],
    [20000, 4, 0, 0, 0]
  ]) {
    const input = { ...base, requests, spansPerRequest, ratio };
    const x = traceCostUSD(input);
    assert.equal(x.expectedSpans, expectedSpans);
    assert.equal(Math.round((x.total * 100) / rates.usdPerAud), cents);
    assert.equal(traceCostUSD({ ...input, freeSpans: 2500000 }).total, 0);
  }
});
test('apply remaining account credit once after sampling', () => {
  assert.equal(traceCostUSD({ ...base, freeSpans: 79999 }).billableSpans, 1);
  assert.equal(traceCostUSD({ ...base, ratio: 0.5, freeSpans: 40000 }).total, 0);
  assert.equal(traceCostUSD({ ...base, requests: 875000, freeSpans: 2500000 }).total, 0.2);
});
test('reject invalid sample ratios, volumes and missing credits', () => {
  for (const patch of [
    { ratio: -1 },
    { ratio: 1.01 },
    { ratio: NaN },
    { requests: -1 },
    { requests: 1.2 },
    { spansPerRequest: Infinity },
    { freeSpans: 2500001 },
    { freeSpans: undefined }
  ])
    assert.throws(() => traceCostUSD({ ...base, ...patch }), RangeError);
});
