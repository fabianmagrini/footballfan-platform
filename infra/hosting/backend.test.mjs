import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { render, verify, target, verifyPlan, verifyCopy } from './backend.mjs';

const args = ['personal', 'demo42', 'hosting'];
const metadata = (config) => ({ backend: { type: 'gcs', config } });
test('offline backend configuration isolates roots and capacity profiles', () => {
  const buckets = new Set();
  for (const profile of ['personal', 'beta', 'production'])
    for (const root of ['bootstrap', 'hosting']) {
      const values = target([profile, 'demo42', root]);
      buckets.add(values.bucket);
      verify([profile, 'demo42', root], metadata({ ...values, credentials: null }));
    }
  assert.equal(buckets.size, 6);
  assert.equal(
    render(args),
    'bucket = "ff-state-personal-demo42-hosting"\nprefix = "footballfan/staging/personal/hosting"\nimpersonate_service_account = "tf-hosting-state@ff-state-personal-demo42.iam.gserviceaccount.com"\n'
  );
  for (const dir of ['bootstrap', 'gcp'])
    assert.match(
      readFileSync(new URL('./' + dir + '/backend.tf', import.meta.url), 'utf8'),
      /^terraform\s*\{\s*backend "gcs" \{\}\s*\}\s*$/
    );
});
test('reject target overrides and malformed or credential-bearing metadata', () => {
  for (const input of [
    ['local', ...args.slice(1)],
    ['beta', '../bad', 'hosting'],
    [...args, 'extra'],
    ['personal', 'demo42', 'edge']
  ])
    assert.throws(() => render(input));
  const correct = target(args);
  for (const bad of [
    {},
    { backend: { type: 'local', config: correct } },
    ...[
      'bucket',
      'prefix',
      'impersonate_service_account',
      'credentials',
      'storage_custom_endpoint',
      'access_token'
    ].map((k) => metadata({ ...correct, [k]: 'private-value' }))
  ])
    assert.throws(() => verify(args, bad));
  const result = spawnSync(process.execPath, ['infra/hosting/state-cli.mjs', 'verify', ...args], {
    input: 'private-value',
    encoding: 'utf8'
  });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /private-value/);
});

test('saved plan inputs must match the selected backend target', () => {
  const hosting = {
    variables: { profile: { value: 'personal' }, project: { value: 'ff-staging-personal-demo42' } }
  };
  const bootstrap = { variables: { profile: { value: 'personal' }, suffix: { value: 'demo42' } } };
  verifyPlan(args, hosting);
  verifyPlan(['personal', 'demo42', 'bootstrap'], bootstrap);
  for (const mismatch of [
    bootstrap,
    {},
    { variables: { ...hosting.variables, profile: { value: 'beta' } } }
  ])
    assert.throws(() => verifyPlan(args, mismatch));
  assert.throws(() => verifyPlan(['personal', 'other1', 'hosting'], hosting));
});
test('synthetic recovery checks both roots and rejects corruption, substitution and stale copies', () => {
  const lineage = 'ae5ce1d2-8cdd-0f62-1615-111122223333';
  const resource = (type, name, ...attributes) => ({
    mode: 'managed',
    type,
    name,
    instances: attributes.map((attributes) => ({ attributes }))
  });
  const application = 'ff-staging-personal-demo42';
  const state = 'ff-state-personal-demo42';
  const fixtures = {
    hosting: [resource('google_sql_database_instance', 'staging', { project: application })],
    bootstrap: [
      resource('google_project', 'isolated', { project_id: application }, { project_id: state }),
      resource(
        'google_storage_bucket',
        'state',
        { name: state + '-bootstrap' },
        { name: state + '-hosting' }
      )
    ]
  };
  for (const [root, resources] of Object.entries(fixtures)) {
    const bytes = Buffer.from(JSON.stringify({ version: 4, lineage, serial: 7, resources }));
    const digest = createHash('sha256').update(bytes).digest('hex');
    const receipt = [lineage, '7', digest];
    const selected = ['personal', 'demo42', root];
    verifyCopy(selected, receipt, Buffer.from(bytes));
    assert.throws(() => verifyCopy(selected, receipt, Buffer.concat([bytes, Buffer.from(' ')])));
    assert.throws(() => verifyCopy(selected, [lineage, '8', digest], bytes));
    assert.throws(() =>
      verifyCopy(selected, [lineage.replace('ae5c', 'eeee'), '7', digest], bytes)
    );
    assert.throws(() => verifyCopy(['beta', 'demo42', root], receipt, bytes));
    assert.throws(() =>
      verifyCopy(
        ['personal', 'demo42', root === 'hosting' ? 'bootstrap' : 'hosting'],
        receipt,
        bytes
      )
    );
  }
});

test('bootstrap uses locked dependencies and offline checks only', () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
  assert.match(read('./check.sh'), /for root in [^;]*bootstrap/);
  assert.match(read('./check.sh'), /terraform init -input=false -backend=false -lockfile=readonly/);
  const suite = read('./bootstrap/bootstrap.tftest.hcl');
  assert.match(suite, /^mock_provider "google" \{\}/);
  assert.equal(suite.match(/^run "/gm).length, suite.match(/command\s*=\s*plan/g).length);
  for (const path of [
    './bootstrap/main.tf',
    './bootstrap/state.tf',
    './bootstrap/keys.tf',
    './gcp/main.tf'
  ])
    assert.match(read(path), /prevent_destroy\s*=\s*true/);
  for (const path of ['./bootstrap/main.tf', './gcp/main.tf'])
    assert.match(read(path), /terraform.workspace == "default"/);
  for (const path of ['./backend.mjs', './state-cli.mjs'])
    assert.doesNotMatch(read(path), /child_process|writeFile|node:(net|http|tls)|fetch\s*\(/);
});
