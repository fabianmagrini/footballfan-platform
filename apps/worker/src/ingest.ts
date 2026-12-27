import { approvals } from './rights.js';
import { databaseTransport } from '@footballfan/config';
import { runBatch } from '@footballfan/config';
import { operatingProfile } from '@footballfan/contracts/profiles';
import { setupTelemetry, shutdown, job } from '@footballfan/observability';
import postgres from 'postgres';
import { poll } from './poll.js';
if (process.env.FF_SPEND_HOLD === 'true') process.exit(0);
setupTelemetry('worker');
if (!process.env.DATABASE_URL || process.env.INGESTION_ENABLED !== 'true')
  throw Error('Explicit ingestion enablement and DATABASE_URL required');
if (!approvals.length) throw Error('No approved upstream source rights');
const policy = operatingProfile(process.env.FF_PROFILE);
const db = postgres(process.env.DATABASE_URL, {
  ...databaseTransport(process.env.DATABASE_URL),
  max: policy.pool
});
try {
  await runBatch(db, policy.provider === 'local' ? { ...policy, batch: 1 } : policy, async () => {
    const result = await job('worker', 'feed.poll', () => poll(db));
    if (result === 'retry' || result === 'dead') process.exitCode = 1;
    return result !== 'idle';
  });
} catch {
  process.exitCode = 1;
} finally {
  await Promise.all([db.end(), shutdown()]);
}
