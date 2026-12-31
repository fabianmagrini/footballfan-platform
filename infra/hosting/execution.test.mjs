import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { digest, execution } from './execution.mjs';
import { target } from './backend.mjs';
const operator = 'user:fixture@footballfan.com.au';
const args = ['personal', 'abcd1234', 'bootstrap'];
const now = Date.UTC(2026, 0, 1);
const review = {
  operator,
  observedOperator: operator,
  parent: 'organizations/123',
  billing: 'ABCDEF-123456-ABCDEF',
  workspace: 'default',
  workspaceEncrypted: true,
  recoveryAccessVerified: true,
  inheritedAccessReviewed: true,
  keysAbsent: true,
  providerLock: digest(readFileSync(new URL('./bootstrap/.terraform.lock.hcl', import.meta.url))),
  reviewed: new Date(now).toISOString(),
  expires: new Date(now + 3600000).toISOString(),
  bindings: [
    {
      principal: operator,
      role: 'roles/resourcemanager.projectCreator',
      resource: 'organizations/123'
    }
  ]
};
test('Personal creation window excludes shared, permanent and unrelated privilege', () => {
  execution(args, review, 'seed', {}, now);
  for (const patch of [
    { operator: 'user:other@footballfan.com.au' },
    { workspace: 'other' },
    { keysAbsent: false },
    { providerLock: '0'.repeat(64) },
    { bindings: [] },
    ...['domain:footballfan.com.au', 'allUsers'].map((principal) => ({
      bindings: [{ ...review.bindings[0], principal }]
    })),
    { bindings: [...review.bindings, { ...review.bindings[0], role: 'roles/owner' }] }
  ])
    assert.throws(() => execution(args, { ...review, ...patch }, 'seed', {}, now));
  for (const t of [now - 1, now + 3600000])
    assert.throws(() => execution(args, review, 'seed', {}, t));
  for (const key of [
    'TF_CLI_ARGS_init',
    'TF_WORKSPACE',
    'GOOGLE_APPLICATION_CREDENTIALS',
    'CLOUDSDK_CORE_PROJECT',
    'GOOGLE_BACKEND_STORAGE_CUSTOM_ENDPOINT'
  ])
    assert.throws(() => execution(args, review, 'seed', { [key]: 'private' }, now));
  for (const bad of [
    ['beta', args[1], args[2]],
    ['personal', 'demo42', 'bootstrap'],
    ['personal', args[1], 'hosting']
  ])
    assert.throws(() => execution(bad, review, 'seed', {}, now));
});
const writers = ['bootstrap', 'hosting'].map((name) => target(['personal', args[1], name]));
const grants = writers.map((b) => ({
  principal: 'serviceAccount:' + b.impersonate_service_account,
  role: 'roles/storage.objectAdmin',
  resource: 'gs://' + b.bucket
}));
const remote = {
  ...review,
  bindings: [
    ...grants,
    {
      principal: operator,
      role: 'roles/iam.serviceAccountTokenCreator',
      resource: grants[0].principal
    }
  ]
};
test('each writer gets one bucket and only the selected writer may be impersonated', () => {
  execution(args, remote, 'migration', {}, now);
  const hosting = ['personal', args[1], 'hosting'];
  assert.throws(() => execution(hosting, remote, 'recovery', {}, now));
  execution(
    hosting,
    { ...remote, bindings: [...grants, { ...remote.bindings[2], resource: grants[1].principal }] },
    'recovery',
    {},
    now
  );
  for (const resource of ['projects/state', grants[1].principal, grants[1].resource])
    assert.throws(() =>
      execution(
        args,
        { ...remote, bindings: [...grants, { ...remote.bindings[2], resource }] },
        'migration',
        {},
        now
      )
    );
  for (const extra of [
    review.bindings[0],
    { ...grants[0], resource: grants[1].resource },
    { ...grants[0], role: 'roles/editor' }
  ])
    assert.throws(() =>
      execution(args, { ...remote, bindings: [...remote.bindings, extra] }, 'migration', {}, now)
    );
});

