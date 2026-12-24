import { stagingPair } from './staging.mjs';
import { createHash } from 'node:crypto';
import { scanAll } from './scan.mjs';
const config = 'sha256:' + 'c'.repeat(64);
const raw = JSON.stringify({ schemaVersion: 2, config: { digest: config }, layers: [{}] });
const hash = createHash('sha256').update(raw).digest('hex');
import { candidate } from './candidate.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { blockers, checks } from './release.mjs';
const commit = 'a'.repeat(40),
  images = Object.fromEntries(
    ['web', 'api', 'worker'].map((role) => [role, 'ghcr.io/example/' + role + '@sha256:' + hash])
  ),
  lock = candidate(commit, 'linux/amd64', images),
  { digest } = lock;
const now = Date.parse('2026-01-01T00:00:00Z');
const item = {
  owner: 'test',
  passed: true,
  commit,
  digest,
  at: new Date(now).toISOString(),
  evidence: 'https://example.org/test'
};
function fixture(ref, at = new Date(now).toISOString()) {
  return {
    raw,
    version: { Version: '0.76.2', VulnerabilityDB: { UpdatedAt: at } },
    report: {
      ArtifactName: ref,
      CreatedAt: at,
      Metadata: { ImageID: config, ImageConfig: { os: 'linux', architecture: 'amd64' } },
      Results: [{ Class: 'os-pkgs' }]
    }
  };
}
const record = {
  ...lock,
  scans: Object.fromEntries(
    Object.entries(images).map(([role, ref]) => [
      role,
      { role, ref, digest, config, scanner: '0.76.2', database: item.at, at: item.at, findings: 0 }
    ])
  ),
  checks: Object.fromEntries(checks.map((name) => [name, item]))
};
test('requires complete dated evidence for the current build', () => {
  assert.deepEqual(blockers(record, commit, now), []);
  assert.equal(blockers({}, commit, now).length, checks.length + 2);
  assert(blockers(record, 'b'.repeat(40), now).includes('commit'));
  for (const patch of [
    { owner: ' ' },
    { evidence: '' },
    { passed: false },
    { commit: 'different' },
    { digest: 'different' },
    { at: 'invalid' },
    { at: '2025-12-01' },
    { at: '2026-01-02' }
  ]) {
    const changed = { ...record, checks: { ...record.checks, imageScan: { ...item, ...patch } } };
    assert.deepEqual(blockers(changed, commit, now), ['imageScan']);
  }
});

test('lock binds every role and platform in fixed order', () => {
  assert.deepEqual(
    candidate(commit, lock.platform, { worker: images.worker, api: images.api, web: images.web }),
    lock
  );
  for (const patch of [
    { platform: 'linux/arm64' },
    { images: { ...images, api: images.web } },
    { images: { ...images, extra: images.api } },
    { images: { web: images.web } }
  ])
    assert(blockers({ ...record, ...patch }, commit, now).includes('digest'));
  for (const web of [
    'app:latest',
    '--help',
    images.web.replace('@', ':tag@'),
    images.web + ' ',
    images.web.slice(1, -1),
    null
  ])
    assert.throws(() => candidate(commit, lock.platform, { ...images, web }));
});

test('checks exact registry bytes, image configuration and all roles even on failure', () => {
  const read = (ref) => fixture(ref, new Date(Date.now() - 1000).toISOString());
  assert.deepEqual(Object.keys(scanAll(lock, read).scans), ['web', 'api', 'worker']);
  for (const change of [
    (x) => (x.raw += ' '),
    (x) => (x.report.Metadata.ImageID = 'other'),
    (x) => (x.report.ArtifactName = 'other'),
    (x) => (x.report.Metadata.ImageConfig.architecture = 'arm64'),
    (x) => (x.report.Results = []),
    (x) => (x.report.Results[0].Vulnerabilities = [{ VulnerabilityID: 'TEST' }]),
    (x) => (x.version.VulnerabilityDB.UpdatedAt = 'invalid'),
    (x) => {
      throw Error('offline');
    }
  ]) {
    let count = 0;
    assert.throws(
      () =>
        scanAll(lock, (ref) => {
          count++;
          const data = read(ref);
          if (ref === images.api) change(data);
          return data;
        }),
      /api:/
    );
    assert.equal(count, 3);
  }
  assert.throws(() => scanAll({ ...lock, digest: 'wrong' }, read), /digest mismatch/);
});
test('approval alone cannot replace current scans', () => {
  for (const patch of [
    { findings: 1 },
    { ref: images.api },
    { digest: 'other' },
    { scanner: 'unknown' },
    { at: '2025-12-30T00:00:00Z' },
    { database: '2025-12-20T00:00:00Z' }
  ]) {
    assert.deepEqual(
      blockers(
        { ...record, scans: { ...record.scans, web: { ...record.scans.web, ...patch } } },
        commit,
        now
      ),
      ['imageScan']
    );
  }
  assert.deepEqual(blockers({ ...record, scans: {} }, commit, now), ['imageScan']);
});

test('staging requires different verified sets on the same platform and approved main workflow', () => {
  const oldCommit = 'd'.repeat(40);
  const old = candidate(oldCommit, lock.platform, {
    ...images,
    web: images.web.replace(hash, 'c'.repeat(64))
  });
  const run = {
    path: '.github/workflows/candidates.yml',
    event: 'workflow_dispatch',
    head_branch: 'main',
    conclusion: 'success',
    head_sha: oldCommit
  };
  const pair = (previous, metadata = run) =>
    stagingPair(lock, previous, metadata, commit, lock.platform, 'ghcr.io/example');
  assert.deepEqual(pair(old), [
    images.api,
    images.web,
    images.worker,
    old.images.api,
    old.images.web,
    old.images.worker
  ]);
  for (const patch of [
    { path: 'other' },
    { head_branch: 'feature' },
    { conclusion: 'failure' },
    { head_sha: commit },
    { event: 'pull_request' }
  ])
    assert.throws(() => pair(old, { ...run, ...patch }));
  for (const invalid of [
    lock,
    { ...old, digest: 'bad' },
    candidate(oldCommit, 'linux/arm64', old.images),
    candidate(oldCommit, lock.platform, images),
    candidate(oldCommit, lock.platform, { ...old.images, api: images.worker })
  ])
    assert.throws(() => pair(invalid));
});
