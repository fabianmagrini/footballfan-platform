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

function validate(workflow, file) {
  const events = workflow.on;
  assert.ok(!Object.hasOwn(events, 'pull_request_target'));
  assert.deepEqual(workflow.permissions, file === 'candidates.yml' ? {} : { contents: 'read' });
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (file === 'candidates.yml' && name === 'candidate') {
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
