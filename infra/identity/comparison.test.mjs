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
