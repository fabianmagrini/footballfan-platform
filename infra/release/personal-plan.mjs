import { isDeepStrictEqual } from 'node:util';
import { personalLaunchInputs, reviewedPlan } from '../../packages/contracts/dist/bootstrap.js';
import { verify, verifyPlan } from '../hosting/backend.mjs';
import { digest, personal, requireMatch } from '../hosting/execution.mjs';
import { deploymentImages } from '../hosting/images.mjs';
import { registryCopies } from '../hosting/mirror.mjs';

import { operatingProfile } from '../../packages/contracts/dist/profiles.js';

const capacity = operatingProfile('personal');
const loggingBucket = 'google_logging_project_bucket_config.application[0]';
const service = 'google_cloud_run_v2_service.slot["blue"]';
const database = 'google_sql_database_instance.staging';
const secrets = [
  'runtime-db',
  'identity-db',
  'identity-secret',
  'google-secret',
  'session-db',
  'community-db',
  'editor-db'
];
const expected = [
  service,
  database,
  'google_compute_network.private[0]',
  'google_compute_subnetwork.application[0]',
  'google_compute_global_address.sql[0]',
  'google_service_networking_connection.sql[0]',
  loggingBucket,
  'google_service_account.runtime["app"]',
  ...secrets.map((name) => 'google_secret_manager_secret_iam_member.reader["ff-' + name + '"]')
].sort();