import { checkSeed, foundation, seedFiles, sourceHash } from './execution.mjs';
const inputs = {
  profile: 'personal',
  suffix: args[1],
  parent: review.parent,
  billing_account: review.billing,
  personal_alert_email: 'fixture@example.org'
};
const json = (value) => Buffer.from(JSON.stringify(value));
const plan = {
  format_version: '1.2',
  complete: true,
  errored: false,
  applyable: true,
  variables: Object.fromEntries(
    Object.entries({ ...inputs, github_probe_enabled: false }).map(([k, value]) => [k, { value }])
  ),
  resource_changes: foundation().map((address) => ({
    address,
    mode: 'managed',
    change: {
      actions: ['create'],
      after: {
        project_id:
          (address.endsWith('["hosting"]') ? 'ff-staging-' : 'ff-state-') + 'personal-' + args[1],
        org_id: '123',
        billing_account: review.billing,
        deletion_policy: 'PREVENT',
        auto_create_network: false
      }
    }
  }))
};
for (const entry of plan.resource_changes) {
  const { address, change } = entry;
  const name = address.endsWith('["hosting"]') ? 'hosting' : 'bootstrap';
  const writer = target(['personal', args[1], name]);
  const project = 'ff-state-personal-' + args[1];
  if (address.startsWith('google_storage_bucket.state['))
    change.after = {
      name: writer.bucket,
      project,
      location: 'AUSTRALIA-SOUTHEAST1',
      public_access_prevention: 'enforced',
      uniform_bucket_level_access: true,
      force_destroy: false,
      deletion_policy: 'PREVENT',
      versioning: [{ enabled: true }],
      soft_delete_policy: [{ retention_duration_seconds: 604800 }]
    };
  if (address.startsWith('google_service_account.writer['))
    change.after = { project, account_id: 'tf-' + name + '-state' };
  if (address.startsWith('google_storage_bucket_iam_member.writer['))
    change.after = { bucket: writer.bucket, role: 'roles/storage.objectAdmin' };
  if (address.startsWith('google_kms_crypto_key_iam_member.storage['))
    change.after = { role: 'roles/cloudkms.cryptoKeyEncrypterDecrypter' };
}
const seed = {
  ...Object.fromEntries(
    seedFiles.map((name) => [name, readFileSync(new URL('./bootstrap/' + name, import.meta.url))])
  ),
  'inputs.tfvars.json': json(inputs),
  'seed.tfplan': Buffer.from('protected binary'),
  'seed.tfplan.json': json(plan)
};
const receipt = {
  execution: review,
  source: sourceHash(seed),
  inputs: digest(seed['inputs.tfvars.json']),
  binary: digest(seed['seed.tfplan']),
  plan: digest(seed['seed.tfplan.json']),
  prior: 'never-started',
  budgetOwnerConfirmed: true
};
test('seed plan requires exact reviewed bytes, both projects and only the 34 foundation resources', () => {
  assert.equal(foundation().length, 34);
  checkSeed(args, receipt, seed, {}, now);
  for (const name of Object.keys(seed))
    assert.throws(() =>
      checkSeed(args, receipt, { ...seed, [name]: Buffer.from('changed') }, {}, now)
    );
  for (const prior of ['partial', 'unknown', 'complete'])
    assert.throws(() => checkSeed(args, { ...receipt, prior }, seed, {}, now));
  for (const alter of [
    (p) => p.resource_changes.pop(),
    (p) => p.resource_changes.push(p.resource_changes[0]),
    (p) => (p.resource_changes[0].address = 'google_service_account_key.unsafe'),
    (p) => (p.resource_changes[0].change.actions = ['delete', 'create']),
    (p) => (p.complete = false),
    (p) => (p.resource_changes[0].change.importing = { id: 'existing' }),
    (p) => (p.resource_changes[0].previous_address = 'google_project.legacy'),
    (p) => (p.action_invocations = [{}]),
    (p) =>
      (p.resource_changes.find((c) =>
        c.address.startsWith('google_storage_bucket.state')
      ).change.after.force_destroy = true),
    (p) =>
      (p.resource_changes.find((c) =>
        c.address.startsWith('google_storage_bucket_iam_member.writer')
      ).change.after.member = 'allUsers'),
    (p) =>
      (p.resource_changes.find((c) =>
        c.address.startsWith('google_kms_crypto_key_iam_member')
      ).change.after.role = 'roles/owner'),
    (p) => (p.resource_drift = [{}]),
    (p) => (p.variables.github_probe_enabled.value = true),
    (p) => (p.variables.parent.value = 'standalone'),
    (p) =>
      (p.resource_changes.find((c) =>
        c.address.startsWith('google_project.isolated')
      ).change.after.project_id = 'existing')
  ]) {
    const candidate = structuredClone(plan);
    alter(candidate);
    const bytes = json(candidate);
    assert.throws(() =>
      checkSeed(
        args,
        { ...receipt, plan: digest(bytes) },
        { ...seed, 'seed.tfplan.json': bytes },
        {},
        now
      )
    );
  }
});

