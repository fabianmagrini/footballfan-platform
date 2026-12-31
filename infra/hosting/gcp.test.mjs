import { manifestDigest } from './mirror.mjs';
import { verifyDestination } from './gcp/traffic.mjs';
import { mirroredSlots, registryCopies } from './mirror.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPlan } from './gcp/traffic.mjs';
import { host } from './traffic.mjs';
test('GCP switch accepts only the staging backend delta in either direction', () => {
  const slots = ['blue', 'green'];
  const prefix =
    'https://www.googleapis.com/compute/v1/projects/ff-staging-test/regions/australia-southeast1/backendServices/ff-';
  const before = {
    project: 'ff-staging-test',
    region: 'australia-southeast1',
    name: 'ff-staging',
    default_service: prefix + 'blue',
    host_rule: slots.map((s) => ({ path_matcher: s, hosts: [s + '.' + host] })),
    path_matcher: slots.map((name) => ({ name, default_service: prefix + name }))
  };
  const after = { ...before, default_service: prefix + 'green' };
  const change = { before, after, actions: ['update'] };
  const resource = { address: 'google_compute_region_url_map.staging', change };
  const plan = { resource_changes: [resource] };
  checkPlan(plan, 'blue', 'green');
  assert.throws(() => checkPlan(plan, 'green', 'blue'));
  assert.throws(() => checkPlan({ resource_changes: [resource, resource] }, 'blue', 'green'));
  for (const patch of [
    { project: 'production' },
    { host_rule: [] },
    { default_service: prefix + 'other' }
  ]) {
    assert.throws(() =>
      checkPlan(
        {
          resource_changes: [{ ...resource, change: { ...change, after: { ...after, ...patch } } }]
        },
        'blue',
        'green'
      )
    );
  }
  checkPlan(
    { resource_changes: [{ ...resource, change: { ...change, before: after, after: before } }] },
    'green',
    'blue'
  );
});

test('promotion binds each role and slot to an identical remote manifest', () => {
  const record = (letter) => ({
    commit: letter,
    digest: letter,
    images: Object.fromEntries(
      ['api', 'web', 'worker'].map((role) => [
        role,
        'ghcr.io/fabianmagrini/footballfan-platform/' + role + '@sha256:' + letter.repeat(64)
      ])
    )
  });
  const blue = record('a'),
    green = record('b');
  const rehearsal = {
    baseline: blue,
    current: green,
    passed: ['baseline', 'promotion', 'rollback']
  };
  const lookup = (ref) => ref.split('@')[1];
  const run = (get = lookup, r = rehearsal) =>
    mirroredSlots('ff-staging-test', { blue, green }, r, get);
  assert.match(
    run().green.worker,
    /australia-southeast1-docker.pkg.dev\/ff-staging-test\/footballfan\/worker@sha256:b{64}$/
  );
  const selected = (profile, get = lookup) =>
    mirroredSlots('ff-staging-test', { blue, green }, rehearsal, get, profile);
  for (const profile of ['personal', 'beta']) {
    assert.deepEqual(selected(profile), { blue: run().green });
    assert.throws(() => selected(profile, () => green.digest));
  }
  assert.deepEqual(selected('production'), run());
  assert.throws(() => selected('local'));
  assert.throws(() => run(() => blue.digest));
  assert.throws(() => run(lookup, { ...rehearsal, baseline: green }));
  assert.throws(() => registryCopies('production', green.images));
  assert.throws(() =>
    registryCopies('ff-staging-test', { ...green.images, api: green.images.web })
  );
});

test('registry check hashes bytes and staging requires the actual slot', async () => {
  const digest = 'sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a';
  for (const bytes of ['{}', '{}\n'])
    assert.equal(manifestDigest(Buffer.from(bytes), 'image@' + digest), digest);
  assert.notEqual(manifestDigest(Buffer.from('{ }'), 'image@' + digest), digest);
  const request = () => new Response(null, { headers: { 'x-ff-slot': 'blue' } });
  await verifyDestination('blue', request);
  await assert.rejects(verifyDestination('green', request));
});

test('a healthy process cannot substitute for database readiness during a traffic check', async () => {
  const paths = [];
  await assert.rejects(
    verifyDestination('blue', async (url) => {
      const path = new URL(url).pathname;
      paths.push(path);
      return new Response(null, {
        status: path === '/api/v1/health' ? 200 : 503,
        headers: { 'x-ff-slot': 'blue' }
      });
    })
  );
  assert.deepEqual(paths, ['/api/v1/ready']);
});
