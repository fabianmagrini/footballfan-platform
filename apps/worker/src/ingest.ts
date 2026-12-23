import postgres from 'postgres';
import { poll } from './poll.js';
if (!process.env.DATABASE_URL || process.env.INGESTION_ENABLED !== 'true')
  throw Error('Explicit ingestion enablement and DATABASE_URL required');
const db = postgres(process.env.DATABASE_URL);
try {
  const result = await poll(db);
  console.log(JSON.stringify({ event: 'feed.poll', result }));
  if (result === 'retry' || result === 'dead') process.exitCode = 1;
} finally {
  await db.end();
}
