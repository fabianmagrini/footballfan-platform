import { databaseTransport } from '@footballfan/config';
import postgres from 'postgres';
import { migrate } from './migrate.js';
import { seed } from './seed.js';
if (!process.env.DATABASE_URL) throw Error('Set DATABASE_URL');
const db = postgres(process.env.DATABASE_URL, {
  ...databaseTransport(process.env.DATABASE_URL),
  max: 1
});
try {
  if (process.argv[2] === 'migrate') await migrate(db);
  else if (
    ['seed', 'review-demo'].includes(process.argv[2] ?? '') &&
    process.env.NODE_ENV !== 'production'
  )
    await seed(db, process.argv[2] === 'review-demo');
  else throw Error('Expected migrate or non-production seed');
} finally {
  await db.end();
}
