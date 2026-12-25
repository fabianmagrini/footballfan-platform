import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { roles } from '../candidate.mjs';
export function registryCopies(project, images) {
  assert.match(project, /^ff-staging-[a-z0-9-]{1,18}[a-z0-9]$/);
  return Object.fromEntries(
    roles.map((role) => {
      const ref = images[role];
      const prefix = 'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@';
      assert(ref.startsWith(prefix));
      const digest = ref.slice(prefix.length);
      assert.match(digest, /^sha256:[a-f0-9]{64}$/);
      return [
        role,
        'australia-southeast1-docker.pkg.dev/' + project + '/footballfan/' + role + '@' + digest
      ];
    })
  );
}
export function mirroredSlots(project, records, rehearsal, lookup, profile) {
  assert(profile === undefined || ['personal', 'beta', 'production'].includes(profile));
  const { blue, green } = records;
  assert.equal(rehearsal.baseline.digest, blue.digest);
  assert.equal(rehearsal.current.digest, green.digest);
  assert.notEqual(blue.commit, green.commit);
  assert.deepEqual(rehearsal.passed, ['baseline', 'promotion', 'rollback']);
  const images = {};
  for (const slot of ['blue', 'green']) {
    images[slot] = registryCopies(project, records[slot].images);
    for (const ref of Object.values(images[slot]))
      assert.equal(lookup(ref), ref.split('@')[1], 'Registry digest mismatch');
  }
  // Keep baseline verification even when only the current candidate is hosted.
  return profile === 'personal' || profile === 'beta' ? { blue: images.green } : images;
}

export function manifestDigest(bytes, ref) {
  const digest = (b) => 'sha256:' + createHash('sha256').update(b).digest('hex');
  const exact = digest(bytes);
  // crane may append one newline to its stdout.
  return ref.endsWith('@' + exact) || bytes.at(-1) !== 10 ? exact : digest(bytes.subarray(0, -1));
}
