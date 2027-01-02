import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  foundationPrerequisites,
  removalReceipt
} from '../../packages/contracts/dist/personal-review.js';
import { cleanCommit } from '../candidate.mjs';
import { execution, personal, requireMatch } from './execution.mjs';
import { readiness } from './foundation.mjs';

const root = 'infra/hosting/bootstrap/';
const lock = root + '.terraform.lock.hcl';
export function localReview() {
  const gaps = [];
  let commit;
  try {
    commit = cleanCommit();
  } catch {
    gaps.push('clean-revision');
  }
  try {
    const tracked = execFileSync('git', ['show', 'HEAD:' + lock], {
      stdio: ['ignore', 'pipe', 'ignore']
    });
    requireMatch(tracked.equals(readFileSync(lock)));
  } catch {
    gaps.push('provider-lock');
  }
  if (
    Object.keys(process.env).some((k) =>
      /^(TF_|TERRAFORM_|GOOGLE_|GCLOUD_|CLOUDSDK_|GCS_|STORAGE_EMULATOR_HOST$)/i.test(k)
    )
  )
    gaps.push('operator-overrides');
  try {
    if (readFileSync(root + '.terraform/environment', 'utf8').trim() !== 'default')
      gaps.push('workspace-selector');
  } catch (error) {
    if (error.code !== 'ENOENT') gaps.push('workspace-selector');
  }
  return { commit, gaps };
}

// A consistent snapshot is only a candidate for independent plan review.
export function prerequisites(input, local, now = Date.now(), env = process.env) {
  const base = readiness();
  const gaps = new Set(local.gaps);
  if (!local.commit) gaps.add('clean-revision');
  const result = () => ({
    scope: base.scope,
    resources: base.resources.length,
    budget: base.budget,
    decision: 'hold',
    provision: false,
    hosting: false,
    providerAccess: false,
    gaps: [...gaps],
    next: gaps.size ? 'resolve-gaps' : 'independent-plan-review'
  });
  if (input === undefined) {
    for (const gap of [
      'recovery-and-coverage',
      'workspace-encryption',
      'scoped-read-authority',
      'identity-inventory-and-logging',
      'billing-and-services',
      'temporary-access'
    ])
      gaps.add(gap);
    return result();
  }
  const parsed = foundationPrerequisites.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) gaps.add('invalid-' + (issue.path[0] ?? 'snapshot'));
    return result();
  }
  const { commit, suffix, execution: r, access, inventory, billing, grant } = parsed.data;
  if (commit !== local.commit) gaps.add('revision-drift');
  const args = ['personal', suffix, 'bootstrap'];
  try {
    execution(args, r, 'seed', env, now);
  } catch {
    gaps.add('execution-controls');
  }
  if (
    r.operator !== inventory.adc ||
    inventory.parent !== r.parent ||
    inventory.logging.parent !== r.parent
  )
    gaps.add('identity-or-parent');
  const { state, app } = personal(args);
  const ids = new Set(inventory.projects.map((x) => x.id));
  if (
    ids.size !== inventory.projects.length ||
    !ids.has(inventory.existingProject) ||
    inventory.projects.some((p) =>
      [state, app].some((name) => p.id === name || p.name.toLowerCase() === name)
    )
  )
    gaps.add('project-inventory');
  if (billing.account !== r.billing) gaps.add('billing-account');
  const services = base.resources.filter((name) =>
    name.startsWith('google_project_service.required[')
  );
  if (!isDeepStrictEqual([...billing.serviceAddresses].sort(), services.sort()))
    gaps.add('service-inventory');
  if (!isDeepStrictEqual(billing.budget, { ...base.budget, forecast: base.budget.target }))
    gaps.add('budget-drift');
  const start = Date.parse(r.reviewed),
    end = Date.parse(r.expires);
  for (const [approval, at] of [
    [access.readApprovedAt, inventory.observedAt],
    [access.readApprovedAt, inventory.logging.observedAt],
    [access.billingReadApprovedAt, billing.observedAt]
  ]) {
    if (Date.parse(approval) > Date.parse(at) || Date.parse(at) < start || Date.parse(at) > now)
      gaps.add('observation-window');
  }
  const granted = Date.parse(grant.grantedAt),
    observed = Date.parse(grant.observedAt),
    expires = Date.parse(grant.expires);
  if (
    Date.parse(grant.approvedAt) > granted ||
    granted < start ||
    granted > observed ||
    observed > now ||
    expires <= now ||
    expires > end
  )
    gaps.add('temporary-access-window');
  return result();
}

// Run independently after use or abandonment, including after the review expires.
export function removalVerified(input, receipt, now = Date.now()) {
  const parsed = foundationPrerequisites.safeParse(input);
  if (!parsed.success || !removalReceipt.safeParse(receipt).success) return false;
  const { execution: r, grant } = parsed.data;
  const at = Date.parse(receipt.checkedAt);
  return (
    receipt.operator === r.operator &&
    receipt.parent === r.parent &&
    receipt.role === 'roles/resourcemanager.projectCreator' &&
    receipt.grantStart === grant.grantedAt &&
    r.bindings.length === 1 &&
    r.bindings[0].role === receipt.role &&
    r.bindings[0].principal === receipt.operator &&
    r.bindings[0].resource === receipt.parent &&
    Date.parse(grant.grantedAt) <= Date.parse(grant.observedAt) &&
    Date.parse(grant.observedAt) < at &&
    at <= now
  );
}
