import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { notify, responseAction } from '../observability/personal/notifications.mjs';
import { watch } from '../observability/personal/watch.mjs';

const receipt = (channel) => async (_, id) => ({ id, channel, accepted: true });
test('an idle outage and recovery reach both independent loopback receivers without private data', async () => {
  const received = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    received.push([req.url, JSON.parse(raw)]);
    res.end(
      JSON.stringify({
        channel: req.url.slice(1),
        id: req.headers['x-delivery-id'],
        accepted: true
      })
    );
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const send = (channel) => async (message, id, signal) => {
      const reply = await fetch('http://127.0.0.1:' + server.address().port + '/' + channel, {
        method: 'POST',
        redirect: 'error',
        headers: { 'x-delivery-id': id },
        body: JSON.stringify(message),
        signal
      });
      return reply.json();
    };
    const ports = { mobile: send('mobile'), email: send('email') };
    const observer = watch();
    observer(0);
    const fired = await notify('OperationsUnavailable', observer(60000), 60000, ports);
    assert.equal(responseAction(fired), 'acknowledge');
    assert.equal(responseAction(fired, { acknowledged: true }), 'investigate');
    assert.equal(observer(75000, 1, 75000), 'healthy');
    const resolved = await notify('OperationsUnavailable', 'resolved', 75000, ports);
    assert.equal(responseAction(resolved), 'verify');
    assert.equal(responseAction(resolved, { acknowledged: true, recovered: true }), 'close');
    assert.equal(received.length, 4);
    for (const phase of ['firing', 'resolved']) {
      const messages = received.filter(([, m]) => m.phase === phase);
      assert.deepEqual(messages.map(([path]) => path).sort(), ['/email', '/mobile']);
      for (const [, message] of messages)
        assert.deepEqual(Object.keys(message).sort(), [
          'phase',
          'rule',
          'service',
          'severity',
          'time'
        ]);
    }
  } finally {
    server.close();
    await once(server, 'close');
  }
});
test('only reviews use one channel and no untrusted rule reaches a receiver', async () => {
  const ports = { email: receipt('email') };
  assert.equal((await notify('ModelFailure', 'firing', 0, ports)).status, 'delivered');
  for (const rule of [
    'SafetyReport',
    'OperationsUnavailable',
    'ReaderLatency',
    'ServerErrors',
    'UnexpectedSpend',
    'DeadLetter',
    'DeliveryLate'
  ]) {
    const report = await notify(rule, 'firing', 0, ports);
    assert.deepEqual(report.missing, ['mobile']);
    assert.equal(responseAction(report, { acknowledged: true }), 'escalate');
  }
  await assert.rejects(notify('private body', 'firing', 0, ports));
});
test('a lost, rejected or replayed receipt escalates without repeating a successful channel', async () => {
  for (const mobile of [
    () => {
      throw Error('secret');
    },
    receipt('email'),
    async () => ({ channel: 'mobile', accepted: true, id: 'old' }),
    () => new Promise(() => {})
  ]) {
    let sent = 0;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30);
    const result = await notify(
      'SafetyReport',
      'resolved',
      0,
      {
        mobile,
        email: (...args) => {
          sent++;
          return receipt('email')(...args);
        }
      },
      controller.signal
    );
    clearTimeout(timer);
    assert.equal(sent, 1);
    assert.deepEqual(result.missing, ['mobile']);
    assert.equal(result.status, 'escalate');
    assert.doesNotMatch(JSON.stringify(result), /secret|old/);
  }
});
