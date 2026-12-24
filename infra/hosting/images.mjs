import { candidate, roles } from '../candidate.mjs';
import { validScans } from '../scan.mjs';
import assert from 'node:assert/strict';

export function deploymentImages(record, now = Date.now()) {
  const { commit, platform, images, digest } = record;
  assert.equal(platform, 'linux/amd64');
  assert.equal(candidate(commit, platform, images).digest, digest);
  for (const role of roles)
    assert.ok(images[role].startsWith('ghcr.io/fabianmagrini/footballfan-platform/' + role + '@'));
  assert.ok(validScans(record, now, now), 'Missing, stale or failed candidate scans');
  return images;
}
