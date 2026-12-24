import assert from 'node:assert/strict';
export const host = 'staging.footballfan.com.au';
export function checkPlan(plan, from, to) {
  assert.ok(['blue', 'green'].includes(from) && ['blue', 'green'].includes(to) && from !== to);
  const changes = plan.resource_changes.filter((r) => r.change.actions.some((a) => a !== 'no-op'));
  assert.equal(changes.length, 1);
  const [{ address, change }] = changes;
  assert.equal(address, 'aws_route53_record.active[0]');
  assert.deepEqual(change.actions, ['update']);
  const targets = plan.prior_state.values.outputs.targets.value;
  assert.ok(targets.blue && targets.green && targets.blue !== targets.green);
  for (const [record, slot] of [
    [change.before, from],
    [change.after, to]
  ]) {
    assert.equal(record.name, host);
    assert.equal(record.type, 'A');
    assert.equal(record.zone_id, change.before.zone_id);
    assert.equal(record.alias[0].name.replace(/\.$/, ''), targets[slot]);
    assert.equal(record.alias[0].evaluate_target_health, true);
  }
}
export async function verifyDestination(slot, lookup) {
  const [active, target, other] = await Promise.all(
    [host, slot + '.' + host, (slot === 'blue' ? 'green' : 'blue') + '.' + host].map((name) =>
      lookup(name)
    )
  );
  assert.ok(
    active.length && active.every((ip) => target.includes(ip) && !other.includes(ip)),
    'DNS does not exclusively resolve to the expected slot'
  );
}
export async function switchTraffic(from, to, { probe, apply, settle }) {
  assert.deepEqual([from, to].sort(), ['blue', 'green']);
  await probe('https://' + from + '.' + host);
  await probe('https://' + to + '.' + host);
  await apply(from, to);
  try {
    await settle(to);
    await probe('https://' + host);
  } catch (error) {
    await apply(to, from);
    await settle(from);
    await probe('https://' + host);
    throw new Error('Traffic rolled back after failed probe', { cause: error });
  }
}
