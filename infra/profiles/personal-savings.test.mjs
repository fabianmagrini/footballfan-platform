import assert from 'node:assert/strict';
import test from 'node:test';
import { forecast } from './readiness.mjs';
import { options, savings } from './personal-savings.mjs';

test('unchanged topology preserves READY-02 across routing and exchange rates', () => {
  for (const route of ['web-only', 'nat'])
    for (const hours of [730, 744])
      for (const fx of [0.6519, 0.6]) {
        const inputs = { route, hours, fx };
        assert.equal(savings(inputs).googleAUD, forecast(inputs).googleAUD);
      }
});
test('direct export alone stays over and lower volume preserves its margin under stress', () => {
  assert.equal(savings(options.direct).googleAUD, 45.33);
  assert.equal(savings(options.light).googleAUD, 39.66);
  assert.equal(savings(options.lightDirect).googleAUD, 38.09);
  assert.equal(savings({ ...options.lightDirect, hours: 744, fx: 0.6 }).decision, 'review only');
});
test('scheduled availability deducts only stopped Micro compute and rounds up hours', () => {
  const short = savings(options.eightHours);
  assert.equal(short.running, 244);
  assert.equal(short.googleAUD, 35.25);
  assert.equal(short.googleMarginAUD, 14.75);
  assert.equal(short.combinedMarginAUD, 24.75);
  assert.equal(savings({ ...options.eightHours, route: 'nat' }).decision, 'review only');
  for (const [dailyHours, price] of [
    [6, 35.6],
    [8, 37.22],
    [9, 38.02],
    [12, 40.44]
  ]) {
    const row = savings({ dailyHours, hours: 744, fx: 0.6 });
    assert.equal(row.googleAUD, price);
    assert.equal(row.running, dailyHours * 31);
  }
});
test('reject invalid comparison assumptions', () => {
  for (const dailyHours of [0, 25, -1, NaN, 3.1])
    assert.throws(() => savings({ dailyHours }), RangeError);
  for (const invalid of [{ light: 1 }, { direct: 'true' }, { route: 'unknown' }, { fx: 0 }])
    assert.throws(() => savings(invalid), RangeError);
});
