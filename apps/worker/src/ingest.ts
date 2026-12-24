import { setupTelemetry, shutdown, job } from '@footballfan/observability';
import postgres from 'postgres';
import { poll } from './poll.js';
setupTelemetry('worker');
if (!process.env.DATABASE_URL || process.env.INGESTION_ENABLED !== 'true')
  throw Error('Explicit ingestion enablement and DATABASE_URL required');
const db = postgres(process.env.DATABASE_URL);
try {
  const result = await job('worker', 'feed.poll', () => poll(db));
  if (result === 'retry' || result === 'dead') process.exitCode = 1;
} catch {
  process.exitCode = 1;
} finally {
  await Promise.all([db.end(), shutdown()]);
}
