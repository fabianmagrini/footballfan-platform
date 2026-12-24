import { setupTelemetry, shutdown, job } from '@footballfan/observability';
import postgres from 'postgres';
import { deliver } from './delivery.js';
setupTelemetry('api');
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
const db = postgres(process.env.DATABASE_URL);
try {
  for (let i = 0; i < 100; i++) {
    const result = await job('api', 'feed.delivery', () => deliver(db));
    if (result === 'idle') break;
    if (result !== 'delivered') process.exitCode = 1;
  }
} catch {
  process.exitCode = 1;
} finally {
  await Promise.all([db.end(), shutdown()]);
}
