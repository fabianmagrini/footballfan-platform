import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { executionReview, stateTarget } from '../../packages/contracts/dist/bootstrap.js';
import { target } from './backend.mjs';

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function requireMatch(ok) {
  if (!ok) throw Error('Hold execution for private review');
}
export function personal(args) {
  const [profile, suffix, root] = stateTarget.parse(args);
  requireMatch(profile === 'personal' && /^[0-9a-f]{8}$/.test(suffix));
  return {
    suffix,
    root,
    state: 'ff-state-personal-' + suffix,
    app: 'ff-staging-personal-' + suffix
  };
}

// Normalized effective grants for the reviewed capabilities, including inherited access.
export function execution(args, input, phase, env = process.env, now = Date.now()) {
  const { root } = personal(args);
  const r = executionReview.parse(input);
  const start = Date.parse(r.reviewed),
    end = Date.parse(r.expires);
  requireMatch(
    start <= now && now < end && end - start <= 3600000 && r.operator === r.observedOperator
  );
  requireMatch(
    !Object.keys(env).some((key) =>
      /^(TF_|TERRAFORM_|GOOGLE_|GCLOUD_|CLOUDSDK_|GCS_|STORAGE_EMULATOR_HOST$)/i.test(key)
    )
  );
  const dir = root === 'bootstrap' ? 'bootstrap' : 'gcp';
  const lock = readFileSync(new URL('./' + dir + '/.terraform.lock.hcl', import.meta.url));
  requireMatch(digest(lock) === r.providerLock);
  const expected = [];
  const grant = (principal, role, resource) => expected.push({ principal, role, resource });
  if (phase === 'seed') {
    requireMatch(root === 'bootstrap');
    grant(r.operator, 'roles/resourcemanager.projectCreator', r.parent);
  } else {
    requireMatch(['migration', 'recovery'].includes(phase));
    if (phase === 'migration') requireMatch(root === 'bootstrap');
    const backend = target(args);
    const writer = 'serviceAccount:' + backend.impersonate_service_account;
    grant(r.operator, 'roles/iam.serviceAccountTokenCreator', writer);
    for (const name of ['bootstrap', 'hosting']) {
      const b = target(['personal', args[1], name]);
      grant(
        'serviceAccount:' + b.impersonate_service_account,
        'roles/storage.objectAdmin',
        'gs://' + b.bucket
      );
    }
  }
  const order = (a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b));
  requireMatch(isDeepStrictEqual(r.bindings.sort(order), expected.sort(order)));
  return r;
}

import { reviewedSeed, seedInputs, reviewedPlan } from '../../packages/contracts/dist/bootstrap.js';
import { verifyPlan } from './backend.mjs';

export const seedFiles = [
  '.terraform.lock.hcl',
  'budget.tf',
  'federation.tf',
  'github-claims.json',
  'keys.tf',
  'main.tf',
  'personal-budget.json',
  'state.tf',
  'versions.tf'
];
export function sourceHash(files) {
  return digest(seedFiles.map((name) => digest(files[name]) + '  ' + name + '\n').join(''));
}
export function foundation() {
  const addresses = [
    'google_kms_key_ring.state',
    'google_billing_budget.personal[0]',
    'google_monitoring_notification_channel.personal[0]'
  ];
  for (const name of ['hosting', 'state']) {
    for (const resource of ['google_project.isolated', 'google_project_iam_audit_config.project'])
      addresses.push(resource + '["' + name + '"]');
    const services =
      name === 'state'
        ? 'storage cloudkms iam iamcredentials cloudresourcemanager'
        : 'artifactregistry billingbudgets cloudresourcemanager cloudscheduler compute iam logging monitoring run secretmanager servicenetworking sqladmin';
    for (const service of services.split(' '))
      addresses.push('google_project_service.required["' + name + '/' + service + '"]');
  }
  for (const root of ['bootstrap', 'hosting']) {
    for (const resource of [
      'google_kms_crypto_key.state',
      'google_kms_crypto_key_iam_member.storage',
      'google_storage_bucket.state',
      'google_service_account.writer',
      'google_storage_bucket_iam_member.writer'
    ])
      addresses.push(resource + '["' + root + '"]');
  }
  return addresses.sort();
}

