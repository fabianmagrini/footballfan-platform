import test from 'node:test';
import assert from 'node:assert/strict';
import {
  profileSchema,
  operatingProfile,
  profileName
} from '../../packages/contracts/dist/profiles.js';
test('defaults to local, denies unknown names and keeps access disabled', () => {
  assert.equal(operatingProfile().name, 'local');
  for (const name of profileName.options) {
    const p = operatingProfile(name);
    assert.equal(p.name, name);
    assert.equal(p.provider, name === 'local' ? 'local' : 'gcp');
    for (const flag of ['aiEnabled', 'automaticPublication', 'ingestionEnabled', 'publicAccess'])
      assert.equal(p[flag], false);
  }
  for (const input of ['prod', '', null, '__proto__']) assert.throws(() => operatingProfile(input));
});

test('inheritance cannot leak mutable policy, relax safety or introduce secrets', () => {
  const p = operatingProfile('personal');
  for (const patch of [
    { min: 3 },
    { pool: 1 },
    { staging: 'dedicated' },
    { poll: 13 },
    { trace: 1.1 },
    { password: 'x' },
    { members: 26 },
    { alerts: [50, 10, 5] },
    { pitr: false },
    { publicAccess: true },
    { registration: 'verified' },
    { region: 'loopback' },
    { rank: 0 }
  ])
    assert.throws(() => profileSchema.parse({ ...p, ...patch }));
  p.alerts.push(99);
  assert.deepEqual(operatingProfile('personal').alerts, [15, 30, 40, 50]);
  assert.throws(() => profileSchema.parse({ ...operatingProfile('production'), ha: false }));
});

import { readFileSync } from 'node:fs';
import { projection, path } from './projection.mjs';
test('Terraform profile projection matches runtime', () =>
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), projection()));
