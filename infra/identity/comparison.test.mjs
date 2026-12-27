import test from 'node:test';
import assert from 'node:assert/strict';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';

test('Personal remains within the evaluated social sign-in allowances even with two identities each', () => {
  const members = operatingProfile('personal').members;
  assert.equal(members, 25);
  assert.ok(members <= 25000);
  assert.ok(members * 2 <= 50000);
  assert.ok(members * 2 <= 3000);
});

import { estimate } from './cost.mjs';
test('quotes floors separately from optional domain and operator time', () => {
  assert.deepEqual(estimate('local'), { fixtures: 0 });
  for (const name of ['personal', 'beta', 'production']) {
    assert.deepEqual(estimate(name), { better: 0, workos: 0, clerk: 20, auth0: 35, google: 0 });
    assert.equal(
      estimate(name, { hours: 2, hourly: 50, extras: 5, customDomain: true }).workos,
      204
    );
  }
  assert.throws(() => estimate('personal', { hours: -1 }));
});
