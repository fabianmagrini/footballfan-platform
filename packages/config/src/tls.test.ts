import { expect, it } from 'vitest';
import { createServer, connect } from 'node:tls';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { databaseTransport } from './index.js';

it('negotiates TLS on loopback only with the approved CA and DNS SAN', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-tls-'));
  try {
    const name = 'fixture.australia-southeast1.sql.goog';
    writeFileSync(
      join(dir, 'cert.cnf'),
      '[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ext\n[dn]\nCN=' +
        name +
        '\n[ext]\nsubjectAltName=DNS:' +
        name +
        '\n'
    );
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-config',
        'cert.cnf',
        '-keyout',
        'key',
        '-out',
        'cert'
      ],
      { cwd: dir, stdio: 'ignore' }
    );
    const ca = readFileSync(join(dir, 'cert'), 'utf8');
    const server = createServer({ cert: ca, key: readFileSync(join(dir, 'key')) }, (socket) =>
      socket.end()
    );
    await new Promise<void>((resolve, reject) =>
      server.once('error', reject).listen(0, '127.0.0.1', resolve)
    );
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw Error();
      const handshake = (servername: string, certificate = ca) =>
        new Promise<void>((resolve, reject) => {
          const { ssl } = databaseTransport('postgres://a:b@10.0.0.1/test', {
            FF_PROFILE: 'personal',
            FF_SQL_IP: '10.0.0.1',
            FF_SQL_NAME: servername,
            FF_SQL_CA: certificate
          });
          const client = connect({ ...ssl, host: '127.0.0.1', port: address.port }, () => {
            client.end();
            resolve();
          });
          client.once('error', reject);
        });
      await handshake(name);
      await expect(handshake('wrong.sql.goog')).rejects.toMatchObject({
        code: 'ERR_TLS_CERT_ALTNAME_INVALID'
      });
      await expect(handshake(name, '-----BEGIN CERTIFICATE-----')).rejects.toThrow();
    } finally {
      server.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
