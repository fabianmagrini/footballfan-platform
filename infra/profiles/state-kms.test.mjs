import test from 'node:test';
import assert from 'node:assert/strict';
import { stateKmsUSD } from './state-kms.mjs';
import rates from './rates.json' with { type: 'json' };

test('two state keys retain previous versions across 90-day rotations', () => {
  for (const [rotations, operations, expected] of [
    [0, 10000, [23, 23]],
    [1, 10000, [41, 42]],
    [4, 10000, [97, 98]],
    [4, 100000, [138, 140]],
    [8, 10000, [170, 173]]
  ]) {
    const versions = 2 * (1 + rotations);
    assert.deepEqual(
      [730, 744].map((hours) =>
        Math.round((100 * stateKmsUSD(versions * hours, operations)) / rates.usdPerAud)
      ),
      expected
    );
  }
});

test('KMS bills partial version lifetimes and fractional operation batches', () => {
  assert.equal(stateKmsUSD(0, 0), 0);
  assert.equal(stateKmsUSD(0, 25000), 0.075);
  assert.equal(stateKmsUSD(2 * 730 + 2 * 12.5, 0), 1485 * 0.000082192);
  for (const value of [NaN, Infinity, -1, '1']) {
    assert.throws(() => stateKmsUSD(value, 0));
    assert.throws(() => stateKmsUSD(0, value));
  }
  assert.throws(() => stateKmsUSD(0, 0.5));
});
