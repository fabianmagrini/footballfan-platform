import assert from 'node:assert/strict';
import { host } from '../traffic.mjs';
export function checkPlan(plan, from, to) {
  assert.deepEqual([from, to].sort(), ['blue', 'green']);
  const changes = plan.resource_changes.filter((r) => r.change.actions.some((a) => a !== 'no-op'));
  assert.equal(changes.length, 1);
  const [{ address, change }] = changes;
  assert.ok(
    ['google_compute_region_url_map.staging', 'google_compute_region_url_map.staging[0]'].includes(
      address
    )
  );
  assert.deepEqual(change.actions, ['update']);
  const { before, after } = change;
  assert.match(before.project, /^ff-staging-[a-z0-9-]{1,18}[a-z0-9]$/);
  assert.equal(before.region, 'australia-southeast1');
  assert.equal(before.name, 'ff-staging');
  const backend = (slot) =>
    'https://www.googleapis.com/compute/v1/projects/' +
    before.project +
    '/regions/australia-southeast1/backendServices/ff-' +
    slot;
  assert.equal(before.default_service, backend(from));
  assert.equal(before.host_rule.length, 2);
  for (const slot of [from, to]) {
    const rule = before.host_rule.find((r) => r.path_matcher === slot);
    assert.deepEqual(rule.hosts, [slot + '.' + host]);
    assert.equal(before.path_matcher.find((r) => r.name === slot).default_service, backend(slot));
  }
  assert.deepEqual(after, { ...before, default_service: backend(to) });
}

export async function verifyDestination(slot, request = fetch) {
  assert(['blue', 'green'].includes(slot));
  const response = await request('https://' + host + '/api/v1/ready', {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8000)
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-ff-slot'), slot, 'Wrong Cloud Run slot');
}
