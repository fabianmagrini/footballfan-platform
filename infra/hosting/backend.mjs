import { createHash } from 'node:crypto';
import {
  stateTarget,
  backendMetadata,
  planIdentity,
  snapshot,
  recoveryEvidence
} from '../../packages/contracts/dist/bootstrap.js';

export function target(args) {
  const [profile, suffix, root] = stateTarget.parse(args);
  const key = profile + '-' + suffix;
  const project = 'ff-state-' + key;
  return {
    bucket: project + '-' + root,
    prefix: 'footballfan/staging/' + profile + '/' + root,
    impersonate_service_account: 'tf-' + root + '-state@' + project + '.iam.gserviceaccount.com'
  };
}

export function render(args) {
  return (
    Object.entries(target(args))
      .map(([k, v]) => k + ' = ' + JSON.stringify(v))
      .join('\n') + '\n'
  );
}

export function verify(args, metadata) {
  const expected = target(args);
  const {
    backend: { config }
  } = backendMetadata.parse(metadata);
  for (const [k, v] of Object.entries(expected))
    if (config[k] !== v) throw Error('Backend target mismatch');
  for (const [k, v] of Object.entries(config)) {
    if (!Object.hasOwn(expected, k) && v !== null) throw Error('Unexpected backend setting');
  }
}

export function verifyPlan(args, plan) {
  const [profile, suffix, root] = stateTarget.parse(args);
  const { variables } = planIdentity.parse(plan);
  const matches =
    root === 'hosting'
      ? variables.project?.value === 'ff-staging-' + profile + '-' + suffix && !variables.suffix
      : variables.suffix?.value === suffix && !variables.project;
  if (variables.profile.value !== profile || !matches) throw Error('Plan target mismatch');
}

// Compare exact bytes to an independently retained receipt. Never print state.
export function verifyCopy(args, evidence, bytes) {
  const [profile, suffix, root] = stateTarget.parse(args);
  const [lineage, serial, digest] = recoveryEvidence.parse(evidence);
  if (createHash('sha256').update(bytes).digest('hex') !== digest)
    throw Error('Snapshot digest mismatch');
  const state = snapshot.parse(JSON.parse(bytes.toString('utf8')));
  if (state.lineage !== lineage || String(state.serial) !== serial)
    throw Error('Wrong state generation');
  const projects = new Set();
  const buckets = new Set();
  const db = [];
  for (const r of state.resources) {
    if (r.mode !== 'managed' || r.module) continue;
    for (const { attributes: a } of r.instances) {
      if (r.type === 'google_project' && r.name === 'isolated') projects.add(a.project_id);
      if (r.type === 'google_storage_bucket' && r.name === 'state') buckets.add(a.name);
      if (r.type === 'google_sql_database_instance' && r.name === 'staging') db.push(a.project);
    }
  }
  const application = 'ff-staging-' + profile + '-' + suffix;
  const matches =
    root === 'hosting'
      ? db.length === 1 && db[0] === application && !projects.size && !buckets.size
      : !db.length &&
        projects.size === 2 &&
        projects.has(application) &&
        projects.has('ff-state-' + profile + '-' + suffix) &&
        buckets.size === 2 &&
        ['bootstrap', 'hosting'].every((name) =>
          buckets.has(target([profile, suffix, name]).bucket)
        );
  if (!matches) throw Error('Snapshot target mismatch');
}
