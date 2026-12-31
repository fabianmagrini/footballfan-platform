import test from 'node:test';
import assert from 'node:assert/strict';
import rates from './rates.json' with { type: 'json' };
import { uptimeCostUSD } from './uptime-cost.mjs';
const check = { minutes: 5, locations: 3 };
const input = { hours: 730, checks: [check], freeExecutions: 0 };
test('public probe frequencies over average and long months', () => {
  for (const [minutes, count, cents, long] of [
    [1, 131400, 6047, 6163],
    [5, 26280, 1209, 1233],
    [10, 13140, 605, 616],
    [15, 8760, 403, 411]
  ]) {
    const usage = { ...input, checks: [{ ...check, minutes }] };
    assert.equal(uptimeCostUSD(usage).executions, count);
    assert.equal(uptimeCostUSD({ ...usage, freeExecutions: 1e6 }).total, 0);
    assert.deepEqual(
      [730, 744].map((hours) =>
        Math.round((100 * uptimeCostUSD({ ...usage, hours }).total) / rates.usdPerAud)
      ),
      [cents, long]
    );
  }
});
test('remaining project allowance applies once across all checks', () => {
  assert.equal(uptimeCostUSD({ ...input, checks: [] }).total, 0);
  assert.equal(
    uptimeCostUSD({ ...input, checks: [check, check], freeExecutions: 52559 }).billable,
    1
  );
  assert.equal(
    uptimeCostUSD({
      ...input,
      checks: Array(8).fill({ ...check, minutes: 1 }),
      freeExecutions: 1e6
    }).billable,
    51200
  );
});
test('reject invalid public check schedules and credits', () => {
  for (const patch of [
    { hours: 745 },
    { hours: 0 },
    { checks: [{ ...check, minutes: 2 }] },
    { checks: [{ ...check, locations: 2 }] },
    { freeExecutions: 1e6 + 1 },
    { freeExecutions: -1 }
  ])
    assert.throws(() => uptimeCostUSD({ ...input, ...patch }), RangeError);
});
