import assert from 'node:assert/strict';
import postgres from 'postgres';
import { requireSchema } from '../dist/db/migrate.js';
import { readFileSync } from 'node:fs';
const url = process.env.QUALIFICATION_DATABASE_URL;
assert(
  url && process.argv[2] === '--staging',
  'Supply --staging and a dedicated qualification URL'
);
const target = new URL(url);
assert(
  target.pathname === '/ff_staging' && !target.search && !target.hash,
  'Use the ff_staging database without URL overrides'
);
const db = postgres(url, {
  max: 1,
  connect_timeout: 5,
  ssl: {
    rejectUnauthorized: true,
    ...(process.env.QUALIFICATION_CA ? { ca: readFileSync(process.env.QUALIFICATION_CA) } : {})
  }
});
try {
  await db.begin(async (tx) => {
    await tx`set local statement_timeout='10s'`;
    const [info] =
      await tx`select current_setting('server_version_num')::int version, (select ssl from pg_stat_ssl where pid=pg_backend_pid()) tls, (select extversion from pg_extension where extname='vector') vector, (select rolsuper from pg_roles where rolname=current_user) privileged`;
    assert(
      info.tls && !info.privileged && Math.floor(info.version / 10000) === 17 && info.vector,
      'Require PG17, TLS, non-superuser and vector'
    );
    await requireSchema(tx);
    const [check] =
      await tx`select story_text('{"headline":"Sydney"}'::jsonb) @@ plainto_tsquery('simple','sydney') search, '[0,0]'::halfvec <-> '[3,4]'::halfvec distance`;
    assert(check.search && check.distance === 5);
    const result = await tx.unsafe(
      readFileSync(new URL('../../../infra/hosting/vector.sql', import.meta.url), 'utf8')
    );
    assert.equal(result.at(-1)[0].id, 2);
    console.log(
      JSON.stringify({
        event: 'staging.postgres.compatible',
        version: info.version,
        vector: info.vector
      })
    );
  });
} catch {
  console.error(
    'Staging compatibility check failed. Verify schema, TLS, permissions and vector support.'
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