import { migration, confirm } from './handoff.mjs';
const state = {
  version: 4,
  lineage: 'ae5ce1d2-8cdd-0f62-1615-111122223333',
  serial: 7,
  outputs: { backends: { value: { bootstrap: writers[0], hosting: writers[1] } } },
  resources: foundation().map((address) => {
    const [type, rest] = address.split('.');
    const [name, key] = rest.split('[');
    const index_key = key === undefined ? undefined : JSON.parse(key.slice(0, -1));
    const attributes = {};
    if (type === 'google_project')
      attributes.project_id =
        (index_key === 'hosting' ? 'ff-staging-' : 'ff-state-') + 'personal-' + args[1];
    if (type === 'google_storage_bucket')
      attributes.name = target(['personal', args[1], index_key]).bucket;
    return { type, name, mode: 'managed', instances: [{ index_key, attributes }] };
  })
};
const copy = (bytes) => [
  JSON.parse(bytes).lineage,
  String(JSON.parse(bytes).serial),
  digest(bytes)
];
const source = json(state);
const controls = {
  execution: remote,
  writersFrozen: true,
  lockAbsent: true,
  auditPreserved: true,
  recoveryCopyVerified: true,
  crossRootDenied: true,
  keyInventoryVerified: true,
  bucketControlsVerified: true
};
const move = {
  ...controls,
  source: copy(source),
  destination: 'empty-no-history',
  hosting: 'empty-no-history',
  seed: 'complete'
};
const meta = json({ backend: { type: 'gcs', config: writers[0] } });
const clean = {
  ...plan,
  applyable: false,
  resource_changes: foundation().map((address) => ({
    address,
    mode: 'managed',
    change: { actions: ['no-op'], after: {} }
  }))
};
const migrated = json({ ...state, serial: 8 });
const object = (bytes, generation) => ({
  copy: copy(bytes),
  bucket: writers[0].bucket,
  object: writers[0].prefix + '/default.tfstate',
  generation,
  keyEnabled: true,
  keyVersion:
    'projects/ff-state-personal-abcd1234/locations/australia-southeast1/keyRings/terraform-state/cryptoKeys/tf-bootstrap/cryptoKeyVersions/1'
});
const done = {
  remote: object(migrated, '123'),
  lockContentionDenied: true,
  plan: digest(json(clean)),
  metadata: digest(meta)
};
const files = {
  'source.tfstate': source,
  'remote.tfstate': migrated,
  'metadata.json': meta,
  'check.tfplan.json': json(clean)
};
test('migration requires a complete seed, empty destinations, checked IAM and no competing lock', () => {
  const prior = migration(args, move, files, {}, now);
  confirm(args, prior, done, files);
  for (const patch of [
    { seed: 'partial' },
    { destination: 'occupied' },
    { hosting: 'deleted' },
    { lockAbsent: false },
    { crossRootDenied: false },
    { writersFrozen: false }
  ]) {
    assert.throws(() => migration(args, { ...move, ...patch }, files, {}, now));
  }
  const partial = json({ ...state, resources: state.resources.slice(1) });
  assert.throws(() =>
    migration(
      args,
      { ...move, source: copy(partial) },
      { ...files, 'source.tfstate': partial },
      {},
      now
    )
  );
  for (const patch of [
    { bucket: writers[1].bucket },
    { object: 'wrong/default.tfstate' },
    { keyEnabled: false },
    { keyVersion: done.remote.keyVersion.replace('tf-bootstrap', 'tf-hosting') }
  ]) {
    assert.throws(() =>
      confirm(args, prior, { ...done, remote: { ...done.remote, ...patch } }, files)
    );
  }
  for (const patch of [
    { serial: 10 },
    { serial: 6 },
    { outputs: { ...state.outputs, extra: { value: 'changed' } } }
  ]) {
    const bytes = json({ ...state, ...patch });
    assert.throws(() =>
      confirm(
        args,
        prior,
        { ...done, remote: object(bytes, '123') },
        { ...files, 'remote.tfstate': bytes }
      )
    );
  }
  for (const patch of [
    { resource_changes: [] },
    { applyable: true },
    { output_changes: { x: { actions: ['update'] } } },
    { resource_changes: plan.resource_changes }
  ]) {
    const bytes = json({ ...clean, ...patch });
    assert.throws(() =>
      confirm(
        args,
        prior,
        { ...done, plan: digest(bytes) },
        { ...files, 'check.tfplan.json': bytes }
      )
    );
  }
});

