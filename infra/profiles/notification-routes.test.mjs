import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { parse } from 'yaml';

const read = (name) =>
  parse(readFileSync(new URL('../observability/' + name, import.meta.url), 'utf8'));
const { route, receivers } = read('alertmanager.yml');
const rules = read('rules.yml').groups.flatMap((group) => group.rules);

test('each alert has the intended team, severity and local route', () => {
  const expected = {
    SafetyReport: ['safety', 'page'],
    DeadLetter: ['operations', 'page'],
    DeliveryLate: ['operations', 'page'],
    OperationsUnavailable: ['operations', 'page'],
    ModelFailure: ['editorial', 'review'],
    UnexpectedSpend: ['editorial', 'page'],
    ReaderLatency: ['operations', 'page'],
    ServerErrors: ['operations', 'page']
  };
  assert.deepEqual(rules.map((r) => r.alert).sort(), Object.keys(expected).sort());
  assert.equal(route.receiver, 'operations');
  assert.deepEqual(route.routes, [
    { matchers: ['team="safety"'], receiver: 'safety', group_wait: '0s' },
    { matchers: ['team="editorial"'], receiver: 'editorial' }
  ]);
  for (const { alert, labels } of rules) {
    const [team, severity] = expected[alert];
    assert.equal(labels.team, team, alert);
    assert.equal(labels.severity, severity, alert);
    const child = route.routes.find((r) => r.matchers.includes('team="' + labels.team + '"'));
    assert.equal(child?.receiver ?? route.receiver, team, alert);
    assert.equal(child?.group_wait ?? route.group_wait, team === 'safety' ? '0s' : '5s');
  }
});
test('local notifications stay on loopback and include resolution events', () => {
  assert.deepEqual(route.group_by, ['alertname', 'team', 'service']);
  assert.equal(route.group_interval, '1m');
  assert.equal(route.repeat_interval, '4h');
  assert.deepEqual(receivers.map((r) => r.name).sort(), ['editorial', 'operations', 'safety']);
  for (const receiver of receivers)
    assert.deepEqual(receiver, {
      name: receiver.name,
      webhook_configs: [{ url: 'http://127.0.0.1:19094/' + receiver.name, send_resolved: true }]
    });
});
