import assert from 'node:assert/strict';
import test from 'node:test';
import { forecast, screen } from './readiness.mjs';

test('Personal GST applies once after summing unrounded Google components', () => {
  const r = forecast();
  assert.equal(r.components.reserves, 7.95);
  assert.equal(r.preTaxAUD, 42.64);
  assert.equal(r.gstAUD, 4.26);
  assert.equal(r.googleAUD, 46.9);
  assert.deepEqual(r.remaining, { google: 310, cloudflare: 1000, combined: 1310 });
  assert.equal(r.decision, 'review only');
  assert.equal(forecast({ extras: false }).googleAUD, 42.43);
  assert.equal(forecast({ cloudflareCents: 500 }).combinedAUD, 51.9);
});
test('provider budgets cannot borrow unused funds and equality only permits review', () => {
  assert.equal(screen(5000, 1000).decision, 'review only');
  for (const amounts of [
    [5001, 0],
    [0, 1001],
    [5001, 1000]
  ])
    assert.equal(screen(...amounts).decision, 'over budget');
});
test('long month includes extra snapshot calls and the alternate routes replace the baseline', () => {
  assert.equal(forecast({ hours: 744, fx: 0.6 }).decision, 'over budget');
  assert.equal(forecast({ route: 'nat' }).decision, 'over budget');
  const long = forecast({ hours: 744 });
  assert.ok(long.components.snapshot > forecast().components.snapshot);
  assert.equal(long.googleAUD, 47.27);
  assert.equal(forecast({ fx: 0.6 }).googleAUD, 49.72);
  assert.equal(forecast({ route: 'nat' }).googleAUD, 56.89);
  assert.equal(forecast({ tier: 'db-g1-small' }).googleAUD, 88.77);
});
test('invalid amounts and unsupported configurations fail closed', () => {
  for (const options of [
    { hours: 720 },
    { tier: 'unknown' },
    { route: 'both' },
    { fx: NaN },
    { fx: 0 },
    { extras: null },
    { cloudflareCents: -1 },
    { cloudflareCents: 0.3 }
  ])
    assert.throws(() => forecast(options), RangeError);
});