import { recovery } from './handoff.mjs';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  unlinkSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const restore = {
  ...controls,
  source: object(source, '9007199254740992'),
  current: object(migrated, '9007199254740993'),
  ifGenerationMatch: '9007199254740993',
  displacedCopy: digest(migrated),
  isolatedRehearsal: true,
  inventoryReconciled: true,
  generationHistoryVerified: true,
  approvedRestore: true
};
const restored = {
  ...done,
  matchedGeneration: restore.current.generation,
  remote: object(source, '9007199254740994')
};
const rollback = {
  ...files,
  'current.tfstate': migrated,
  'displaced.tfstate': migrated,
  'remote.tfstate': source
};
test('restore binds the displaced bytes, explicit authorization, exact generation and lineage', () => {
  const prior = recovery(args, restore, rollback, {}, now);
  confirm(args, prior, restored, rollback, restore.current.generation);
  assert.throws(() =>
    confirm(
      args,
      prior,
      { ...restored, matchedGeneration: restore.source.generation },
      rollback,
      restore.current.generation
    )
  );
  for (const patch of [
    { ifGenerationMatch: restore.source.generation },
    { displacedCopy: digest(source) },
    { isolatedRehearsal: false },
    { approvedRestore: false },
    { inventoryReconciled: false },
    { keyInventoryVerified: false },
    { current: restore.source }
  ]) {
    assert.throws(() => recovery(args, { ...restore, ...patch }, rollback, {}, now));
  }
  for (const name of ['current.tfstate', 'displaced.tfstate', 'source.tfstate'])
    assert.throws(() =>
      recovery(args, restore, { ...rollback, [name]: Buffer.from('private') }, {}, now)
    );
  for (const change of [
    { serial: 7 },
    { serial: 5 },
    { lineage: 'be5ce1d2-8cdd-0f62-1615-111122223333' }
  ]) {
    const other = json({ ...state, ...change });
    assert.throws(() =>
      recovery(
        args,
        {
          ...restore,
          current: object(other, restore.current.generation),
          displacedCopy: digest(other)
        },
        { ...rollback, 'current.tfstate': other, 'displaced.tfstate': other },
        {},
        now
      )
    );
  }
  assert.throws(() =>
    confirm(
      args,
      prior,
      { ...restored, remote: object(source, restore.current.generation) },
      rollback,
      restore.current.generation
    )
  );
});
test('hosting recovery stays on its own backend and refuses bootstrap credentials', () => {
  const hosting = ['personal', args[1], 'hosting'];
  const execution = {
    ...remote,
    bindings: [...grants, { ...remote.bindings[2], resource: grants[1].principal }]
  };
  const sql = {
    ...state,
    outputs: {},
    resources: [
      {
        type: 'google_sql_database_instance',
        name: 'staging',
        mode: 'managed',
        instances: [{ attributes: { project: 'ff-staging-personal-abcd1234' } }]
      }
    ]
  };
  const bytes = json(sql),
    current = json({ ...sql, serial: 9 });
  const hosted = (bytes, generation) => ({
    ...object(bytes, generation),
    bucket: writers[1].bucket,
    object: writers[1].prefix + '/default.tfstate',
    keyVersion: restore.source.keyVersion.replace('tf-bootstrap', 'tf-hosting')
  });
  const evidence = {
    ...restore,
    execution,
    source: hosted(bytes, '1'),
    current: hosted(current, '2'),
    ifGenerationMatch: '2',
    displacedCopy: digest(current)
  };
  const candidate = {
    'source.tfstate': bytes,
    'current.tfstate': current,
    'displaced.tfstate': current
  };
  recovery(hosting, evidence, candidate, {}, now);
  assert.throws(() => recovery(hosting, { ...evidence, execution: remote }, candidate, {}, now));
  assert.throws(() => recovery(args, evidence, candidate, {}, now));
});

