import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deploymentImages } from './images.mjs';
import { candidate, roles } from '../candidate.mjs';

test('hosting binds the architecture, registry and every fresh scan to the candidate', () => {
  const now = Date.now(),
    at = new Date(now).toISOString();
  const images = Object.fromEntries(
    roles.map((role) => [
      role,
      'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@sha256:' + '1'.repeat(64)
    ])
  );
  const lock = candidate('b'.repeat(40), 'linux/amd64', images);
  const scans = Object.fromEntries(
    roles.map((role) => [
      role,
      {
        role,
        at,
        digest: lock.digest,
        ref: images[role],
        config: 'sha256:' + '2'.repeat(64),
        database: at,
        scanner: '0.76.2',
        findings: 0
      }
    ])
  );
  const record = { ...lock, scans };
  assert.deepEqual(deploymentImages(record, now), images);
  for (const patch of [
    { scans: {} },
    { platform: 'linux/arm64' },
    { digest: 'changed' },
    { scans: { ...scans, web: { ...scans.web, findings: 1 } } }
  ])
    assert.throws(() => deploymentImages({ ...record, ...patch }, now));
  assert.throws(() => deploymentImages(record, now + 86400001));
});
