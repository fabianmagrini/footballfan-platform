import { databaseTransport } from '@footballfan/config';
import { setupTelemetry, shutdown, instruments } from '@footballfan/observability';
import postgres from 'postgres';
import { metrics } from './operations.js';
setupTelemetry('monitor');
if (!process.env.OPS_DATABASE_URL) throw Error('Set OPS_DATABASE_URL');
const db = postgres(process.env.OPS_DATABASE_URL, {
  ...databaseTransport(process.env.OPS_DATABASE_URL),
  max: 1,
  connect_timeout: 3,
  connection: { statement_timeout: 5000 }
});
try {
  const result = await metrics(db);
  instruments?.snapshot(result);
  console.log(JSON.stringify({ service: 'monitor', ...result }));
  if (result.alerts.length) process.exitCode = 2;
} catch {
  instruments?.snapshot();
  console.error(
    JSON.stringify({
      service: 'monitor',
      event: 'operations.unavailable',
      at: new Date().toISOString()
    })
  );
  process.exitCode = 1;
} finally {
  await Promise.all([db.end(), shutdown()]);
}