// First Personal application plan only. This does not authorize applying it or opening admission.
export function checkLaunch(args, record, receipt, files, now) {
  const { root, app } = personal(args);
  requireMatch(root === 'hosting');
  const binary = files['hosting.tfplan'],
    json = files['hosting.tfplan.json'],
    metadata = files['metadata.json'];
  requireMatch(
    binary.length > 0 &&
      digest(binary) === receipt.binary &&
      digest(json) === receipt.rendering &&
      digest(metadata) === receipt.backend
  );
  verify(args, JSON.parse(metadata));
  const plan = reviewedPlan.parse(JSON.parse(json));
  verifyPlan(args, plan);
  const v = personalLaunchInputs.parse(
    Object.fromEntries(Object.entries(plan.variables).map(([k, x]) => [k, x.value]))
  );
  const age = now - Date.parse(v.rotation.oldest_issued_at);
  requireMatch(age >= 0 && age < 90 * 86400000 && v.personal_budget_delivery.project === app);
  const images = registryCopies(app, deploymentImages(record, now));
  requireMatch(isDeepStrictEqual(images, v.images.blue));
  requireMatch(
    plan.applyable &&
      isDeepStrictEqual(plan.resource_changes.map((r) => r.address).sort(), expected)
  );
  const network = 'projects/' + app + '/global/networks/ff-staging';
  const subnet = 'projects/' + app + '/regions/australia-southeast1/subnetworks/ff-staging';
  for (const { mode, address, change } of plan.resource_changes) {
    requireMatch(mode === 'managed' && isDeepStrictEqual(change.actions, ['create']));
    const after = change.after;
    requireMatch(after && (!Object.hasOwn(after, 'project') || after.project === app));
    if (address === loggingBucket)
      requireMatch(
        after.project === app &&
          after.bucket_id === '_Default' &&
          after.location === capacity.region &&
          after.retention_days === capacity.retention
      );
    if (address === 'google_service_account.runtime["app"]')
      requireMatch(after.account_id === 'ff-app' && after.project === app);
    if (address === 'google_compute_network.private[0]')
      requireMatch(after.name === 'ff-staging' && after.auto_create_subnetworks === false);
    if (address === 'google_compute_subnetwork.application[0]')
      requireMatch(
        after.name === 'ff-staging' &&
          after.region === 'australia-southeast1' &&
          after.private_ip_google_access === true
      );
    if (address === service) {
      const t = after.template[0];
      requireMatch(
        after.ingress === 'INGRESS_TRAFFIC_INTERNAL_ONLY' &&
          after.deletion_protection === true &&
          t.service_account === 'ff-app@' + app + '.iam.gserviceaccount.com' &&
          t.vpc_access[0].egress === 'ALL_TRAFFIC' &&
          t.vpc_access[0].network_interfaces[0].network === network &&
          t.vpc_access[0].network_interfaces[0].subnetwork === subnet &&
          t.scaling[0].min_instance_count === 0 &&
          t.scaling[0].max_instance_count === 2 &&
          t.max_instance_request_concurrency === 20
      );
      requireMatch(isDeepStrictEqual(t.containers.map((c) => c.name).sort(), ['api', 'web']));
      for (const c of t.containers) {
        const env = new Map(c.env.map((e) => [e.name, e]));
        requireMatch(
          env.size === c.env.length &&
            c.image === images[c.name] &&
            env.get('FF_MAINTENANCE')?.value === 'true' &&
            env.get('FF_PROFILE')?.value === 'personal' &&
            env.get('FF_SPEND_HOLD')?.value === 'false'
        );
        if (c.name === 'web') {
          requireMatch(
            env.get('API_ORIGIN')?.value === 'http://127.0.0.1:3001' &&
              env.get('FF_LOCAL_API')?.value === 'true' &&
              [...env.keys()].every((key) =>
                [
                  'FF_LOCAL_API',
                  'API_ORIGIN',
                  'FF_STAGING_SLOT',
                  'FF_MAINTENANCE',
                  'FF_SPEND_HOLD',
                  'FF_PROFILE',
                  'FF_TRACE_RATIO'
                ].includes(key)
              ) &&
              c.env.every((e) => !e.value_source?.length)
          );
        } else {
          requireMatch(
            env.get('FF_SQL_CA')?.value === v.private_sql.ca_pem &&
              env.has('FF_SQL_NAME') &&
              env.has('FF_SQL_IP') &&
              env.get('WEB_ORIGIN')?.value === 'https://personal.footballfan.com.au' &&
              env.get('FF_GOOGLE_CLIENT_ID')?.value === v.identity.client_id
          );
          const refs = {
            DATABASE_URL: ['ff-runtime-db', v.db_secret_version],
            IDENTITY_DATABASE_URL: ['ff-identity-db', v.identity.identity_version],
            FF_IDENTITY_SECRET: ['ff-identity-secret', v.identity.secret_version],
            FF_GOOGLE_CLIENT_SECRET: ['ff-google-secret', v.identity.google_version],
            SESSION_DATABASE_URL: ['ff-session-db', v.identity.session_version],
            COMMUNITY_DATABASE_URL: ['ff-community-db', v.identity.community_version],
            EDITOR_DATABASE_URL: ['ff-editor-db', v.identity.editor_version]
          };
          requireMatch(c.env.filter((e) => e.value_source?.length).length === secrets.length);
          for (const [key, [secret, version]] of Object.entries(refs)) {
            const ref = env.get(key)?.value_source?.[0]?.secret_key_ref?.[0];
            requireMatch(ref?.secret === secret && ref.version === version && !env.get(key).value);
          }
        }
      }
    }
    if (address === database) {
      const s = after.settings[0],
        backup = s.backup_configuration[0];
      requireMatch(
        after.database_version === 'POSTGRES_17' &&
          after.region === 'australia-southeast1' &&
          after.deletion_protection === true &&
          s.deletion_protection_enabled === true &&
          s.tier === 'db-f1-micro' &&
          s.ip_configuration[0].ipv4_enabled === false &&
          s.ip_configuration[0].private_network === network &&
          s.ip_configuration[0].server_ca_mode === 'GOOGLE_MANAGED_CAS_CA' &&
          s.ip_configuration[0].ssl_mode === 'ENCRYPTED_ONLY' &&
          backup.location === 'australia-southeast1' &&
          backup.enabled === true &&
          backup.point_in_time_recovery_enabled === true &&
          backup.transaction_log_retention_days === 7 &&
          backup.backup_retention_settings[0].retained_backups === 14 &&
          s.database_flags.some(
            (f) =>
              f.name === 'max_connections' && f.value === String(v.private_sql.connection_limit)
          )
      );
    }
    if (address.startsWith('google_secret_manager_secret_iam_member.')) {
      requireMatch(
        after.role === 'roles/secretmanager.secretAccessor' &&
          address === 'google_secret_manager_secret_iam_member.reader["' + after.secret_id + '"]' &&
          (after.member === undefined ||
            after.member === 'serviceAccount:ff-app@' + app + '.iam.gserviceaccount.com')
      );
    }
  }
}
