import { databaseTransport } from '@footballfan/config';
import postgres from 'postgres';
import { rankLoop } from './rank-loop.js';
import { deliverRanks } from './ranking.js';
import { setupTelemetry, shutdown } from '@footballfan/observability';
if (process.env.FF_SPEND_HOLD === 'true') process.exit(0);
const url = process.env.COMMUNITY_DATABASE_URL;
if (!url) throw Error('COMMUNITY_DATABASE_URL required');
setupTelemetry('api');
const db = postgres(url, { ...databaseTransport(url), max: 1, connect_timeout: 5 });
const stop = new AbortController();
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => stop.abort());
try {
  await rankLoop(stop.signal, () => deliverRanks(db));
} finally {
  await Promise.all([db.end(), shutdown()]);
}
