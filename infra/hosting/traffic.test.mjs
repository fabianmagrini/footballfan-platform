import { checkPlan, verifyDestination } from './aws/traffic.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { switchTraffic, host } from './traffic.mjs';
const record = (name) => ({
  name: host,
  type: 'A',
  zone_id: 'zone',
  alias: [{ name, evaluate_target_health: true }]
});
const resource = {
  address: 'aws_route53_record.active[0]',
  change: { actions: ['update'], before: record('one'), after: record('two') }
};
const plan = {
  resource_changes: [resource],
  prior_state: { values: { outputs: { targets: { value: { blue: 'one', green: 'two' } } } } }
};
test('traffic plan rejects drift, the wrong destination and unrelated changes', () => {
  checkPlan(plan, 'blue', 'green');
  assert.throws(() => checkPlan(plan, 'green', 'blue'));
  for (const change of [
    { actions: ['create'] },
    { after: record('other') },
    { after: { ...record('two'), name: 'footballfan.com.au' } }
  ])
    assert.throws(() =>
      checkPlan(
        { ...plan, resource_changes: [{ ...resource, change: { ...resource.change, ...change } }] },
        'blue',
        'green'
      )
    );
  assert.throws(() =>
    checkPlan({ ...plan, resource_changes: [resource, resource] }, 'blue', 'green')
  );
});
test('failed preview never switches, failed live probe reverses exactly once', async () => {
  for (const failure of [0, 2, 3]) {
    let n = 0;
    const switches = [];
    const result = switchTraffic('blue', 'green', {
      probe: () => {
        if (++n === failure) throw Error('health');
      },
      settle: () => {},
      apply: (a, b) => switches.push(b)
    });
    if (failure) await assert.rejects(result);
    else await result;
    assert.deepEqual(switches, failure === 2 ? [] : failure === 3 ? ['green', 'blue'] : ['green']);
  }
});

test('a healthy old DNS target cannot count as a successful switch', async () => {
  const addresses = { ['blue.' + host]: ['10.0.0.1'], ['green.' + host]: ['10.0.0.2'] };
  for (const ips of [[], ['10.0.0.1'], ['10.0.0.1', '10.0.0.2']])
    await assert.rejects(verifyDestination('green', (name) => addresses[name] ?? ips));
  await verifyDestination('green', (name) => addresses[name] ?? ['10.0.0.2']);
});
