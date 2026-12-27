import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

const read = (path) => parse(readFileSync(path, 'utf8'));
test('weekly updates cover the workspace, actions, Dockerfiles and Terraform', () => {
  const config = read('.github/dependabot.yml');
  assert.equal(config.version, 2);
  const coverage = config.updates.flatMap((rule) => {
    assert.equal(rule.schedule.interval, 'weekly');
    assert.notEqual(rule['open-pull-requests-limit'], 0);
    return (rule.directories ?? [rule.directory]).map(
      (dir) => rule['package-ecosystem'] + ':' + dir
    );
  });
  assert.deepEqual(
    coverage.sort(),
    [
      'github-actions:/',
      'npm:/',
      'terraform:/infra/hosting/aws',
      'terraform:/infra/hosting/bootstrap',
      'terraform:/infra/hosting/gcp',
      'terraform:/infra/hosting/edge',
      ...readdirSync('infra/docker', { withFileTypes: true })
        .filter((dir) => dir.isDirectory())
        .map((dir) => 'docker:/infra/docker/' + dir.name)
    ].sort()
  );
});

function checkProbe(workflow) {
  assert.deepEqual(Object.keys(workflow).sort(), [
    'concurrency',
    'jobs',
    'name',
    'on',
    'permissions'
  ]);
  assert.deepEqual(workflow.concurrency, {
    group: 'gcp-federation-probe',
    'cancel-in-progress': false
  });
  const { probe } = workflow.jobs;
  assert.deepEqual(Object.keys(workflow.jobs), ['probe']);
  assert.deepEqual(workflow.on, {
    workflow_dispatch: {
      inputs: {
        profile: { type: 'choice', required: true, options: ['personal', 'beta', 'production'] }
      }
    }
  });
  assert.deepEqual(probe.permissions, { 'id-token': 'write' });
  assert.equal(probe.environment, 'gcp-staging-${{ inputs.profile }}');
  assert.equal(probe['runs-on'], 'ubuntu-24.04');
  assert.equal(probe['timeout-minutes'], 3);
  assert.equal(
    probe.if,
    "github.repository == 'fabianmagrini/footballfan-platform' && github.repository_id == '1508136789' && github.repository_owner_id == '1428227' && github.actor_id == '1428227' && github.ref == 'refs/heads/main' && github.ref_protected && github.run_attempt == '1' && vars.FF_GCP_PROBE_PROFILE == inputs.profile && contains(fromJSON('[\"personal\",\"beta\",\"production\"]'), inputs.profile)"
  );
  assert.deepEqual(Object.keys(probe).sort(), [
    'environment',
    'if',
    'permissions',
    'runs-on',
    'steps',
    'timeout-minutes'
  ]);
  assert.equal(probe.steps.length, 2);
  const [guard, auth] = probe.steps;
  assert.deepEqual(Object.keys(guard).sort(), ['env', 'name', 'run']);
  assert.deepEqual(guard.env, {
    PROFILE: '${{ inputs.profile }}',
    PROJECT_ID: '${{ vars.FF_GCP_PROJECT_ID }}',
    PROJECT_NUMBER: '${{ vars.FF_GCP_PROJECT_NUMBER }}'
  });
  assert.equal(
    guard.run,
    '[[ "$PROFILE" =~ ^(personal|beta|production)$ ]] || exit 1\n[[ "$PROJECT_ID" =~ ^ff-staging-${PROFILE}-[a-z0-9]{6,8}$ ]] || exit 1\n[[ "$PROJECT_NUMBER" =~ ^[1-9][0-9]{5,19}$ ]] || exit 1\n'
  );
  assert.deepEqual(Object.keys(auth).sort(), ['name', 'uses', 'with']);
  assert.match(auth.uses, /^google-github-actions\/auth@[0-9a-f]{40}$/);
  const path =
    'projects/${{ vars.FF_GCP_PROJECT_NUMBER }}/locations/global/workloadIdentityPools/ff-github-probe/providers/github-actions';
  assert.deepEqual(auth.with, {
    project_id: '${{ vars.FF_GCP_PROJECT_ID }}',
    workload_identity_provider: path,
    audience: 'https://iam.googleapis.com/' + path,
    service_account: 'ff-github-probe@${{ vars.FF_GCP_PROJECT_ID }}.iam.gserviceaccount.com',
    token_format: 'access_token',
    access_token_lifetime: '300s',
    access_token_scopes: 'https://www.googleapis.com/auth/cloud-platform.read-only',
    create_credentials_file: false,
    export_environment_variables: false
  });
}

