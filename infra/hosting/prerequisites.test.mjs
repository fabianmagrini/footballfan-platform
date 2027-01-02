import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, mkdtempSync, realpathSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { foundation, digest } from './execution.mjs';
import { prerequisites, removalVerified } from './prerequisites.mjs';

const now = Date.UTC(2027, 0, 1, 10, 30);
const time = (m) => new Date(now + m * 60000).toISOString();
const local = { commit: 'b'.repeat(40), gaps: [] };
const operator = 'user:fixture@footballfan.com.au',
  parent = 'organizations/123',
  account = 'ABCDEF-123456-ABCDEF';
const role = 'roles/resourcemanager.projectCreator';
function fixture() {
  return {
    schema: 'personal-prerequisites.v1',
    commit: local.commit,
    suffix: 'abcd1234',
    execution: {
      operator,
      observedOperator: operator,
      parent,
      billing: account,
      workspace: 'default',
      workspaceEncrypted: true,
      recoveryAccessVerified: true,
      inheritedAccessReviewed: true,
      keysAbsent: true,
      providerLock: digest(
        readFileSync(new URL('./bootstrap/.terraform.lock.hcl', import.meta.url))
      ),
      bindings: [{ principal: operator, role, resource: parent }],
      reviewed: time(-30),
      expires: time(30)
    },
    access: {
      readApprovedAt: time(-31),
      billingReadApprovedAt: time(-20),
      independentDirectory: true,
      iamRestoration: true,
      billingRecovery: true,
      paymentsRecovery: true,
      deviceFallback: true,
      coverageVerified: true
    },
    inventory: {
      observedAt: time(-18),
      adc: operator,
      parent,
      complete: true,
      existingProject: 'original-project',
      projects: [{ id: 'original-project', name: 'My First Project' }],
      includesPendingDeletions: true,
      capacity: 2,
      existingExcluded: true,
      policiesReviewed: true,
      logging: { observedAt: time(-15), parent, storageLocation: 'australia-southeast1' }
    },
    billing: {
      observedAt: time(-12),
      account,
      open: true,
      currency: 'AUD',
      completeInventory: true,
      existingPersonalBudgets: 0,
      oneOwner: true,
      recipientVerified: true,
      linkAuthority: true,
      budgetAuthority: true,
      servicesReviewed: true,
      serviceAddresses: foundation().filter((name) =>
        name.startsWith('google_project_service.required[')
      ),
      budget: { currency: 'AUD', target: 50, alerts: [15, 30, 40, 50], forecast: 50 }
    },
    grant: {
      approvedAt: time(-8),
      grantedAt: time(-7),
      observedAt: time(-5),
      expires: time(30),
      cleanupOwner: operator,
      domainCreationAbsent: true,
      removalPlan: true
    }
  };
}
const run = (input, context = local, env = {}) => prerequisites(input, context, now, env);
test('05d.7 even a consistent snapshot holds without granting authority', () => {
  const report = run(fixture());
  assert.deepEqual(report.gaps, []);
  assert.equal(report.next, 'independent-plan-review');
  assert.equal(report.decision, 'hold');
  assert(!report.provision && !report.providerAccess && !report.hosting);
  assert(run(undefined).gaps.includes('recovery-and-coverage'));
  assert(run(fixture(), { ...local, gaps: ['workspace-selector'] }).gaps.length);
  assert(run(fixture(), local, { TF_WORKSPACE: 'other' }).gaps.length);
});
function deny(cases) {
  for (const mutate of cases) {
    const f = fixture();
    mutate(f);
    const report = run(f);
    assert.equal(report.next, 'resolve-gaps', String(mutate));
    assert(!JSON.stringify(report).includes(operator));
  }
}
test('05d.4 rejects identity drift, omissions, stale observations and project conflicts', () =>
  deny([
    (f) => (f.commit = 'a'.repeat(40)),
    (f) => (f.execution.recoveryAccessVerified = false),
    (f) => delete f.access.deviceFallback,
    (f) => (f.access.coverageVerified = false),
    (f) => (f.access.readApprovedAt = time(-1)),
    (f) => (f.inventory.adc = 'user:other@footballfan.com.au'),
    (f) => (f.inventory.parent = 'organizations/456'),
    (f) => (f.inventory.complete = false),
    (f) => (f.inventory.existingExcluded = false),
    (f) => (f.inventory.capacity = 1),
    (f) => (f.inventory.projects[0].name = 'FF-STATE-PERSONAL-ABCD1234'),
    (f) => f.inventory.projects.push({ id: 'ff-staging-personal-abcd1234', name: 'other' }),
    (f) => (f.inventory.includesPendingDeletions = false),
    (f) => (f.inventory.logging.parent = 'organizations/456'),
    (f) => (f.inventory.logging.storageLocation = 'global'),
    (f) => (f.inventory.logging.observedAt = time(-31)),
    (f) => (f.inventory.observedAt = time(1))
  ]));
