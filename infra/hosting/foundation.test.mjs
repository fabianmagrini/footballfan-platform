import test from 'node:test';
import assert from 'node:assert/strict';
import { readiness } from './foundation.mjs';
test('Personal foundation report separates seed scope from hosting risk', () => {
  const report = readiness();
  assert.equal(report.decision, 'hold');
  assert.equal(report.ownerDecision, 'pending');
  assert.equal(report.provision, false);
  assert.equal(report.hosting, false);
  assert.equal(report.resources.length, 34);
  assert.equal(report.resources.filter((a) => a.startsWith('google_project.isolated')).length, 2);
  assert.equal(report.resources.filter((a) => a.startsWith('google_project_service.')).length, 17);
  assert.deepEqual(report.budget, { currency: 'AUD', target: 50, alerts: [15, 30, 40, 50] });
  assert.deepEqual(report.hostingForecastAUD, {
    base: 46.9,
    stressGoogle: 50.13,
    stressGoogleRemaining: -0.13
  });
});

import { spawnSync } from 'node:child_process';
test('offline report stays on hold and rejects mixed modes or execution', () => {
  const run = (...args) =>
    spawnSync(process.execPath, ['infra/hosting/foundation-cli.mjs', ...args], {
      encoding: 'utf8',
      input: '{}'
    });
  const result = run('report');
  assert.equal(result.status, 2);
  assert.deepEqual(JSON.parse(result.stdout), readiness());
  for (const args of [
    [],
    ['apply'],
    ['report', 'private-example'],
    ['request', 'private-example'],
    ['compare', 'private-example', 'missing', 'missing']
  ]) {
    const denied = run(...args);
    assert.equal(denied.status, 1);
    assert.equal(denied.stdout, '');
    assert.doesNotMatch(denied.stderr, /private-example/);
  }
});
