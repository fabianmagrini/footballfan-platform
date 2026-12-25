import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import postgres from 'postgres';
import { capture } from './source-snapshot.mjs';
let db;
try {
  if (!process.env.OPS_DATABASE_URL || !process.argv[2]) throw Error();
  db = postgres(process.env.OPS_DATABASE_URL, {
    max: 1,
    connect_timeout: 5,
    connection: { default_transaction_read_only: 'on', statement_timeout: 5000 }
  });
  const data = await capture(db);
  const bytes = JSON.stringify(data, null, 2);
  writeFileSync(process.argv[2], bytes, { mode: 0o600, flag: 'wx' });
  console.log(
    JSON.stringify({
      event: 'rights.exported',
      count: data.sources.length,
      registrySha256: createHash('sha256').update(bytes).digest('hex')
    })
  );
} catch {
  console.error(
    'Rights export failed. Check read-only access, eligible sources and a new private output path.'
  );
  process.exitCode = 1;
} finally {
  await db?.end();
}