test('05d.5 blocks incompatible billing, duplicate budgets and missing service evidence', () =>
  deny([
    (f) => (f.billing.account = 'ABCDEF-123456-AAAAAA'),
    (f) => (f.billing.currency = 'USD'),
    (f) => (f.billing.open = false),
    (f) => (f.billing.existingPersonalBudgets = 1),
    (f) => (f.billing.oneOwner = false),
    (f) => (f.billing.budgetAuthority = false),
    (f) => (f.billing.linkAuthority = false),
    (f) => (f.billing.servicesReviewed = false),
    (f) => (f.billing.serviceAddresses[0] = f.billing.serviceAddresses[1]),
    (f) => (f.billing.budget.forecast = 49),
    (f) => f.billing.budget.alerts.pop(),
    (f) => (f.billing.completeInventory = false),
    (f) => delete f.access.paymentsRecovery,
    (f) => delete f.access.billingReadApprovedAt,
    (f) => (f.billing.observedAt = time(-21))
  ]));
test('05d.6 rejects wrong scope, permanent, expired and unapproved grants', () =>
  deny([
    (f) => (f.execution.bindings[0].principal = 'domain:example.com'),
    (f) => (f.execution.bindings[0].role = 'roles/owner'),
    (f) => (f.execution.bindings[0].resource = 'organizations/456'),
    (f) => (f.grant.approvedAt = time(-6)),
    (f) => (f.grant.observedAt = time(1)),
    (f) => (f.grant.domainCreationAbsent = false),
    (f) => delete f.grant.expires,
    (f) => (f.grant.expires = time(0)),
    (f) => (f.grant.expires = time(31)),
    (f) => (f.grant.removalPlan = false)
  ]));
test('removal requires post-grant observation, even after expiry', () => {
  const receipt = {
    operator,
    parent,
    role,
    grantStart: time(-7),
    checkedAt: time(31),
    bindingAbsent: true,
    effectiveCreationAbsent: true,
    domainCreationAbsent: true
  };
  const check = (patch) => removalVerified(fixture(), { ...receipt, ...patch }, now + 32 * 60000);
  assert(check({}));
  for (const patch of [
    { effectiveCreationAbsent: false },
    { bindingAbsent: false },
    { checkedAt: time(-10) },
    { checkedAt: time(33) },
    { parent: 'organizations/222' },
    { grantStart: time(-8) },
    { extra: true }
  ])
    assert(!check(patch));
});
test('private CLI refuses unsafe modes and files, output omits identifiers', (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ff-review-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const invoke = (...args) =>
    spawnSync(process.execPath, ['infra/hosting/prerequisites-cli.mjs', ...args], {
      encoding: 'utf8'
    });
  const file = join(dir, 'prerequisites.json');
  writeFileSync(file, JSON.stringify(fixture()), { mode: 0o600 });
  const result = invoke('review', dir);
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).decision, 'hold');
  assert(!result.stdout.includes(operator));
  assert.equal(invoke('status').status, 2);
  for (const args of [
    ['apply'],
    ['review'],
    ['status', dir],
    ['removal', dir],
    ['review', dir, 'extra']
  ])
    assert.equal(invoke(...args).status, 1);
  chmodSync(file, 0o644);
  assert.equal(invoke('review', dir).status, 1);
});
