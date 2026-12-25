import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { operationChecks, incidents } from '../packages/contracts/dist/index.js';
import { assessOperations, operationalBlockers, hash } from './operations.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retentionClasses } from '../packages/contracts/dist/index.js';
import { verifyRights } from './operations.mjs';
const at = '2026-01-10T12:00:00Z';
const now = Date.parse(at);
const later = '2026-01-11T12:00:00Z';
function sample() {
  const source = { id: 'outlet', domain: 'outlet.example', version: '3', terms: 'terms-3' };
  const rule = {
    owner: 'custodian',
    purpose: 'test',
    trigger: 'collection',
    days: 10,
    disposition: 'expire',
    procedure: 'test-only',
    testEvidence: 'test-ref'
  };
  const schedule = Object.fromEntries(retentionClasses.map((name) => [name, { ...rule }]));
  return [
    {
      capturedAt: at,
      sources: [
        {
          ...source,
          method: 'api',
          reviewer: 'reviewer',
          reviewedAt: at,
          enabledUses: ['links', 'fetch', 'headline']
        }
      ]
    },
    {
      grants: [
        {
          ...source,
          approvedUses: ['links', 'fetch', 'headline'],
          expiresAt: later,
          retentionDays: 10,
          revocationTest: 'revoked'
        }
      ],
      retention: {
        schedule,
        holdProcedure: 'hold',
        restoreReconciliation: 'restore',
        exportTest: 'export',
        deletionTest: 'delete'
      }
    }
  ];
}
test('every retention class requires a bounded policy and evidence', () => {
  const [registry, policy] = sample();
  assert(verifyRights(registry, policy, now));
  for (const name of retentionClasses) {
    const copy = structuredClone(policy);
    delete copy.retention.schedule[name];
    assert.throws(() => verifyRights(registry, copy, now));
  }
  for (const field of ['deletionTest', 'exportTest', 'restoreReconciliation', 'holdProcedure']) {
    assert.throws(() =>
      verifyRights(registry, { ...policy, retention: { ...policy.retention, [field]: ' ' } }, now)
    );
  }
  policy.retention.schedule.accounts.days = 0;
  assert.throws(() => verifyRights(registry, policy, now));
});
test('rights cover exactly the live registry at matching policy revisions', () => {
  for (const change of [
    (r, p) => (p.grants[0].version = '2'),
    (r, p) => (p.grants[0].terms = 'old'),
    (r, p) => (p.grants[0].domain = 'other.example'),
    (r, p) => (p.grants[0].expiresAt = at),
    (r, p) => (p.grants[0].retentionDays = 9),
    (r) => r.sources[0].enabledUses.push('ai'),
    (r) => (r.sources[0].reviewedAt = later),
    (r) => (r.capturedAt = later),
    (r) => (r.capturedAt = '2025-12-01T01:00:00Z'),
    (r) => r.sources.push({ ...r.sources[0], id: 'unknown' })
  ]) {
    const [r, p] = sample();
    change(r, p);
    assert.equal(verifyRights(r, p, now), false);
  }
});
test('fixtures, duplicates and empty inventories cannot serve as rights evidence', () => {
  const [r, p] = sample();
  for (const sources of [
    [],
    [r.sources[0], r.sources[0]],
    [{ ...r.sources[0], method: 'fixture' }]
  ])
    assert.throws(() => verifyRights({ ...r, sources }, p, now));
});