test('CLI checks each phase from owner-only bundles and redacts failures', () => {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'ff-review-')));
  const run = (phase, review, artifacts, result) => {
    const time = Date.now();
    const evidence = {
      phase,
      review: {
        ...review,
        execution: {
          ...review.execution,
          reviewed: new Date(time - 1000).toISOString(),
          expires: new Date(time + 60000).toISOString()
        }
      },
      result
    };
    for (const [name, bytes] of Object.entries(artifacts))
      writeFileSync(join(directory, name), bytes, { mode: 0o600 });
    const call = () =>
      spawnSync(
        process.execPath,
        ['infra/hosting/state-cli.mjs', 'inspect', ...args, phase, directory],
        { env: {}, input: json(evidence), encoding: 'utf8' }
      );
    try {
      assert.equal(call().status, 0, phase);
      const name = join(directory, Object.keys(artifacts)[0]);
      chmodSync(name, 0o644);
      assert.equal(call().status, 1);
      unlinkSync(name);
      symlinkSync(join(directory, 'private-fixture'), name);
      assert.equal(call().status, 1);
      unlinkSync(name);
      writeFileSync(name, 'private-fixture', { mode: 0o600 });
      const rejected = call();
      assert.equal(rejected.status, 1);
      assert.doesNotMatch(
        rejected.stderr + rejected.stdout,
        /private-fixture|abcd1234|fixture@example/
      );
    } finally {
      for (const name of Object.keys(artifacts)) rmSync(join(directory, name), { force: true });
    }
  };
  try {
    run('seed', receipt, seed);
    run('migration', move, { 'source.tfstate': source });
    run('migrated', move, files, done);
    run('recovery', restore, {
      'source.tfstate': source,
      'current.tfstate': migrated,
      'displaced.tfstate': migrated
    });
    run('recovered', restore, rollback, restored);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('KMS principal comes exclusively from the state project Storage agent lookup', () => {
  const keys = readFileSync(new URL('./bootstrap/keys.tf', import.meta.url), 'utf8');
  assert.match(
    keys,
    /data "google_storage_project_service_account" "agent" \{\s+project\s+= google_project\.isolated\["state"\]\.project_id/
  );
  assert.match(
    keys,
    /member\s+= "serviceAccount:\$\{data\.google_storage_project_service_account\.agent\.email_address\}"/
  );
});

import { requestReview, compareDecision } from './foundation.mjs';
test('foundation owner decision is separate, scoped, time limited and cannot execute', () => {
  const input = {
    seed: receipt,
    owner: operator,
    billingAuthorityVerified: true,
    regionalDefaultsVerified: true,
    loggingDefault: {
      parent: review.parent,
      storageLocation: 'australia-southeast1',
      observedAt: review.reviewed
    },
    temporaryAccessVerified: true,
    existingProjectExcluded: true
  };
  const commit = 'a'.repeat(40);
  const request = (data = input, revision = commit) =>
    requestReview(args[1], revision, data, seed, {}, now);
  const report = request();
  assert.equal(report.ownerDecision, 'pending');
  assert.doesNotMatch(JSON.stringify(report), /fixture@|ABCDEF|abcd1234/);
  const decision = {
    request: report.request,
    scope: report.scope,
    owner: operator,
    decided: new Date(now).toISOString(),
    decision: 'approve'
  };
  const approved = compareDecision(report, decision, now);
  assert.equal(approved.ownerDecision, 'approval-record-matches');
  assert.equal(approved.provision, false);
  assert.equal(approved.decision, 'hold');
  assert.equal(
    compareDecision(report, { ...decision, decision: 'decline' }, now).ownerDecision,
    'declined'
  );
  for (const patch of [
    { scope: 'hosting' },
    { owner: 'user:other@footballfan.com.au' },
    { request: '0'.repeat(64) },
    { provision: true },
    { decided: new Date(now + 1).toISOString() },
    { decided: new Date(now - 1).toISOString() }
  ])
    assert.throws(() => compareDecision(report, { ...decision, ...patch }, now));
  assert.throws(() => compareDecision(report, decision, now + 3600000));
  assert.throws(() => compareDecision(request(input, 'b'.repeat(40)), decision, now));
  assert.throws(() => request(input, null));
  assert.throws(() => request({ ...input, loggingDefault: undefined }));
  for (const patch of [
    { parent: 'organizations/987' },
    { storageLocation: 'global' },
    { storageLocation: 'australia-southeast2' },
    { storageLocation: undefined },
    { observedAt: new Date(now - 1).toISOString() },
    { observedAt: new Date(now + 1).toISOString() }
  ]) {
    assert.throws(() =>
      request({ ...input, loggingDefault: { ...input.loggingDefault, ...patch } })
    );
  }
  const later = requestReview(
    args[1],
    commit,
    {
      ...input,
      loggingDefault: { ...input.loggingDefault, observedAt: new Date(now + 1000).toISOString() }
    },
    seed,
    {},
    now + 1000
  );
  assert.notEqual(later.request, report.request);
  assert.throws(() => compareDecision(later, { ...decision, request: later.request }, now + 1000));
  for (const key of [
    'billingAuthorityVerified',
    'regionalDefaultsVerified',
    'temporaryAccessVerified',
    'existingProjectExcluded'
  ])
    assert.throws(() => request({ ...input, [key]: false }));
  assert.throws(() => request({ ...input, decision }));
  assert.throws(() => request({ ...input, seed: { ...receipt, binary: '0'.repeat(64) } }));
});
