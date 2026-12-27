import { resolve4 } from 'node:dns/promises';
import { isIPv4 } from 'node:net';
import { connect } from 'node:tls';
import assert from 'node:assert/strict';
import { host } from './traffic.mjs';

function certificate(ip, servername) {
  return new Promise((resolve, reject) => {
    const socket = connect(
      { host: ip, port: 443, servername, minVersion: 'TLSv1.2', rejectUnauthorized: true },
      () => {
        const peer = socket.getPeerCertificate();
        resolve({ expires: Date.parse(peer.valid_to), fingerprint: peer.fingerprint256 });
        socket.end();
      }
    );
    socket.setTimeout(5000, () => socket.destroy(Error('TLS timeout')));
    socket.once('error', reject);
  });
}
export async function verifyHttps(
  { vip, paired, fingerprint },
  { dns = resolve4, tls = certificate, now = Date.now() } = {}
) {
  assert(
    isIPv4(vip) &&
      vip.startsWith('10.82.0.') &&
      Number(vip.split('.')[3]) >= 2 &&
      Number(vip.split('.')[3]) < 254
  );
  assert.equal(typeof paired, 'boolean');
  assert.match(fingerprint, /^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/);
  for (const name of paired ? [host, 'blue.' + host, 'green.' + host] : [host]) {
    assert.deepEqual(await dns(name), [vip]);
    const peer = await tls(vip, name);
    assert.equal(peer.fingerprint, fingerprint);
    assert(peer.expires > now + 14 * 86400000, 'Certificate expires within 14 days');
  }
}
export async function verifyOrRestore(next, previous, restore, ports) {
  try {
    await verifyHttps(next, ports);
  } catch (error) {
    await restore(previous);
    await verifyHttps(previous, ports);
    throw Error('Candidate rejected. Prior HTTPS configuration verified.', { cause: error });
  }
}
