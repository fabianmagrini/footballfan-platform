import { databaseTransport } from '@footballfan/config';
import { runBatch } from '@footballfan/config';
import { operatingProfile } from '@footballfan/contracts/profiles';
import { setupTelemetry, shutdown, job } from '@footballfan/observability';
import postgres from 'postgres';
import { deliver } from './delivery.js';
if (process.env.FF_SPEND_HOLD === 'true') process.exit(0);
setupTelemetry('api');
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
const policy = operatingProfile(process.env.FF_PROFILE);
const db = postgres(process.env.DATABASE_URL, {
  ...databaseTransport(process.env.DATABASE_URL),
  max: policy.pool
});
try {
  await runBatch(db, { ...policy, batch: policy.deliveryBatch }, async () => {
    const result = await job('api', 'feed.delivery', () => deliver(db));
    if (result === 'idle') return false;
    if (result !== 'delivered') process.exitCode = 1;
    return true;
  });
} catch {
  process.exitCode = 1;
} finally {
  await Promise.all([db.end(), shutdown()]);
}
