import test from 'node:test';
import assert from 'node:assert/strict';
import { secretCostUSD } from './secret-cost.mjs';
import rates from './rates.json' with { type: 'json' };

test('Secret Manager scenarios use shared credits once', () => {
  for (const [versionMonths, accesses, notifications, cents] of [
    [6, 10000, 3, [0, 83]],
    [7, 10000, 0, [9, 69]],
    [14, 10000, 0, [74, 133]],
    [14, 50000, 7, [123, 206]],
    [21, 50000, 0, [156, 216]]
  ])
    assert.deepEqual(
      [true, false].map((free) =>
        Math.round(
          (100 * secretCostUSD({ versionMonths, accesses, notifications, free }).total) /
            rates.usdPerAud
        )
      ),
      cents
    );
});
test('bill partial overlap and replicas without rounding access batches', () => {
  const x = secretCostUSD({
    versionMonths: 7 * 2 + 0.5,
    accesses: 12500,
    notifications: 4,
    free: true
  });
  assert.equal(x.versions, 0.51);
  assert.equal(x.reads, 0.0075);
  assert.equal(x.rotations, 0.05);
});
test('reject malformed usage and missing allowance decisions', () => {
  for (const patch of [
    { versionMonths: NaN },
    { versionMonths: -1 },
    { accesses: 0.2 },
    { notifications: -1 },
    { free: undefined }
  ])
    assert.throws(
      () =>
        secretCostUSD({ versionMonths: 7, accesses: 0, notifications: 0, free: false, ...patch }),
      RangeError
    );
});