function validate(workflow, file) {
  const events = workflow.on;
  assert.ok(!Object.hasOwn(events, 'pull_request_target'));
  assert.deepEqual(
    workflow.permissions,
    ['candidates.yml', 'gcp-federation.yml'].includes(file) ? {} : { contents: 'read' }
  );
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (file === 'gcp-federation.yml') checkProbe(workflow);
    else if (file === 'candidates.yml' && name === 'candidate') {
      assert.deepEqual(Object.keys(events), ['workflow_dispatch']);
      assert.equal(
        job.if,
        "github.ref == 'refs/heads/main' && github.repository == 'fabianmagrini/footballfan-platform'"
      );
      assert.deepEqual(job.permissions, {
        actions: 'read',
        contents: 'read',
        packages: 'write',
        attestations: 'write',
        'id-token': 'write'
      });
    } else assert.equal(job.permissions, undefined);
    assert.ok(job['timeout-minutes'] > 0);
    for (const step of job.steps) {
      if (step.uses) {
        assert.match(step.uses, /^[\w./-]+@[0-9a-f]{40}$/);
        if (step.uses.startsWith('actions/checkout@'))
          assert.equal(step.with?.['persist-credentials'], false);
      }
      if (step.run) assert.doesNotMatch(step.run, /\$\{\{\s*(?:inputs|github\.event)\b/);
    }
  }
}
test('workflows pin actions, discard credentials and limit write permissions', () => {
  for (const file of readdirSync('.github/workflows').filter((f) => /\.ya?ml$/.test(f)))
    validate(read('.github/workflows/' + file), file);
});
test('reject mutable actions, credential retention and permission drift', () => {
  for (const mutate of [
    (w) => (w.jobs.verify.steps[0].uses = 'actions/checkout@main'),
    (w) => (w.jobs.verify.steps[0].with = {}),
    (w) => (w.permissions.contents = 'write'),
    (w) => (w.on.pull_request_target = {}),
    (w) => w.jobs.verify.steps.push({ run: 'echo ${{ inputs.image }}' })
  ]) {
    const w = read('.github/workflows/ci.yml');
    mutate(w);
    assert.throws(() => validate(w, 'ci.yml'));
  }
});

test('PostgreSQL major versions require a migration while digest updates stay enabled', () => {
  const docker = read('.github/dependabot.yml').updates.find(
    (rule) => rule['package-ecosystem'] === 'docker'
  );
  assert.deepEqual(docker.ignore, [
    { 'dependency-name': 'postgres', 'update-types': ['version-update:semver-major'] }
  ]);
});

test('coordinate Nest framework and test peer versions', () => {
  const npm = read('.github/dependabot.yml').updates.find(
    (rule) => rule['package-ecosystem'] === 'npm'
  );
  assert.deepEqual(npm.groups.nestjs.patterns.sort(), [
    '@nestjs/common',
    '@nestjs/core',
    '@nestjs/platform-express',
    '@nestjs/testing'
  ]);
});

test('release review is protected and candidate rehearsals are attested', () => {
  const workflow = read('.github/workflows/release-approval.yml');
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.match(workflow.jobs.validate.if, /github\.ref_protected/);
  assert.equal(workflow.jobs.review.needs, 'validate');
  assert.equal(workflow.jobs.review.environment, 'release-approval');
  const steps = Object.values(read('.github/workflows/candidates.yml').jobs).flatMap(
    (job) => job.steps ?? []
  );
  const signed = steps.find((step) => step.with?.['subject-path']?.endsWith('/rehearsal.json'));
  assert.match(signed.uses, /^actions\/attest@/);
  assert.equal(signed.if, "inputs.baseline != ''");
});

test('dry review is isolated from production decisions', () => {
  const workflow = read('.github/workflows/release-approval.yml');
  assert.deepEqual(workflow.on.workflow_dispatch.inputs.action.options, [
    'promote',
    'rollback',
    'rehearse'
  ]);
  assert.match(workflow.jobs.validate.steps[0].run, /== rehearse/);
  assert.equal(workflow.jobs.review.steps.length, 1);
  assert.match(workflow.jobs.review.steps[0].run, /^echo /);
});

test('probe rejects unprotected dispatch, action changes, access expansion and token persistence', () => {
  const file = 'gcp-federation.yml';
  for (const change of [
    (w) => (w.env = { OVERRIDE: 'true' }),
    (w) => (w.on.push = {}),
    (w) => (w.jobs.probe.if = 'true'),
    (w) => delete w.jobs.probe.environment,
    (w) => (w.jobs.probe.permissions.contents = 'read'),
    (w) => w.jobs.probe.steps.push({ run: 'echo extra' }),
    (w) => (w.jobs.probe.steps[0].run = 'true'),
    (w) => (w.jobs.probe.steps[1].uses = 'google-github-actions/auth@main'),
    (w) => (w.jobs.probe.steps[1].with.create_credentials_file = true),
    (w) => (w.jobs.probe.steps[1].with.service_account = 'other'),
    (w) => (w.jobs.probe.steps[1].with.access_token_lifetime = '3600s'),
    (w) => (w.jobs.probe.steps[1].with.audience = 'other')
  ]) {
    const w = read('.github/workflows/' + file);
    change(w);
    assert.throws(() => validate(w, file));
  }
});
