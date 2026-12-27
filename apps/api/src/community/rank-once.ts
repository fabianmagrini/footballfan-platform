import { databaseTransport } from '@footballfan/config';
import { runBatch } from '@footballfan/config';
import { operatingProfile } from '@footballfan/contracts/profiles';
import postgres from 'postgres';
import { deliverRanks } from './ranking.js';
import { setupTelemetry, shutdown } from '@footballfan/observability';
if (process.env.FF_SPEND_HOLD === 'true') process.exit(0);
const url = process.env.DATABASE_URL;
if (!url) throw Error('DATABASE_URL required');
setupTelemetry('api');
const db = postgres(url, { ...databaseTransport(url), max: 2, connect_timeout: 5 });
try {
  const policy = operatingProfile(process.env.FF_PROFILE);
  await runBatch(
    db,
    { ...policy, batch: policy.rankBatches },
    async () => (await deliverRanks(db)) === 50
  );
} finally {
  await Promise.all([db.end(), shutdown()]);
}
