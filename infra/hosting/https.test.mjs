import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyHttps, verifyOrRestore } from './https.mjs';
const previous = { vip: '10.82.0.20', paired: true, fingerprint: Array(32).fill('AB').join(':') };
const ports = {
  now: 0,
  dns: async () => [previous.vip],
  tls: async () => ({ expires: 15 * 86400000, fingerprint: previous.fingerprint })
};
test('all private names must have the reviewed address and fresh certificate', async () => {
  const names = [];
  await verifyHttps(previous, {
    ...ports,
    dns: async (name) => {
      names.push(name);
      return [previous.vip];
    }
  });
  assert.deepEqual(
    names,
    ['staging', 'blue.staging', 'green.staging'].map((n) => n + '.footballfan.com.au')
  );
  await assert.rejects(verifyHttps({ ...previous, vip: '8.8.8.8' }, ports));
  await assert.rejects(verifyHttps(previous, { ...ports, now: 86400000 }));
  await assert.rejects(
    verifyHttps(previous, { ...ports, dns: async () => [previous.vip, '8.8.8.8'] })
  );
});
test('rollback must recheck the old certificate before reporting recovery', async () => {
  const changes = [];
  const next = { ...previous, fingerprint: previous.fingerprint.replace('AB', 'CD') };
  await assert.rejects(
    verifyOrRestore(next, previous, async (p) => changes.push(p), ports),
    /Prior HTTPS configuration verified/
  );
  assert.deepEqual(changes, [previous]);
  await assert.rejects(
    verifyOrRestore(next, previous, async () => {}, {
      ...ports,
      tls: async () => {
        throw Error('bad chain');
      }
    }),
    /bad chain/
  );
});
