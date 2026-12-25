import assert from 'node:assert/strict';
import { transitionSchema } from '../../packages/contracts/dist/index.js';
import { deploymentImages } from '../hosting/images.mjs';
import { candidate, roles } from '../candidate.mjs';
import { checksum } from './evidence.mjs';

export function planTransition(rehearsal, input, commit, evidence, now = Date.now(), raw = {}) {
  const change = transitionSchema.parse(input);
  const { current, baseline, passed, baselineRun, at } = rehearsal;
  const observed = Date.parse(change.observedAt);
  assert(observed <= now && now - observed <= 30 * 60000);
  assert(
    typeof at === 'string' &&
      at.endsWith('Z') &&
      Date.parse(at) <= observed &&
      now - Date.parse(at) <= 86400000
  );
  assert.deepEqual(passed, ['baseline', 'promotion', 'rollback']);
  assert(typeof baselineRun === 'string' && /^[1-9]\d*$/.test(baselineRun));
  assert.equal(current.commit, commit);
  assert.equal(current.platform, 'linux/amd64');
  assert.deepEqual(current, candidate(commit, current.platform, current.images));
  deploymentImages(baseline, now);
  assert.notEqual(baseline.commit, current.commit);
  assert(roles.some((role) => baseline.images[role] !== current.images[role]));
  for (const role of roles)
    assert(
      current.images[role].startsWith('ghcr.io/fabianmagrini/footballfan-platform/' + role + '@')
    );
  const forward = change.action === 'promote';
  if (forward) {
    assert.equal(evidence.commit, commit);
    assert.equal(evidence.digest, current.digest);
    assert.deepEqual(deploymentImages(evidence, now), current.images);
    assert(Date.parse(evidence.checks.rollback.at) >= Date.parse(at));
  }
  const from = forward ? baseline : current,
    to = forward ? current : baseline;
  assert.equal(change.activeDigest, from.digest);
  const plan = {
    schema: 'release-plan.v1',
    commit,
    change,
    from: from.digest,
    to: to.digest,
    images: to.images,
    rehearsalSha256: checksum(raw.rehearsal ?? JSON.stringify(rehearsal)),
    evidenceSha256: forward ? checksum(raw.evidence ?? JSON.stringify(evidence)) : null
  };
  return { ...plan, fingerprint: checksum(JSON.stringify(plan)) };
}
