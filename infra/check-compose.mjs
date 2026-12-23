import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const { services } = JSON.parse(
  execFileSync('docker', ['compose', 'config', '--format', 'json'], { encoding: 'utf8' })
);
const db = services.postgres;
assert.equal(db.image, 'footballfan-postgres:17-vector1');
assert.equal(db.pull_policy, 'never');
assert(db.build.context.endsWith('/infra/docker/postgres'));
assert(
  db.volumes.some(
    (v) => v.source === 'footballfan-postgres-alpine17' && v.target === '/var/lib/postgresql/data'
  ),
  'Keep legacy Debian storage isolated'
);
assert(
  db.volumes.some(
    (v) => v.target === '/docker-entrypoint-initdb.d/001-extensions.sql' && v.read_only
  )
);
for (const service of Object.values(services)) {
  assert(
    !service.privileged &&
      !service.network_mode &&
      !service.pid &&
      !service.cap_add &&
      !service.devices
  );
  for (const port of service.ports ?? [])
    assert(['127.0.0.1', '::1'].includes(port.host_ip), 'Loopback ports only');
  for (const mount of service.volumes ?? [])
    if (mount.type === 'bind')
      assert(mount.read_only && mount.source.endsWith('/infra/docker/postgres/init.sql'));
}
console.log('Compose isolation checks passed');
