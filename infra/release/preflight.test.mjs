import test from 'node:test';
import assert from 'node:assert/strict';
import { qualify } from './preflight.mjs';
const commit = 'a'.repeat(40),
  digest = 'sha256:' + 'b'.repeat(64);
const now = Date.parse('2026-12-27T12:00:00Z');
const review = {
  owner: 'private fixture owner',
  approved: true,
  evidence: 'https://review.example/secret',
  at: new Date(now).toISOString()
};
const record = { commit, digest };
const bundle = {
  commit,
  digest,
  project: 'ff-staging-personal-demo42',
  profile: 'personal',
  reviews: { 'PRE-01': review }
};
test('every staging profile fails closed without release evidence or grants', () => {
  for (const name of ['personal', 'beta', 'production']) {
    const report = qualify(name, 'demo42', commit);
    assert.equal(report.decision, 'hold');
    assert.equal(report.activation, false);
    assert.equal(report.provision, false);
    assert.equal(report.outstanding.length, 12);
    assert.ok(report.missingReleaseEvidence.includes('sourceRights'));
    assert.ok(report.holds.includes('no approved external feeds'));
  }
  for (const name of ['local', 'unknown']) assert.throws(() => qualify(name, 'demo42', commit));
});
test('review receipts are time-limited, redacted and target bound', () => {
  const check = (input) => qualify('personal', 'demo42', commit, record, input, now);
  const result = check(bundle);
  assert.equal(result.outstanding.length, 11);
  assert.doesNotMatch(JSON.stringify(result), /secret|private fixture owner/);
  for (const patch of [
    { profile: 'beta' },
    { project: 'ff-staging-personal-other1' },
    { commit: 'c'.repeat(40) },
    { digest: 'sha256:' + 'd'.repeat(64) },
    ...[
      { at: new Date(now + 1).toISOString() },
      { at: new Date(now - 7 * 86400000 - 1).toISOString() },
      { approved: false },
      { evidence: 'http://review.example' }
    ].map((p) => ({ reviews: { 'PRE-01': { ...review, ...p } } }))
  ]) {
    assert.equal(check({ ...bundle, ...patch }).outstanding.length, 12);
  }
});