export function checkSeed(args, input, files, env, now) {
  const r = reviewedSeed.parse(input);
  const { suffix, app, state } = personal(args);
  const review = execution(args, r.execution, 'seed', env, now);
  requireMatch(sourceHash(files) === r.source);
  for (const name of seedFiles)
    requireMatch(readFileSync(new URL('./bootstrap/' + name, import.meta.url)).equals(files[name]));
  for (const [name, hash] of [
    ['inputs.tfvars.json', r.inputs],
    ['seed.tfplan', r.binary],
    ['seed.tfplan.json', r.plan]
  ]) {
    requireMatch(files[name].length > 0 && digest(files[name]) === hash);
  }
  const variables = seedInputs.parse(JSON.parse(files['inputs.tfvars.json']));
  requireMatch(
    variables.suffix === suffix &&
      variables.parent === review.parent &&
      variables.billing_account === review.billing
  );
  const plan = reviewedPlan.parse(JSON.parse(files['seed.tfplan.json']));
  verifyPlan(args, plan);
  requireMatch(plan.applyable);
  const expected = { ...variables, github_environment_node_id: null, github_probe_enabled: false };
  const actual = Object.fromEntries(Object.entries(plan.variables).map(([k, v]) => [k, v.value]));
  // An unset nullable variable may be absent from the JSON plan.
  requireMatch(isDeepStrictEqual({ github_environment_node_id: null, ...actual }, expected));
  const resources = [];
  for (const item of plan.resource_changes) {
    const { address, change } = item;
    if (item.mode === 'data') {
      requireMatch(
        address === 'data.google_storage_project_service_account.agent' &&
          isDeepStrictEqual(change.actions, ['read'])
      );
      continue;
    }
    requireMatch(isDeepStrictEqual(change.actions, ['create']));
    resources.push(address);
    const after = change.after;
    if (address.startsWith('google_storage_bucket.state[')) {
      const name = address.endsWith('["hosting"]') ? 'hosting' : 'bootstrap';
      requireMatch(
        after?.name === state + '-' + name &&
          after.project === state &&
          after.location === 'AUSTRALIA-SOUTHEAST1' &&
          after.public_access_prevention === 'enforced' &&
          after.uniform_bucket_level_access === true &&
          after.force_destroy === false &&
          after.deletion_policy === 'PREVENT' &&
          after.versioning?.[0]?.enabled === true &&
          after.soft_delete_policy?.[0]?.retention_duration_seconds === 604800
      );
    }
    if (address.startsWith('google_service_account.writer[')) {
      const name = address.endsWith('["hosting"]') ? 'hosting' : 'bootstrap';
      requireMatch(after?.project === state && after.account_id === 'tf-' + name + '-state');
    }
    if (address.startsWith('google_storage_bucket_iam_member.writer[')) {
      const name = address.endsWith('["hosting"]') ? 'hosting' : 'bootstrap';
      const writer = target(['personal', suffix, name]);
      requireMatch(
        after?.bucket === writer.bucket &&
          after.role === 'roles/storage.objectAdmin' &&
          (after.member === undefined ||
            after.member === 'serviceAccount:' + writer.impersonate_service_account)
      );
    }
    if (address.startsWith('google_kms_crypto_key_iam_member.storage[')) {
      requireMatch(
        after?.role === 'roles/cloudkms.cryptoKeyEncrypterDecrypter' &&
          (after.member === undefined ||
            /^serviceAccount:service-[1-9]\d*@gs-project-accounts\.iam\.gserviceaccount\.com$/.test(
              after.member
            ))
      );
    }
    if (address.startsWith('google_project.isolated[')) {
      const project = address.endsWith('["hosting"]') ? app : state;
      requireMatch(
        change.after?.project_id === project &&
          change.after.org_id === review.parent.split('/')[1] &&
          change.after.billing_account === review.billing &&
          change.after.auto_create_network === false &&
          change.after.deletion_policy === 'PREVENT'
      );
    }
  }
  requireMatch(isDeepStrictEqual(resources.sort(), foundation()));
}
