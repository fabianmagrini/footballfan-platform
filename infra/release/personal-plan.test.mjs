import test from 'node:test';
import assert from 'node:assert/strict';
import { candidate, roles } from '../candidate.mjs';
import { digest } from '../hosting/execution.mjs';
import { target } from '../hosting/backend.mjs';
import { registryCopies } from '../hosting/mirror.mjs';
import { qualify } from './preflight.mjs';

const suffix = 'abcd1234',
  profile = 'personal',
  project = 'ff-staging-personal-' + suffix;
const now = Date.UTC(2026, 11, 29),
  at = new Date(now).toISOString();
const images = Object.fromEntries(
  roles.map((role) => [
    role,
    'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@sha256:' + digest(role)
  ])
);
const lock = candidate('b'.repeat(40), 'linux/amd64', images);
const record = {
  ...lock,
  scans: Object.fromEntries(
    roles.map((role) => [
      role,
      {
        role,
        at,
        digest: lock.digest,
        ref: images[role],
        config: 'sha256:' + digest('fixture'),
        database: at,
        scanner: '0.76.2',
        findings: 0
      }
    ])
  )
};
const blue = registryCopies(project, images);
const variables = {
  profile,
  project,
  active_slot: 'blue',
  images: { blue },
  personal_maintenance: true,
  spend_hold: false,
  db_secret_version: '1',
  personal_budget_delivery: {
    project,
    role_email_received: true,
    channel_email_received: true,
    rules_restored: true
  },
  identity: {
    client_id: 'fixture.apps.googleusercontent.com',
    identity_version: '2',
    secret_version: '3',
    google_version: '4',
    session_version: '1',
    community_version: '1',
    editor_version: '1'
  },
  private_sql: {
    ca_pem: '-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----',
    connection_limit: 54
  },
  rotation: { oldest_issued_at: at, job_versions: {} }
};
const resource = (address, after = {}) => ({
  address,
  mode: 'managed',
  change: { actions: ['create'], after }
});
const secretEnv = Object.entries({
  DATABASE_URL: ['runtime-db', '1'],
  IDENTITY_DATABASE_URL: ['identity-db', '2'],
  FF_IDENTITY_SECRET: ['identity-secret', '3'],
  FF_GOOGLE_CLIENT_SECRET: ['google-secret', '4'],
  SESSION_DATABASE_URL: ['session-db', '1'],
  COMMUNITY_DATABASE_URL: ['community-db', '1'],
  EDITOR_DATABASE_URL: ['editor-db', '1']
}).map(([name, [secret, version]]) => ({
  name,
  value_source: [{ secret_key_ref: [{ secret: 'ff-' + secret, version }] }]
}));
const network = 'projects/' + project + '/global/networks/ff-staging';
const subnetwork = 'projects/' + project + '/regions/australia-southeast1/subnetworks/ff-staging';
const service = {
  ingress: 'INGRESS_TRAFFIC_INTERNAL_ONLY',
  deletion_protection: true,
  template: [
    {
      service_account: 'ff-app@' + project + '.iam.gserviceaccount.com',
      vpc_access: [{ egress: 'ALL_TRAFFIC', network_interfaces: [{ network, subnetwork }] }],
      scaling: [{ min_instance_count: 0, max_instance_count: 2 }],
      max_instance_request_concurrency: 20,
      containers: ['web', 'api'].map((name) => ({
        name,
        image: blue[name],
        env: [
          { name: 'FF_MAINTENANCE', value: 'true' },
          { name: 'FF_PROFILE', value: 'personal' },
          { name: 'FF_SPEND_HOLD', value: 'false' },
          ...(name === 'web'
            ? [
                { name: 'FF_LOCAL_API', value: 'true' },
                { name: 'API_ORIGIN', value: 'http://127.0.0.1:3001' }
              ]
            : [
                { name: 'FF_SQL_CA', value: variables.private_sql.ca_pem },
                { name: 'FF_SQL_IP' },
                { name: 'FF_SQL_NAME' },
                { name: 'WEB_ORIGIN', value: 'https://personal.footballfan.com.au' },
                { name: 'FF_GOOGLE_CLIENT_ID', value: variables.identity.client_id },
                ...secretEnv
              ])
        ]
      }))
    }
  ]
};
const sql = {
  database_version: 'POSTGRES_17',
  region: 'australia-southeast1',
  deletion_protection: true,
  settings: [
    {
      deletion_protection_enabled: true,
      tier: 'db-f1-micro',
      ip_configuration: [
        {
          ipv4_enabled: false,
          private_network: network,
          server_ca_mode: 'GOOGLE_MANAGED_CAS_CA',
          ssl_mode: 'ENCRYPTED_ONLY'
        }
      ],
      backup_configuration: [
        {
          location: 'australia-southeast1',
          enabled: true,
          point_in_time_recovery_enabled: true,
          transaction_log_retention_days: 7,
          backup_retention_settings: [{ retained_backups: 14 }]
        }
      ],
      database_flags: [{ name: 'max_connections', value: '54' }]
    }
  ]
};
const fixture = {
  format_version: '1.2',
  complete: true,
  errored: false,
  applyable: true,
  variables: Object.fromEntries(Object.entries(variables).map(([k, value]) => [k, { value }])),
  resource_changes: [
    resource('google_cloud_run_v2_service.slot["blue"]', service),
    resource('google_sql_database_instance.staging', sql),
    resource('google_compute_network.private[0]', {
      name: 'ff-staging',
      auto_create_subnetworks: false
    }),
    resource('google_compute_subnetwork.application[0]', {
      name: 'ff-staging',
      region: 'australia-southeast1',
      private_ip_google_access: true
    }),
    resource('google_compute_global_address.sql[0]'),
    resource('google_service_networking_connection.sql[0]'),
    resource('google_logging_project_bucket_config.application[0]', {
      project,
      bucket_id: '_Default',
      location: 'australia-southeast1',
      retention_days: 14
    }),
    resource('google_service_account.runtime["app"]', { account_id: 'ff-app', project }),
    ...[
      'runtime-db',
      'identity-db',
      'identity-secret',
      'google-secret',
      'session-db',
      'community-db',
      'editor-db'
    ].map((name) =>
      resource('google_secret_manager_secret_iam_member.reader["ff-' + name + '"]', {
        secret_id: 'ff-' + name,
        role: 'roles/secretmanager.secretAccessor'
      })
    )
  ]
};
const metadata = target([profile, suffix, 'hosting']);
const json = (x) => Buffer.from(JSON.stringify(x));
function check({
  plan = fixture,
  backend = metadata,
  patch = {},
  tamper = {},
  candidate = record
} = {}) {
  const files = {
    'hosting.tfplan': Buffer.from('private-binary'),
    'hosting.tfplan.json': json(plan),
    'metadata.json': json({ backend: { type: 'gcs', config: backend } })
  };
  const reviews = {
    profile,
    project,
    commit: lock.commit,
    digest: lock.digest,
    reviews: {
      'PRE-08': {
        approved: true,
        at,
        owner: 'private-owner',
        evidence: 'https://example.org/private'
      }
    },
    personalPlan: {
      binary: digest(files['hosting.tfplan']),
      rendering: digest(files['hosting.tfplan.json']),
      backend: digest(files['metadata.json'])
    },
    ...patch
  };
  const report = qualify(profile, suffix, lock.commit, candidate, reviews, now, {
    ...files,
    ...tamper
  });
  assert.equal(report.decision, 'hold');
  assert.doesNotMatch(
    JSON.stringify(report),
    /private-owner|private-binary|BEGIN CERTIFICATE|fixture.apps/
  );
  return report.holds.includes('missing or invalid reviewed Personal hosting plan');
}
test('only a matching plan clears its own hold and never grants deployment', () => {
  assert.equal(check(), false);
  for (const name of ['metadata.json', 'hosting.tfplan', 'hosting.tfplan.json'])
    assert.equal(check({ tamper: { [name]: Buffer.from('changed') } }), true);
  for (const patch of [
    { commit: 'c'.repeat(40) },
    { reviews: {} },
    { project: 'ff-staging-personal-deadbeef' }
  ])
    assert.equal(check({ patch }), true);
  assert.equal(check({ backend: target([profile, suffix, 'bootstrap']) }), true);
  assert.equal(check({ candidate: { ...record, scans: {} } }), true);
});
test('even rehashed launch artifacts cannot bypass Personal boundaries', () => {
  for (const mutate of [
    (p) => (p.complete = false),
    (p) =>
      (p.resource_changes[0].change.after.template[0].vpc_access[0].network_interfaces[0].network =
        'other'),
    (p) =>
      p.resource_changes[0].change.after.template[0].containers[0].env.push({
        name: 'DATABASE_URL',
        value: 'secret'
      }),
    (p) => (p.resource_changes[3].change.after.private_ip_google_access = false),
    (p) => (p.resource_changes[7].change.after.account_id = 'admin'),
    (p) => (p.resource_drift = [{}]),
    (p) => p.resource_changes.pop(),
    (p) => (p.variables.job_slot = { value: 'blue' }),
    (p) => (p.variables.private_sql.value.connection_limit = 53),
    (p) => (p.variables.identity.value.google_version = 'latest'),
    (p) => (p.variables.personal_budget_delivery.value.role_email_received = false),
    (p) =>
      (p.variables.rotation.value.oldest_issued_at = new Date(now - 90 * 86400000).toISOString()),
    (p) => (p.resource_changes[0].change.actions = ['delete', 'create']),
    (p) => (p.resource_changes[0].change.after.ingress = 'INGRESS_TRAFFIC_ALL'),
    (p) => (p.resource_changes[0].change.after.template[0].containers[0].image = 'other'),
    (p) => (p.resource_changes[0].change.after.template[0].containers[1].env[0].value = 'false'),
    (p) => p.resource_changes[0].change.after.template[0].containers[0].env.push(secretEnv[0]),
    (p) =>
      (p.resource_changes[0].change.after.template[0].containers[1].env.at(
        -1
      ).value_source[0].secret_key_ref[0].version = 'latest'),
    (p) => (p.resource_changes[1].change.after.settings[0].backup_configuration[0].location = 'us'),
    (p) => (p.resource_changes[1].change.after.settings[0].ip_configuration[0].ipv4_enabled = true),
    (p) =>
      (p.resource_changes[1].change.after.settings[0].backup_configuration[0].point_in_time_recovery_enabled = false),
    (p) => (p.resource_changes.at(-1).change.after.member = 'allUsers'),
    (p) => p.resource_changes.push(resource('google_cloud_scheduler_job.batch["poll"]'))
  ]) {
    const plan = structuredClone(fixture);
    mutate(plan);
    assert.equal(check({ plan }), true, String(mutate));
  }
});

test('Personal requires the exact Sydney retention target even after rehashing', () => {
  for (const patch of [
    { location: 'global' },
    { location: 'australia-southeast2' },
    { location: undefined },
    { project: undefined },
    { project: 'ff-state-personal-abcd1234' },
    { bucket_id: '_Required' },
    { retention_days: 30 }
  ]) {
    const plan = structuredClone(fixture);
    const bucket = plan.resource_changes.find(
      (r) => r.address === 'google_logging_project_bucket_config.application[0]'
    );
    Object.assign(bucket.change.after, patch);
    assert.equal(check({ plan }), true, JSON.stringify(patch));
  }
});
