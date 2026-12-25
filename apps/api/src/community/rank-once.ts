import { runBatch } from '@footballfan/config';
import { operatingProfile } from '@footballfan/contracts/profiles';
import postgres from 'postgres';
import { deliverRanks } from './ranking.js';
import { setupTelemetry, shutdown } from '@footballfan/observability';
const url = process.env.DATABASE_URL;
if (!url) throw Error('DATABASE_URL required');
setupTelemetry('api');
const db = postgres(url, { max: 2, connect_timeout: 5 });
try {
  await runBatch(db, operatingProfile(process.env.FF_PROFILE), async () => {
    await deliverRanks(db);
    return false;
  });
} finally {
  await Promise.all([db.end(), shutdown()]);
}
