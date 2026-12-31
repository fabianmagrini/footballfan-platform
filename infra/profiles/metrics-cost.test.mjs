import test from 'node:test';
import assert from 'node:assert/strict';
import { metricsUSD } from './metrics-cost.mjs';
import rates from './rates.json' with { type: 'json' };
const cents = (usage) => Math.round((metricsUSD(usage) * 100) / rates.usdPerAud);

test('sample pricing has no byte allowance', () => {
  assert.deepEqual(
    [0, 1, 5, 10].map((n) => cents({ samples: n * 1e6 })),
    [0, 9, 46, 92]
  );
  assert.equal(metricsUSD({ samples: 50e9 }), 3000);
});
test('byte pricing applies remaining account credit once', () => {
  assert.deepEqual(
    [150, 5, 0].map((freeMiB) => cents({ mib: 10, freeMiB })),
    [0, 198, 396]
  );
  assert.equal(metricsUSD({ mib: 151, freeMiB: 150 }), 0.258);
});
test('reject mixed billing, missing credit and unsupported tiers', () => {
  for (const input of [
    {},
    { samples: 1, mib: 2 },
    { samples: 1, freeMiB: 150 },
    { mib: 2 },
    { samples: -1 },
    { samples: 1.5 },
    { samples: 50e9 + 1 },
    { mib: NaN, freeMiB: 0 },
    { mib: 100001, freeMiB: 0 },
    { mib: 1, freeMiB: 151 }
  ])
    assert.throws(() => metricsUSD(input), RangeError);
});