function evidence() {
  const [registry, governance] = sample();
  const approval = (name) => ({
    owner: name,
    approved: true,
    at,
    evidence: 'https://example.invalid/' + name
  });
  const duty = {
    primary: 'lead',
    backup: 'deputy',
    from: at,
    through: later,
    escalation: 'route',
    handoff: 'shift'
  };
  const data = {
    schema: 'operations.v1',
    environment: 'staging',
    commit: 'a'.repeat(40),
    digest: 'sha256:' + 'b'.repeat(64),
    registrySha256: hash(JSON.stringify(registry)),
    governance,
    coverage: {
      operations: { ...duty },
      moderationCoverage: { ...duty },
      editorialCoverage: { ...duty }
    },
    moderation: {
      safetyEscalation: 'on-call',
      appeals: 'review',
      abuseControls: 'test',
      privateReports: 'case'
    },
    editorial: {
      publicationGate: 'review',
      corrections: 'fix',
      withdrawals: 'remove',
      manualFallback: 'switch'
    },
    exercises: Object.fromEntries(
      incidents.map((name) => [
        name,
        {
          lead: 'duty',
          detected: '2026-01-10T11:00:00Z',
          acknowledged: '2026-01-10T11:10:00Z',
          contained: '2026-01-10T11:20:00Z',
          verified: at,
          evidence: 'test-' + name,
          openBlockers: 0
        }
      ])
    ),
    recoveryPoint: '2026-01-09T11:00:00Z',
    approvals: Object.fromEntries(operationChecks.map((name) => [name, approval(name)]))
  };
  return [data, registry];
}
test('requires ordered fresh exercises, recovery objectives, active coverage and subsequent approvals', () => {
  const [data, registry] = evidence();
  assert.deepEqual(assessOperations(data, registry, now), []);
  for (const change of [
    (d) => (d.exercises.ai.acknowledged = later),
    (d) => (d.exercises.rollback.detected = '2025-12-01T00:00:00Z'),
    (d) => (d.exercises.safety.contained = '2026-01-10T11:01:00Z'),
    (d) => (d.recoveryPoint = '2026-01-09T10:59:59Z'),
    (d) => (d.exercises.recovery.detected = '2026-01-10T07:59:59Z'),
    (d) => (d.coverage.moderationCoverage.backup = 'lead'),
    (d) => (d.coverage.editorialCoverage.through = at),
    (d) => (d.coverage.operations.from = later),
    (d) => (d.approvals.retention.at = '2026-01-10T11:59:59Z'),
    (d) => (d.approvals.sourceRights.at = later)
  ]) {
    const copy = structuredClone(data);
    change(copy);
    assert(assessOperations(copy, registry, now).length);
  }
});
test('rejects simulated, incomplete or unresolved records', () => {
  for (const change of [
    (d) => (d.environment = 'local'),
    (d) => (d.exercises.safety.openBlockers = 1),
    (d) => delete d.exercises.withdrawal,
    (d) => delete d.moderation.appeals,
    (d) => delete d.editorial.manualFallback,
    (d) => (d.approvals.operations.approved = false),
    (d) => delete d.approvals.editorialCoverage,
    (d) => (d.approvals.moderationCoverage.evidence = 'http://example.org/x')
  ]) {
    const [data, registry] = evidence();
    change(data);
    assert.throws(() => assessOperations(data, registry, now));
  }
});
test('checks private files against candidate, approvals and exact registry bytes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-ops-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [data, registry] = evidence();
  const bytes = JSON.stringify(data);
  const checks = Object.fromEntries(
    operationChecks.map((name) => [
      name,
      { ...data.approvals[name], operationsSha256: hash(bytes) }
    ])
  );
  const record = { commit: data.commit, digest: data.digest, checks };
  const check = () => operationalBlockers(record, dir, now);
  assert.equal(check().length, 5);
  const path = join(dir, 'operations.json'),
    snapshot = join(dir, 'source-registry.json');
  writeFileSync(path, bytes);
  writeFileSync(snapshot, JSON.stringify(registry));
  assert.deepEqual(check(), []);
  for (const name of operationChecks) {
    for (const key of ['owner', 'at', 'evidence', 'operationsSha256']) {
      const original = checks[name][key];
      checks[name][key] = 'changed';
      assert.deepEqual(check(), [name]);
      checks[name][key] = original;
    }
  }
  assert.equal(operationalBlockers({ ...record, commit: 'other' }, dir, now).length, 5);
  assert.equal(operationalBlockers({ ...record, digest: 'other' }, dir, now).length, 5);
  writeFileSync(snapshot, JSON.stringify(registry, null, 2));
  assert.equal(check().length, 5);
  writeFileSync(path, 'private-marker');
  const cli = spawnSync(process.execPath, ['infra/operations-check.mjs', dir], {
    encoding: 'utf8'
  });
  assert.equal(cli.status, 1);
  assert(!cli.stderr.includes('private-marker'));
});

test('operations and release commands require the same verified evidence', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-cli-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [data, registry] = evidence();
  const shift = Date.now() - now - 60000;
  const checkout = join(dir, 'checkout');
  execFileSync('git', ['init', '-q', checkout]);
  const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' });
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'Operational test fixture'
  );
  data.commit = git('rev-parse', 'HEAD').trim();
  const current = (value) =>
    JSON.stringify(value, (_, v) =>
      typeof v === 'string' && v.startsWith('2026-01-')
        ? new Date(Date.parse(v) + shift).toISOString()
        : v
    );
  const file = join(dir, 'source-registry.json');
  writeFileSync(file, current(registry));
  data.registrySha256 = hash(current(registry));
  const bytes = current(data);
  writeFileSync(join(dir, 'operations.json'), bytes);
  const run = () =>
    spawnSync(process.execPath, ['infra/operations-check.mjs', dir], { encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    event: 'operations.check',
    failures: [],
    operationsSha256: hash(bytes)
  });
  const { commit, digest, approvals } = JSON.parse(bytes);
  const checks = Object.fromEntries(
    operationChecks.map((name) => [
      name,
      { ...approvals[name], commit, digest, passed: true, operationsSha256: hash(bytes) }
    ])
  );
  const record = join(dir, 'evidence.json');
  function missing() {
    writeFileSync(record, JSON.stringify({ commit, digest, checks }));
    const cli = spawnSync(
      process.execPath,
      [join(process.cwd(), 'infra/release-check.mjs'), record],
      { cwd: checkout, encoding: 'utf8' }
    );
    assert.equal(cli.status, 1); // Unrelated release checks are deliberately absent.
    return JSON.parse(cli.stdout)
      .missing.filter((name) => operationChecks.includes(name))
      .sort();
  }
  assert.deepEqual(missing(), []);
  checks.editorialCoverage.owner = 'different';
  assert.deepEqual(missing(), ['editorialCoverage']);
  checks.editorialCoverage.owner = approvals.editorialCoverage.owner;
  writeFileSync(file, '{}');
  assert.equal(run().status, 1);
  assert.deepEqual(missing(), [...operationChecks].sort());
  rmSync(join(dir, 'operations.json'));
  assert.deepEqual(missing(), [...operationChecks].sort());
});
