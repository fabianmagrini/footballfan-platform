import test from 'node:test';
import assert from 'node:assert/strict';
import { registryCostUSD } from './registry-cost.mjs';
import rates from './rates.json' with { type: 'json' };

test('registry credit is shared, bounded by storage and can be exhausted', () => {
  for (const [gibMonths, expected] of [
    [0, [0, 0]],
    [0.5, [0, 8]],
    [2, [23, 31]],
    [5, [69, 77]],
    [10, [146, 153]]
  ]) {
    assert.deepEqual(
      [0.5, 0].map((freeGiBMonths) =>
        Math.round((100 * registryCostUSD({ gibMonths, freeGiBMonths }).total) / rates.usdPerAud)
      ),
      expected
    );
  }
  assert.equal(registryCostUSD({ gibMonths: 1, freeGiBMonths: 0.25 }).storage.toFixed(3), '0.075');
});
test('storage discounts never cover billable image scans', () => {
  const result = registryCostUSD({ gibMonths: 0.1, freeGiBMonths: 0.5, billableScans: 3 });
  assert.deepEqual(result, { storage: 0, scanning: 0.78, total: 0.78 });
  assert.equal(registryCostUSD({ gibMonths: 5, freeGiBMonths: 0, billableScans: 12 }).total, 3.62);
});
test('reject invalid volumes, credits and scan counts', () => {
  for (const patch of [
    { gibMonths: -1 },
    { gibMonths: Infinity },
    { freeGiBMonths: 0.51 },
    { freeGiBMonths: NaN },
    { billableScans: 1.5 },
    { billableScans: -1 }
  ])
    assert.throws(() => registryCostUSD({ gibMonths: 2, freeGiBMonths: 0, ...patch }), RangeError);
});
