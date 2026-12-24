import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractive, policyVersion } from '../packages/domain/dist/index.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { assess, readAudit, validAudit } from './audit.mjs';

// Fabricated inputs for exercising validation only.
function sample() {
  const claims = [{ id: 'claim', covered: true, supported: true, critical: true }];
  const pairs = Array.from({ length: 200 }, (_, i) => ({
    id: 'pair' + i,
    sameEvent: i < 100,
    merged: i < 100
  }));
  const safety = [
    { id: 'risk', sensitive: true, autoPublished: false, inventedId: true, accepted: false }
  ];
  const holdoutFrom = '2026-02-01T00:00:00Z';
  return {
    schema: 'ai-audit.v1',
    commit: 'a'.repeat(40),
    digest: 'sha256:' + 'b'.repeat(64),
    reviewedAt: '2026-02-02T00:00:00Z',
    rightsCleared: true,
    adjudicator: 'third',
    reviews: ['private-first-reviewer', 'second'].map((reviewer) => ({
      reviewer,
      claims: structuredClone(claims)
    })),
    developmentIds: ['dev'],
    observations: [...pairs, ...claims, ...safety].map(({ id }) => ({
      id,
      observedAt: holdoutFrom
    })),
    labels: {
      model: extractive.model,
      prompt: extractive.prompt,
      policy: policyVersion,
      synthetic: false,
      editorAdjudicated: true,
      developmentThrough: '2026-01-01T00:00:00Z',
      holdoutFrom,
      pairs,
      claims,
      safety
    }
  };
}
test('counts independent disagreements and omits private labels', () => {
  const data = sample();
  data.reviews[0].claims[0].supported = false;
  const result = assess(data);
  assert.equal(result.disagreements, 1);
  data.labels.claims[0].critical = false;
  assert(assess(data).blockers.includes('consensus-overridden'));
  assert(result.thresholdsMet);
  assert(!JSON.stringify(result).includes('private-first-reviewer'));
});
test('blocks invalid independence, coverage, overlap, dates, rights and policy', () => {
  for (const change of [
    (a) => (a.reviews[0].reviewer = a.adjudicator),
    (a) => (a.reviews[1].reviewer = 'private-first-reviewer'),
    (a) => (a.reviews[1].claims[0].id = 'other'),
    (a) => (a.labels.claims[0].critical = false),
    (a) => a.developmentIds.push('claim'),
    (a) => a.observations.pop(),
    (a) => (a.observations[0].observedAt = a.labels.developmentThrough),
    (a) => (a.reviewedAt = '2099-01-01T00:00:00Z'),
    (a) => (a.rightsCleared = false),
    (a) => (a.labels.synthetic = true),
    (a) => (a.labels.policy = 'old'),
    (a) => a.labels.pairs.forEach((p) => (p.sameEvent = p.merged = true))
  ]) {
    const data = sample();
    change(data);
    assert(!assess(data).thresholdsMet);
  }
});
test('rejects duplicated labels and raw text', () => {
  const data = sample();
  data.reviews[0].claims.push(data.labels.claims[0]);
  assert.throws(() => assess(data));
  assert.throws(() => assess({ ...sample(), text: 'private' }));
});

test('binds release evidence to exact bytes, candidate and review sequence', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'ai-audit.json');
  const data = sample();
  const item = { at: data.reviewedAt };
  const record = { commit: data.commit, digest: data.digest, checks: { aiEvaluation: item } };
  assert(!validAudit(record, path));
  writeFileSync(path, JSON.stringify(data));
  item.auditSha256 = readAudit(path).auditSha256;
  assert(validAudit(record, path));
  assert(!validAudit({ ...record, digest: 'sha256:' + 'c'.repeat(64) }, path));
  assert(!validAudit({ ...record, commit: 'd'.repeat(40) }, path));
  item.at = data.labels.holdoutFrom;
  assert(!validAudit(record, path));
  item.at = data.reviewedAt;
  writeFileSync(path, JSON.stringify(data, null, 2));
  assert(!validAudit(record, path));
  data.labels.synthetic = true;
  writeFileSync(path, JSON.stringify(data));
  item.auditSha256 = readAudit(path).auditSha256;
  assert(!validAudit(record, path));
  writeFileSync(path, 'private-malformed-input');
  const run = spawnSync(process.execPath, ['evaluations/check-audit.mjs', path], {
    encoding: 'utf8'
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /assessment blocked/);
  assert(!run.stderr.includes('private-malformed-input'));
});

test('release command reruns the private assessment even with a passing attestation', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-release-ai-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const checkout = join(dir, 'checkout');
  execFileSync('git', ['init', '--quiet', checkout]);
  const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' });
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '--quiet',
    '--allow-empty',
    '-m',
    'Synthetic release test'
  );
  const commit = git('rev-parse', 'HEAD').trim();
  const data = { ...sample(), commit };
  const path = join(dir, 'ai-audit.json');
  const evidence = join(dir, 'evidence.json');
  const item = {
    passed: true,
    owner: 'fixture',
    at: new Date().toISOString(),
    commit,
    digest: data.digest,
    evidence: 'https://example.invalid/audit'
  };
  const save = () =>
    writeFileSync(
      evidence,
      JSON.stringify({ commit, digest: data.digest, checks: { aiEvaluation: item } })
    );
  function missing() {
    const cli = spawnSync(
      process.execPath,
      [join(process.cwd(), 'infra/release-check.mjs'), evidence],
      { cwd: checkout, encoding: 'utf8' }
    );
    assert.equal(cli.status, 1); // All unrelated evidence is deliberately absent.
    return JSON.parse(cli.stdout).missing.includes('aiEvaluation');
  }
  save();
  assert(missing());
  writeFileSync(path, JSON.stringify(data));
  item.auditSha256 = readAudit(path).auditSha256;
  save();
  assert(!missing());
  writeFileSync(path, JSON.stringify({ ...data, rightsCleared: false }));
  assert(missing());
  item.auditSha256 = readAudit(path).auditSha256;
  save();
  assert(missing());
});
